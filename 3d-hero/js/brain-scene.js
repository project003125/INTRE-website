import * as THREE from 'three';
import { EffectComposer } from '../lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from '../lib/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../lib/addons/postprocessing/OutputPass.js';
import { buildFibers } from '../lib/dti/fibers.js';
import { decFromTangent } from '../lib/dti/dec.js';

/**
 * INTRE 3D 场景层 v2
 * 单场景、四世界：核心（开场）→ 涡旋（现象层）→ 42 晶格（功能层）→ 脑与纤维（神经层）。
 * 幕间以透明度权重交叉过渡，镜头随滚动进度在四个机位间插值。
 */

const KF = [
  { p: 0.0, pos: [0.0, 0.15, 8.6] },
  { p: 0.33, pos: [0.55, 0.20, 7.7] },
  { p: 0.67, pos: [0.95, 0.55, 7.1] },
  { p: 1.0, pos: [1.35, 0.35, 5.9] }
];

const COL = {
  ice: 0xd6e5f3,   // Navy 50
  beam: 0x8fb7e8,  // 夜间 --link
  deep: 0x1f4880,  // Navy 600
  uplp: 0x5a8270,  // 大地绿（06-S-05 §3.4 通道色）
  ubmp: 0x8b7360,  // 大地棕
  unip: 0x5b7080,  // 大地蓝
  amber: 0xf59e0b  // Amber 500
};

// M1–M6 在 06-S-05 中无独立色，改用 Navy 单色阶六档（与 CSS --m1..--m6 同源）
const MOD = [0xeaf3fb, 0xd3e6f8, 0xbcd8f3, 0xa5c9ee, 0x8ebbe8, 0x77ade2];

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// DTI 方向编码色降饱和：保留 X/Y/Z 三轴可分辨，压掉霓虹感并向冰蓝提亮，保证深底可读。
// 图例色值与本式同源（X #AD5A6C／Z #6CBC80／Y #4C4EB5）。
const DEC_SATURATION = 0.55;
const DEC_LIFT = 0.25;
const DEC_ICE = [0.84, 0.90, 0.95];
function muteDec(c) {
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return c.map((v, i) => (lum + (v - lum) * DEC_SATURATION) * (1 - DEC_LIFT) + DEC_ICE[i] * DEC_LIFT);
}

export function createHeroScene(canvas, options = {}) {
  const lite = !!options.lite;
  const reduced = !!options.reducedMotion;
  const query = new URLSearchParams(location.search);
  const forceLow = query.get('quality') === 'low';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  const baseDpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : (window.innerWidth > 1600 ? 1.25 : 1.5));
  renderer.setPixelRatio(baseDpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);

  // 泛光后处理：仅高质量路径启用（lite / reduced-motion / 窄屏走直接渲染）
  let composer = null;
  if (!lite && !reduced && !forceLow) {
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.8, 0.7, 0.28));
      composer.addPass(new OutputPass());
    } catch (error) {
      composer = null;
      console.warn('泛光不可用，回退直渲。');
    }
  }

  scene.add(new THREE.HemisphereLight(0x9fc9ef, 0x061223, 1.1));
  const key = new THREE.DirectionalLight(0xbcdcff, 1.9);
  key.position.set(3, 5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x2f6fae, 1.4);
  rim.position.set(-4, 1, -4);
  scene.add(rim);

  const glowTex = makeGlowTexture();

  const dust = makeDust(lite ? 300 : 780, glowTex);
  const envTex = makeEnvironment(renderer);
  const hero = makeCore(glowTex, lite, envTex);
  const phenomena = makeVortex(glowTex, lite);
  const lattice = makeLattice(glowTex);
  const brain = makeBrain(glowTex, lite);

  scene.add(dust);
  scene.add(hero.group);
  scene.add(phenomena.group);
  scene.add(lattice.group);
  scene.add(brain.group);

  const worlds = [hero, phenomena, lattice, brain];
  let progress = 0;
  let currentAct = 1;
  let hovered = -1;
  let pointer = new THREE.Vector2(-4, -4);
  let parallax = { x: 0, y: 0 };
  const parallaxTarget = { x: 0, y: 0 };
  let aimShift = 1.55;
  let aimYShift = 0;
  const fadeScale = [1, 1, 1, 1];
  const lookTarget = new THREE.Vector3(1.4, 0, 0);
  const aim = new THREE.Vector3(1.4, 0, 0);
  const camPos = new THREE.Vector3(...KF[0].pos);
  const camTarget = new THREE.Vector3(...KF[0].pos);
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const clock = new THREE.Clock();
  let frameId = 0;
  let last = 0;
  let slowFrames = 0;
  let sampleCount = 0;
  let disposed = false;

  function layout() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();

    const mobile = w <= 760;
    aimShift = mobile ? 0 : 1.55;
    aimYShift = mobile ? 0.5 : 0;
    fadeScale[2] = mobile ? 0.5 : 1;
    fadeScale[0] = mobile ? 0.55 : 1;
    hero.group.position.set(mobile ? 0 : 2.15, mobile ? 0.6 : 0.1, mobile ? -1.4 : -0.4);
    hero.group.scale.setScalar(mobile ? 0.62 : 1);
    phenomena.group.position.set(mobile ? 0 : 2.0, mobile ? 0.35 : 0.05, mobile ? -1.8 : 0);
    phenomena.group.scale.setScalar(mobile ? 0.8 : 1);
    lattice.group.position.set(mobile ? 0 : 2.15, mobile ? 0.15 : 0.15, mobile ? -1.6 : 0);
    lattice.group.scale.setScalar(mobile ? 0.95 : 0.85);
    brain.group.position.set(mobile ? 0 : 2.45, mobile ? -0.1 : -0.02, mobile ? -1.2 : 0);
    brain.group.scale.setScalar(mobile ? 1.1 : 1.95);
  }

  function resize() {
    layout();
    if (reduced) renderOnce();
  }

  function weights(p) {
    return [
      1 - smoothstep(0.20, 0.35, p),
      smoothstep(0.20, 0.35, p) * (1 - smoothstep(0.57, 0.70, p)),
      smoothstep(0.57, 0.70, p) * (1 - smoothstep(0.84, 0.95, p)),
      smoothstep(0.84, 0.95, p)
    ];
  }

  function applyWeights(w) {
    worlds.forEach((world, i) => {
      const weight = w[i];
      world.group.visible = weight > 0.015;
      world.fades.forEach(material => {
        if (material.uniforms && material.uniforms.uIntensity) {
          material.uniforms.uIntensity.value = material.userData.baseIntensity * weight * fadeScale[i];
        } else {
          material.opacity = material.userData.baseOpacity * weight * fadeScale[i];
        }
      });
    });
    dust.material.opacity = 0.22 + 0.28 * w[0];
  }

  function updateCamera(p, w, dt = 16.7, t = 0) {
    for (let i = 0; i < KF.length - 1; i++) {
      if (p <= KF[i + 1].p) {
        const span = KF[i + 1].p - KF[i].p;
        const t = span <= 0 ? 0 : (p - KF[i].p) / span;
        camTarget.set(
          KF[i].pos[0] + (KF[i + 1].pos[0] - KF[i].pos[0]) * t,
          KF[i].pos[1] + (KF[i + 1].pos[1] - KF[i].pos[1]) * t,
          KF[i].pos[2] + (KF[i + 1].pos[2] - KF[i].pos[2]) * t
        );
        break;
      }
    }
    const total = w[0] + w[1] + w[2] + w[3] || 1;
    aim.set(0, 0, 0);
    worlds.forEach((world, i) => {
      aim.x += world.group.position.x * w[i];
      aim.y += world.group.position.y * w[i];
      aim.z += world.group.position.z * w[i];
    });
    aim.multiplyScalar(1 / total);
    aim.x -= aimShift;
    aim.y += aimYShift;

    const parallaxDamp = 1 - Math.exp(-dt * 0.01);
    parallax.x += (parallaxTarget.x - parallax.x) * parallaxDamp;
    parallax.y += (parallaxTarget.y - parallax.y) * parallaxDamp;
    if (reduced) camPos.copy(camTarget);
    else camPos.lerp(camTarget, 1 - Math.exp(-dt * 0.008));
    camera.position.set(
      camPos.x + parallax.x + Math.sin(t * 0.11) * 0.05,
      camPos.y + parallax.y + Math.sin(t * 0.083) * 0.04,
      camPos.z + Math.sin(t * 0.13) * 0.06
    );
    const damping = 1 - Math.exp(-dt * 0.0055);
    lookTarget.lerp(aim, damping);
    camera.lookAt(lookTarget);
  }

  function updateNodes(t) {
    if (!lattice.group.visible) return;
    const dummy = lattice.dummy;
    const color = lattice.tmpColor;
    for (let i = 0; i < 42; i++) {
      const base = lattice.basePositions[i];
      const pulse = 1 + Math.sin(t * 1.8 + i * 0.42) * 0.16;
      const grow = i === hovered ? 2.15 : pulse;
      dummy.position.set(base[0], base[1], base[2] + Math.sin(t * 0.8 + i) * 0.035);
      dummy.scale.setScalar(grow);
      dummy.updateMatrix();
      lattice.nodes.setMatrixAt(i, dummy.matrix);
      lattice.halo.setMatrixAt(i, dummy.matrix);
      const lit = i === hovered ? 1.4 : 0.95;
      color.setHex(MOD[Math.floor(i / 7)]).multiplyScalar(lit);
      if (i === hovered) color.setHex(COL.amber).multiplyScalar(1.4);
      lattice.nodes.setColorAt(i, color);
    }
    lattice.nodes.instanceMatrix.needsUpdate = true;
    lattice.halo.instanceMatrix.needsUpdate = true;
    if (lattice.nodes.instanceColor) lattice.nodes.instanceColor.needsUpdate = true;

    const span = lattice.halfH * 2 + 0.5;
    lattice.scan.position.y = lattice.halfH + 0.25 - ((t * 0.32) % 1) * span;
    lattice.scan.material.opacity = 0.1 + Math.sin(t * 1.4) * 0.04;

    if (hovered >= 0) {
      const base = lattice.basePositions[hovered];
      lattice.hoverRing.position.set(base[0], base[1], base[2] + 0.12);
      lattice.hoverRing.material.opacity = 0.42 + Math.sin(t * 3.4) * 0.12;
      lattice.hoverRing.scale.setScalar(0.5 + Math.sin(t * 2.2) * 0.08);
    } else {
      lattice.hoverRing.material.opacity = 0;
    }

    lattice.beacons.forEach(({ sprite, phase }) => {
      const p = (t * 0.35 + phase) % 1;
      sprite.position.y = lattice.halfH + 0.2 - p * span;
      sprite.material.opacity = 0.28 * Math.sin(p * Math.PI);
    });
  }

  function pick() {
    if (!lattice.group.visible) return -1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(lattice.nodes, false);
    if (!hits.length) return -1;
    return hits[0].instanceId ?? -1;
  }

  function renderOnce(time = 0, dt = 16.7) {
    const t = time / 1000;
    const w = weights(progress);
    applyWeights(w);

    if (!reduced) {
      hero.group.rotation.y = t * 0.12;
      hero.group.rotation.x = Math.sin(t * 0.22) * 0.06;
      hero.orbit.rotation.z = t * 0.16;
      hero.orbit.rotation.y = -t * 0.1;
      hero.orbit2.rotation.z = -t * 0.12;
      hero.inner.rotation.y = -t * 0.22;
      hero.inner.rotation.z = t * 0.1;
      hero.shell.scale.setScalar(1 + Math.sin(t * 0.9) * 0.025);
      hero.nucleus.scale.setScalar(1.7 + Math.sin(t * 2.1) * 0.16);
      hero.solid.rotation.y = -t * 0.3;
      hero.solid.rotation.x = Math.sin(t * 0.5) * 0.12;
      dust.rotation.y = t * 0.01;
      phenomena.group.rotation.y = t * 0.10;
      phenomena.group.rotation.z = Math.sin(t * 0.06) * 0.1;
      phenomena.orbit.update(t);
      brain.group.rotation.y = -0.95 + Math.sin(t * 0.1) * 0.28;
      brain.group.rotation.x = -0.05 + Math.sin(t * 0.16) * 0.04;
      brain.signals.update(t);
      brain.rings.rotation.y = t * 0.14;
      brain.rings.rotation.x = Math.sin(t * 0.2) * 0.12;
      brain.scan.update(t);
      brain.coreLight.intensity = 1.3 + Math.sin(t * 1.5) * 0.45;
      if (lattice.group.visible) {
        lattice.group.rotation.y = Math.sin(t * 0.16) * 0.16 - 0.04;
        lattice.group.rotation.x = -0.1 + Math.cos(t * 0.2) * 0.03;
      }
      updateNodes(t);
    }

    updateCamera(progress, w, dt, t);

    if (lattice.group.visible && !reduced) {
      const hit = pick();
      if (hit !== hovered) {
        hovered = hit;
        options.onNodeHover?.(hit >= 0 ? hit : null);
        document.body.classList.toggle('node-hovering', hit >= 0);
      }
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  function loop(time) {
    if (disposed) return;
    frameId = requestAnimationFrame(loop);
    const dt = last ? Math.min(50, time - last) : 16.7;
    last = time;
    renderOnce(time, dt);
    if (composer) {
      sampleCount++;
      if (dt > 24) slowFrames++;
      if (sampleCount >= 90) {
        if (slowFrames > 45) {
          composer = null;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
          console.warn('[3D] 帧率偏低，已自动关闭泛光并降低渲染分辨率。');
        }
        sampleCount = 0;
        slowFrames = 0;
      }
    }
  }

  function start() {
    if (reduced) renderOnce();
    else if (!frameId) frameId = requestAnimationFrame(loop);
  }

  function stop() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  }

  const onPointerMove = event => {
    pointerNdc.set((event.clientX / window.innerWidth) * 2 - 1, -(event.clientY / window.innerHeight) * 2 + 1);
    if (!reduced) {
      parallaxTarget.x = -pointerNdc.x * 0.14;
      parallaxTarget.y = pointerNdc.y * 0.1;
    }
  };
  const onPointerLeave = () => {
    pointerNdc.set(-4, -4);
    parallaxTarget.x = 0;
    parallaxTarget.y = 0;
    hovered = -1;
    document.body.classList.remove('node-hovering');
  };
  const onClick = event => {
    if (hovered < 0) return;
    if (event.target.closest?.('a, button, img')) return;
    options.onNodePick?.(hovered);
  };
  const onContextLost = event => {
    event.preventDefault();
    stop();
    options.onContextLost?.();
  };
  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('click', onClick);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onContextLost);

  layout();
  applyWeights(weights(0));
  updateCamera(0, weights(0));
  start();

  return {
    setAct(number) {
      currentAct = number;
    },
    setProgress(p) {
      progress = Math.min(1, Math.max(0, p));
      if (reduced) renderOnce();
    },
    dispose() {
      disposed = true;
      stop();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('click', onClick);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse(obj => {
        obj.geometry?.dispose?.();
        const material = obj.material;
        if (material) (Array.isArray(material) ? material : [material]).forEach(m => m.dispose?.());
      });
      renderer.dispose();
    }
  };
}

/* ---------------- 公共构件 ---------------- */

function makeGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(190,225,255,0.7)');
  gradient.addColorStop(0.6, 'rgba(90,150,210,0.18)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* 环境反射贴图：Navy 穹顶 + 冰蓝主光板 + 深蓝轮廓板，只给实体内核用，不改全场光照 */
function makeEnvironment(renderer) {
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x0d2347, side: THREE.BackSide })
  ));
  const keyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0xbcd8f3, side: THREE.DoubleSide })
  );
  keyPanel.position.set(6, 8, 6);
  keyPanel.lookAt(0, 0, 0);
  envScene.add(keyPanel);
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 8),
    new THREE.MeshBasicMaterial({ color: 0x2a5da0, side: THREE.DoubleSide })
  );
  rimPanel.position.set(-8, 1, -7);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(envScene, 0.03).texture;
  pmrem.dispose();
  return texture;
}

function registerFades(root) {
  const fades = [];
  root.traverse(obj => {
    const material = obj.material;
    if (!material) return;
    (Array.isArray(material) ? material : [material]).forEach(m => {
      if (m.uniforms && m.uniforms.uIntensity) {
        if (m.userData.baseIntensity === undefined) m.userData.baseIntensity = m.uniforms.uIntensity.value;
        fades.push(m);
        return;
      }
      if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity;
      fades.push(m);
    });
  });
  return fades;
}

/* 菲涅耳边缘光壳体：暗场里只亮轮廓 */
function fresnelMaterial(hex, power = 2.2, intensity = 0.9) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uPower: { value: power },
      uIntensity: { value: intensity }
    },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uIntensity;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
        gl_FragColor = vec4(uColor * (0.4 + f), f * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide
  });
}

/* ---------------- 开场：核心 ---------------- */

function makeCore(glowTex, lite, envTex) {
  const group = new THREE.Group();

  const icosa = new THREE.IcosahedronGeometry(1.5, lite ? 0 : 1);
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(icosa),
    new THREE.LineBasicMaterial({ color: COL.beam, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  group.add(wire);

  // 实体内核：给开场一个可读的体积，线框退为外层结构
  const solid = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.66, lite ? 1 : 3),
    new THREE.MeshStandardMaterial({
      color: 0x1f4880, emissive: 0x0d2347, emissiveIntensity: 0.85,
      roughness: 0.24, metalness: 0.7, envMap: envTex, envMapIntensity: 1.1,
      transparent: true, opacity: 0.95
    })
  );
  group.add(solid);

  const verts = [];
  const posAttr = icosa.getAttribute('position');
  const seen = new Set();
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
    const key = `${x.toFixed(3)}|${y.toFixed(3)}|${z.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    verts.push(x, y, z);
  }
  const vGeo = new THREE.BufferGeometry();
  vGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const vPoints = new THREE.Points(vGeo, new THREE.PointsMaterial({
    map: glowTex, color: COL.ice, size: 0.18, transparent: true, opacity: 1,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  group.add(vPoints);

  const nucleus = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffd9a0, transparent: true, opacity: 0.78,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  nucleus.scale.setScalar(1.7);
  group.add(nucleus);

  const inner = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.88, 0)),
    new THREE.LineBasicMaterial({ color: COL.amber, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  group.add(inner);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x2a5da0, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  halo.scale.setScalar(4.6);
  group.add(halo);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 48, 32),
    fresnelMaterial(0x86c8ff, 2.3, 0.85)
  );
  group.add(shell);

  // 环绕粒子带：给核心一个可读的"轨道"
  const orbitCount = lite ? 140 : 300;
  const orbitPos = new Float32Array(orbitCount * 3);
  for (let i = 0; i < orbitCount; i++) {
    const a = (i / orbitCount) * Math.PI * 2;
    const r = 2.35 + Math.sin(i * 1.7) * 0.12;
    orbitPos[i * 3] = Math.cos(a) * r;
    orbitPos[i * 3 + 1] = Math.sin(a * 3.1) * 0.16;
    orbitPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const orbitGeo = new THREE.BufferGeometry();
  orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
  const orbit = new THREE.Points(orbitGeo, new THREE.PointsMaterial({
    map: glowTex, color: 0x9fd6ff, size: 0.048, transparent: true, opacity: 0.75,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  orbit.rotation.x = 0.42;
  group.add(orbit);

  // 第二条轨道带：三通道色粒子，反向倾角
  const orbit2Count = lite ? 90 : 200;
  const orbit2Pos = new Float32Array(orbit2Count * 3);
  const orbit2Col = new Float32Array(orbit2Count * 3);
  const channelHues = [COL.uplp, COL.ubmp, COL.unip];
  const bandColor = new THREE.Color();
  for (let i = 0; i < orbit2Count; i++) {
    const a = (i / orbit2Count) * Math.PI * 2;
    const r = 2.75 + Math.cos(i * 2.3) * 0.1;
    orbit2Pos[i * 3] = Math.cos(a) * r;
    orbit2Pos[i * 3 + 1] = Math.cos(a * 2.2) * 0.22;
    orbit2Pos[i * 3 + 2] = Math.sin(a) * r;
    bandColor.setHex(channelHues[i % 3]);
    orbit2Col[i * 3] = bandColor.r;
    orbit2Col[i * 3 + 1] = bandColor.g;
    orbit2Col[i * 3 + 2] = bandColor.b;
  }
  const orbit2Geo = new THREE.BufferGeometry();
  orbit2Geo.setAttribute('position', new THREE.BufferAttribute(orbit2Pos, 3));
  orbit2Geo.setAttribute('color', new THREE.BufferAttribute(orbit2Col, 3));
  const orbit2 = new THREE.Points(orbit2Geo, new THREE.PointsMaterial({
    map: glowTex, vertexColors: true, size: 0.055, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  orbit2.rotation.x = -0.55;
  group.add(orbit2);

  const ringHues = [COL.beam, COL.ice, COL.amber];
  [2.35, 2.75, 3.15].forEach((radius, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.006, 6, 140),
      new THREE.MeshBasicMaterial({ color: ringHues[index], transparent: true, opacity: 0.22 - index * 0.05, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ring.rotation.set(Math.PI / 2 + index * 0.35, index * 0.5, index * 0.22);
    group.add(ring);
  });

  return { group, fades: registerFades(group), orbit, orbit2, shell, inner, nucleus, solid };
}

/* ---------------- 现象层：涡旋 ---------------- */

function makeVortex(glowTex, lite) {
  const group = new THREE.Group();
  group.rotation.x = -0.72;
  const count = lite ? 1100 : 2400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const color = new THREE.Color();
  const iceC = new THREE.Color(COL.ice);
  const armHues = [0.57, 0.59, 0.55];

  for (let i = 0; i < count; i++) {
    const t = i / count;
    const arm = (i % 3) * (Math.PI * 2 / 3);
    const angle = t * Math.PI * 5.4 + arm;
    const radius = 0.4 + t * 2.1;
    const wave = Math.sin(t * 10 + arm) * 0.42 * (1 - t * 0.55);
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = wave;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    color.setHSL(armHues[i % 3], 0.38 + t * 0.22, 0.46 + t * 0.3);
    color.lerp(iceC, t * 0.55);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: glowTex, vertexColors: true, size: 0.075, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  group.add(points);

  const core = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x9fd2ff, transparent: true, opacity: 0.26,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  core.scale.setScalar(1.7);
  group.add(core);

  const nucleus = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffcf8a, transparent: true, opacity: 0.4,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  nucleus.scale.setScalar(0.9);
  group.add(nucleus);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.5, 0.007, 8, 180),
    new THREE.MeshBasicMaterial({ color: COL.ice, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  group.add(ring);

  const orbs = [];
  const orbitRadius = 2.5;
  [[COL.uplp, 0], [COL.ubmp, 2.1], [COL.unip, 4.2]].forEach(([hex, phase]) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: hex, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.setScalar(0.65);
    group.add(sprite);
    orbs.push({ sprite, phase });
  });

  // 三条旋臂丝带：三通道色，低圈数保持可读
  const ribbons = [];
  [[1.55, COL.uplp, 0], [1.95, COL.ubmp, 2.1], [2.3, COL.unip, 4.2]].forEach(([radius, hex, phase]) => {
    const pts = [];
    for (let i = 0; i <= 150; i++) {
      const a = (i / 150) * Math.PI * 3.4 + phase;
      const r = radius + Math.sin(i * 0.22 + phase) * 0.1;
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a * 3 + phase) * 0.2, Math.sin(a) * r));
    }
    group.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
    ));
  });

  // 自中心向外扩散的波纹
  const pulses = [];
  for (let i = 0; i < 3; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0xa8d8ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.setScalar(0.2);
    group.add(sprite);
    pulses.push({ sprite, phase: i / 3 });
  }

  const orbit = {
    update(t) {
      orbs.forEach(({ sprite, phase }) => {
        const angle = t * 0.35 + phase;
        sprite.position.set(Math.cos(angle) * orbitRadius, Math.sin(angle * 1.4) * 0.16, Math.sin(angle) * orbitRadius);
        sprite.scale.setScalar(0.65 + Math.sin(t * 1.3 + phase) * 0.09);
      });
      pulses.forEach(({ sprite, phase }) => {
        const p = (t * 0.26 + phase) % 1;
        sprite.scale.setScalar(0.3 + p * 3.6);
        sprite.material.opacity = 0.26 * (1 - p) * (1 - p);
      });
    }
  };

  return { group, fades: registerFades(group), orbit };
}

/* ---------------- 功能层：42 晶格 ---------------- */

function makeLattice(glowTex) {
  const group = new THREE.Group();
  const cols = 6;
  const rows = 7;
  const gapX = 0.92;
  const gapY = 0.66;
  const basePositions = [];

  const nodeGeo = new THREE.SphereGeometry(0.07, 10, 8);
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, 42);

  const haloGeo = new THREE.SphereGeometry(0.075, 8, 6);
  const haloMat = new THREE.MeshBasicMaterial({
    color: COL.beam, transparent: true, opacity: 0.1,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const halo = new THREE.InstancedMesh(haloGeo, haloMat, 42);

  const edges = [];
  const edgeColors = [];
  const seams = [];
  const ec = new THREE.Color();
  const pushEdgeColor = hex => {
    ec.setHex(hex).multiplyScalar(0.85);
    edgeColors.push(ec.r, ec.g, ec.b);
  };
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      const x = (col - (cols - 1) / 2) * gapX;
      const y = ((rows - 1) / 2 - row) * gapY;
      const z = Math.sin(col * 0.9 + row * 0.55) * 0.11;
      basePositions[col * rows + row] = [x, y, z];
      if (col < cols - 1) {
        edges.push(x, y, z, x + gapX, y, z);
        pushEdgeColor(MOD[col]);
        pushEdgeColor(MOD[col + 1]);
      }
      if (row < rows - 1) {
        edges.push(x, y, z, x, y - gapY, z);
        pushEdgeColor(MOD[col]);
        pushEdgeColor(MOD[col]);
      }
      if (col < cols - 1 && row < rows - 1) seams.push(x, y, z, x + gapX, y - gapY, z);
    }
  }

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3));
  edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
  group.add(new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false
  })));

  const seamGeo = new THREE.BufferGeometry();
  seamGeo.setAttribute('position', new THREE.Float32BufferAttribute(seams, 3));
  group.add(new THREE.LineSegments(seamGeo, new THREE.LineBasicMaterial({
    color: COL.deep, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false
  })));

  // 外框
  const halfW = gapX * (cols - 1) / 2 + 0.45;
  const halfH = gapY * (rows - 1) / 2 + 0.45;
  const frame = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
      -halfW, halfH, 0, halfW, halfH, 0, halfW, -halfH, 0, -halfW, -halfH, 0, -halfW, halfH, 0,
      -halfW, halfH, -0.6, halfW, halfH, -0.6, halfW, -halfH, -0.6, -halfW, -halfH, -0.6, -halfW, halfH, -0.6,
      -halfW, halfH, 0, -halfW, halfH, -0.6, halfW, halfH, 0, halfW, halfH, -0.6,
      halfW, -halfH, 0, halfW, -halfH, -0.6, -halfW, -halfH, 0, -halfW, -halfH, -0.6
    ], 3)),
    new THREE.LineBasicMaterial({ color: COL.beam, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  group.add(frame);

  group.add(nodes, halo);

  // 扫描光带 + 悬停光环 + 每列数据灯
  const scan = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xa8dcff, transparent: true, opacity: 0.12,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  scan.scale.set(halfW * 2 - 0.2, 0.5, 1);
  scan.position.z = 0.32;
  group.add(scan);

  const hoverRing = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: COL.amber, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  hoverRing.scale.setScalar(0.55);
  group.add(hoverRing);

  const beacons = [];
  for (let col = 0; col < cols; col++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: MOD[col], transparent: true, opacity: 0.4,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.setScalar(0.12);
    sprite.position.set((col - (cols - 1) / 2) * gapX, 2.4, 0.1);
    group.add(sprite);
    beacons.push({ sprite, phase: col / cols });
  }

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < 42; i++) {
    const [x, y, z] = basePositions[i];
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    nodes.setMatrixAt(i, dummy.matrix);
    halo.setMatrixAt(i, dummy.matrix);
    tmpColor.setHex(MOD[Math.floor(i / 7)]);
    nodes.setColorAt(i, tmpColor);
  }
  nodes.instanceMatrix.needsUpdate = true;
  halo.instanceMatrix.needsUpdate = true;
  if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

  return { group, fades: registerFades(group), nodes, halo, dummy, tmpColor, basePositions, scan, hoverRing, beacons, halfH };
}

/* ---------------- 神经层：解剖脑 + DTI ---------------- */

function makeBrain(glowTex, lite) {
  const group = new THREE.Group();
  group.rotation.set(-0.08, -0.95, -0.02);

  const coreLight = new THREE.PointLight(0x66c8ff, 1.5, 3.0, 2);
  group.add(coreLight);
  const fill = new THREE.PointLight(0x3b6fb5, 0.9, 4.2);
  fill.position.set(-1.2, 0.5, -0.9);
  group.add(fill);
  const warm = new THREE.PointLight(0xffb648, 0.55, 4.5, 2);
  warm.position.set(1.3, -0.5, 1.1);
  group.add(warm);

  const aura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x2a6fc0, transparent: true, opacity: 0.14,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  aura.scale.setScalar(7.6);
  aura.position.set(0, 0, -0.4);
  group.add(aura);

  const rings = new THREE.Group();
  [1.0, 1.14, 1.28].forEach((radius, index) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.004, 4, 160),
      new THREE.MeshBasicMaterial({
        color: index === 1 ? 0x8fd6ff : 0x4f8fd0,
        transparent: true, opacity: index === 1 ? 0.18 : 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    ring.rotation.set(Math.PI / 2 + index * 0.5, index * 0.7, index * 0.3);
    rings.add(ring);
  });
  group.add(rings);

  // 全息扫描带：沿脑体上下移动的光带
  const sweeps = [];
  [[0x9fd8ff, 0.34, 2.5, 0.11], [0xffffff, 0.16, 1.9, 0.05]].forEach(([hex, base, width, height], index) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: hex, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.set(width, height, 1);
    group.add(sprite);
    sweeps.push({ sprite, base, phase: index * 0.14 });
  });

  const scan = {
    update(t) {
      sweeps.forEach(({ sprite, base, phase }) => {
        const p = (t * 0.42 + phase) % 1;
        sprite.position.set(0, -0.72 + p * 1.44, 0.05);
        sprite.material.opacity = base * Math.sin(Math.PI * p);
      });
    }
  };

  const cortex = new THREE.MeshStandardMaterial({
    color: 0x6fa6c8, emissive: 0x0b3356, emissiveIntensity: 0.38,
    roughness: 0.55, metalness: 0.22, transparent: true, opacity: 0.22,
    depthWrite: false, side: THREE.DoubleSide
  });
  const cerebellum = new THREE.MeshStandardMaterial({
    color: 0x5a8fb0, emissive: 0x082641, emissiveIntensity: 0.5,
    roughness: 0.85, metalness: 0.06, transparent: true, opacity: 0.4, depthWrite: false
  });
  const brainstem = new THREE.MeshStandardMaterial({
    color: 0x4c7c9c, emissive: 0x072238, emissiveIntensity: 0.48,
    roughness: 0.88, transparent: true, opacity: 0.5, depthWrite: false
  });
  const shellMat = new THREE.MeshBasicMaterial({
    color: COL.beam, wireframe: true, transparent: true, opacity: 0.05,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const rimMat = fresnelMaterial(0x5aa8e8, 2.4, 0.3);
  const rimDeep = fresnelMaterial(0x2a5da0, 3.4, 0.14);

  fetch('../assets/brain-anatomy.bin')
    .then(response => {
      if (!response.ok) throw new Error('anatomy missing');
      return response.arrayBuffer();
    })
    .then(buffer => {
      const view = new DataView(buffer);
      const count = view.getUint32(12, true);
      let offset = 16;
      for (let i = 0; i < count; i++) {
        let name = '';
        for (let j = 0; j < 16; j++) {
          const code = view.getUint8(offset + j);
          if (code) name += String.fromCharCode(code);
        }
        offset += 16;
        const vertexCount = view.getUint32(offset, true);
        const indexCount = view.getUint32(offset + 4, true);
        offset += 8;
        const positions = new Float32Array(buffer, offset, vertexCount * 3);
        offset += positions.byteLength;
        const indices = new Uint32Array(buffer, offset, indexCount);
        offset += indices.byteLength;

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setIndex(new THREE.BufferAttribute(indices, 1));
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();

        const material = name.startsWith('cortex') ? cortex : (materialsByName(name) || cerebellum);
        const mesh = new THREE.Mesh(geometry, material);
        mesh.renderOrder = 3;
        group.add(mesh);

        if (name.startsWith('cortex')) {
          const shell = new THREE.Mesh(geometry, shellMat);
          shell.renderOrder = 2;
          group.add(shell);
          const rim = new THREE.Mesh(geometry, rimMat);
          rim.renderOrder = 6;
          group.add(rim);
          const deepRim = new THREE.Mesh(geometry, rimDeep);
          deepRim.renderOrder = 7;
          group.add(deepRim);
        }
      }
      fades.push(...registerFades(group).filter(m => !fades.includes(m)));
    })
    .catch(() => { group.userData.anatomyUnavailable = true; });

  function materialsByName(name) {
    if (name === 'cerebellum') return cerebellum;
    if (name === 'brainstem') return brainstem;
    return null;
  }

  const fades = registerFades(group);

  const { fibers } = buildFibers(lite ? 0.34 : 0.58, 20261101, 0.62, lite ? 32 : 48);
  const keep = new Set(['CC', 'CST', 'AF', 'CG', 'SLF', 'ILF', 'UF', 'IFOF', 'FX', 'OR']);
  const positions = [];
  const colors = [];
  const color = new THREE.Color();
  const sparks = [];
  const paths = [];

  for (const fiber of fibers) {
    if (!keep.has(fiber.tract.id)) continue;
    paths.push(fiber.pts);
    const samples = fiber.pts.length / 3;
    for (let i = 0; i < samples - 1; i++) {
      for (const j of [i, i + 1]) {
        positions.push(fiber.pts[j * 3], fiber.pts[j * 3 + 1], fiber.pts[j * 3 + 2]);
        const c = muteDec(decFromTangent(fiber.tan[j * 3], fiber.tan[j * 3 + 1], fiber.tan[j * 3 + 2]));
        color.setRGB(0.06 + c[0] * 0.85, 0.07 + c[1] * 0.8, 0.1 + c[2] * 0.88, THREE.SRGBColorSpace);
        colors.push(color.r, color.g, color.b);
        if (i % 9 === 0 && j === i) sparks.push(fiber.pts[j * 3], fiber.pts[j * 3 + 1], fiber.pts[j * 3 + 2]);
      }
    }
  }

  const fiberGeo = new THREE.BufferGeometry();
  fiberGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  fiberGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const fiberLines = new THREE.LineSegments(fiberGeo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.NormalBlending
  }));
  fiberLines.renderOrder = 4;
  group.add(fiberLines);

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute(sparks, 3));
  const sparkPoints = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
    map: glowTex, color: COL.ice, size: 0.03, transparent: true, opacity: 0.25,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  sparkPoints.renderOrder = 5;
  group.add(sparkPoints);

  // 脑外粒子晕：把模型"托"起来
  const haloCount = lite ? 300 : 760;
  const haloPos = new Float32Array(haloCount * 3);
  let seed = 913;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < haloCount; i++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    const radius = 0.95 + rnd() * 0.55;
    haloPos[i * 3] = Math.sin(phi) * Math.cos(theta) * radius;
    haloPos[i * 3 + 1] = Math.cos(phi) * radius * 0.8;
    haloPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * radius * 1.1;
  }
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
  const haloPoints = new THREE.Points(haloGeo, new THREE.PointsMaterial({
    map: glowTex, color: 0x9ecdff, size: 0.032, transparent: true, opacity: 0.32,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  group.add(haloPoints);

  // 沿纤维游走的信号点
  const signalCount = lite ? 24 : 90;
  const sigPos = new Float32Array(signalCount * 3);
  const sigState = [];
  for (let i = 0; i < signalCount; i++) {
    const path = paths[(i * 7) % paths.length];
    if (!path) break;
    sigState.push({
      path,
      samples: path.length / 3,
      speed: 0.05 + rnd() * 0.1,
      phase: rnd()
    });
  }
  const sigGeo = new THREE.BufferGeometry();
  sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3));
  const sigPoints = new THREE.Points(sigGeo, new THREE.PointsMaterial({
    map: glowTex, color: 0xf2f9ff, size: 0.05, transparent: true, opacity: 0.6,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));
  sigPoints.renderOrder = 7;
  group.add(sigPoints);

  const signals = {
    update(t) {
      for (let i = 0; i < sigState.length; i++) {
        const s = sigState[i];
        const idx = ((s.phase + t * s.speed) % 1) * (s.samples - 1);
        const i0 = Math.floor(idx);
        const i1 = Math.min(s.samples - 1, i0 + 1);
        const f = idx - i0;
        const a = i0 * 3;
        const b = i1 * 3;
        sigPos[i * 3] = s.path[a] + (s.path[b] - s.path[a]) * f;
        sigPos[i * 3 + 1] = s.path[a + 1] + (s.path[b + 1] - s.path[a + 1]) * f;
        sigPos[i * 3 + 2] = s.path[a + 2] + (s.path[b + 2] - s.path[a + 2]) * f;
      }
      sigGeo.attributes.position.needsUpdate = true;
    }
  };

  return { group, fades: registerFades(group), signals, rings, scan, coreLight };
}

function makeDust(count, glowTex) {
  const positions = new Float32Array(count * 3);
  let seed = 20261101;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 26;
    positions[i * 3 + 1] = (rand() - 0.5) * 16;
    positions[i * 3 + 2] = -1 - rand() * 14;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    map: glowTex, color: 0x9fc9ef, size: 0.035, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  }));

  // 近景散景层：大颗粒低透明度，制造景深
  const bokehCount = Math.round(count * 0.14);
  const bokehPos = new Float32Array(bokehCount * 3);
  for (let i = 0; i < bokehCount; i++) {
    bokehPos[i * 3] = (rand() - 0.5) * 26;
    bokehPos[i * 3 + 1] = (rand() - 0.5) * 16;
    bokehPos[i * 3 + 2] = -0.5 - rand() * 6.5;
  }
  const bokehGeo = new THREE.BufferGeometry();
  bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3));
  points.add(new THREE.Points(bokehGeo, new THREE.PointsMaterial({
    map: glowTex, color: 0x7fb4e6, size: 0.16, transparent: true, opacity: 0.09,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  })));
  return points;
}
