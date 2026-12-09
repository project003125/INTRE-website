/* ==========================================================================
   INTRE 首页首屏星空 · 「指尖星图」安静档
   原创程序化生成：星点柔光贴图 + 色温分布 + 星等分布 + 三层视差
   + 光标连线 + 几何化示意星座（非真实星图）。无第三方素材与库。
   整体亮度固定为「安静」档（LEVEL = 0.55），不与标题争亮度。
   ========================================================================== */
(function () {
    'use strict';

    var LEVEL = 0.55;                                   // 整体亮度：安静档
    var REDUCE = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var DPR = Math.min(window.devicePixelRatio || 1, 2);

    var canvas = document.getElementById('stateSpaceCanvas');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var hero = canvas.parentElement;

    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function gauss() { return (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2; }

    /* ---------- 色温与贴图 ---------- */
    var PAL = {
        blue: [186, 210, 255],
        white: [255, 255, 255],
        warm: [255, 238, 212],
        orange: [255, 206, 160],
        amber: [245, 158, 11]
    };
    var NEB = [
        [44, 84, 168], [72, 62, 156], [30, 112, 148], [112, 84, 176], [58, 96, 190], [140, 108, 168]
    ];
    var SPR = {};

    function mkCanvas(s) { var c = document.createElement('canvas'); c.width = c.height = s; return c; }

    function buildSprites() {
        Object.keys(PAL).forEach(function (name) {
            var c = PAL[name];
            var core = mkCanvas(64), g = core.getContext('2d');
            var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            gr.addColorStop(0, rgba(c, 1));
            gr.addColorStop(0.10, rgba(c, 0.9));
            gr.addColorStop(0.28, rgba(c, 0.30));
            gr.addColorStop(0.6, rgba(c, 0.06));
            gr.addColorStop(1, rgba(c, 0));
            g.fillStyle = gr; g.fillRect(0, 0, 64, 64);

            var halo = mkCanvas(128), g2 = halo.getContext('2d');
            var gr2 = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
            gr2.addColorStop(0, rgba(c, 0.55));
            gr2.addColorStop(0.35, rgba(c, 0.16));
            gr2.addColorStop(1, rgba(c, 0));
            g2.fillStyle = gr2; g2.fillRect(0, 0, 128, 128);

            var sp = mkCanvas(256), g3 = sp.getContext('2d');
            g3.translate(128, 128);
            for (var k = 0; k < 2; k++) {
                var lg = g3.createLinearGradient(-128, 0, 128, 0);
                lg.addColorStop(0, rgba(c, 0)); lg.addColorStop(0.5, rgba(c, 0.9)); lg.addColorStop(1, rgba(c, 0));
                g3.save(); if (k === 1) g3.rotate(Math.PI / 2);
                g3.fillStyle = lg;
                g3.beginPath(); g3.moveTo(-128, 0); g3.lineTo(0, -2.2); g3.lineTo(128, 0); g3.lineTo(0, 2.2); g3.closePath(); g3.fill();
                g3.restore();
            }
            for (var d = 0; d < 2; d++) {
                var lg2 = g3.createLinearGradient(-72, 0, 72, 0);
                lg2.addColorStop(0, rgba(c, 0)); lg2.addColorStop(0.5, rgba(c, 0.34)); lg2.addColorStop(1, rgba(c, 0));
                g3.save(); g3.rotate(Math.PI / 4 + d * Math.PI / 2);
                g3.fillStyle = lg2;
                g3.beginPath(); g3.moveTo(-72, 0); g3.lineTo(0, -1.4); g3.lineTo(72, 0); g3.lineTo(0, 1.4); g3.closePath(); g3.fill();
                g3.restore();
            }
            SPR[name] = { core: core, halo: halo, spike: sp };
        });
    }

    function addNoise(c, amp, alphaToo) {
        var g = c.getContext('2d');
        var img = g.getImageData(0, 0, c.width, c.height), d = img.data;
        for (var i = 0; i < d.length; i += 4) {
            var n = (Math.random() - 0.5) * amp;
            d[i] = clamp(d[i] + n, 0, 255);
            d[i + 1] = clamp(d[i + 1] + n, 0, 255);
            d[i + 2] = clamp(d[i + 2] + n, 0, 255);
            if (alphaToo) d[i + 3] = clamp(d[i + 3] + n, 0, 255);
        }
        g.putImageData(img, 0, 0);
    }

    function pickCol() {
        var r = Math.random();
        return r < 0.30 ? 'blue' : (r < 0.70 ? 'white' : (r < 0.92 ? 'warm' : 'orange'));
    }

    function drawStar(s, x, y, k, alpha) {
        var sp = SPR[s.col], cs = s.r * 2.4 * k;
        alpha *= LEVEL;
        if (alpha <= 0.004) return;
        ctx.globalAlpha = alpha > 1 ? 1 : alpha;
        ctx.drawImage(sp.core, x - cs, y - cs, cs * 2, cs * 2);
        if (s.halo) {
            var hs = cs * s.haloK;
            ctx.globalAlpha = Math.min(1, alpha * s.haloA);
            ctx.drawImage(sp.halo, x - hs, y - hs, hs * 2, hs * 2);
        }
        if (s.spike) {
            var ss = cs * s.spikeK * (s.flare || 1);
            ctx.globalAlpha = Math.min(1, alpha * s.spikeA * (s.flareA || 1));
            ctx.drawImage(sp.spike, x - ss, y - ss, ss * 2, ss * 2);
        }
    }

    /* ---------- 几何化示意星座 ---------- */
    var FIGS = [
        { pts: [[0.05,0.35],[0.28,0.62],[0.5,0.3],[0.72,0.66],[0.95,0.38]], lines: [[0,1],[1,2],[2,3],[3,4]] },
        { pts: [[0.05,0.3],[0.25,0.36],[0.42,0.45],[0.58,0.52],[0.62,0.8],[0.88,0.86],[0.9,0.55]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]] },
        { pts: [[0.5,0.05],[0.2,0.4],[0.5,0.95],[0.8,0.42],[0.5,0.5]], lines: [[0,1],[1,2],[2,3],[3,0],[0,4],[4,2]] },
        { pts: [[0.5,0.05],[0.5,0.95],[0.15,0.45],[0.85,0.5],[0.5,0.45]], lines: [[0,1],[2,3],[0,4],[4,1]] },
        { pts: [[0.02,0.6],[0.2,0.3],[0.38,0.62],[0.56,0.28],[0.74,0.58],[0.98,0.3]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5]] },
        { pts: [[0.1,0.2],[0.5,0.1],[0.35,0.5],[0.5,0.95]], lines: [[0,1],[1,2],[2,0],[2,3]] }
    ];

    /* ---------- 状态 ---------- */
    var W = 0, H = 0, t = 0, last = 0, raf = null;
    var stars = [], figs = [];
    var px = 0.34, py = 0.36, tpx = 0.34, tpy = 0.36;
    var hasPtr = false, idle = 0;
    var neb = null, vig = null;
    var isVisible = true, inViewport = true;

    /* 标题安静区：越靠近中心越暗，避免与标题争亮度 */
    function quiet(x, y) {
        var dx = (x - W / 2) / (W * 0.40);
        var dy = (y - H / 2) / (H * 0.50);
        var d = dx * dx + dy * dy;
        if (d >= 1) return 1;
        var k = 1 - d;
        return 1 - 0.86 * k * k;
    }

    function mkStar(o) {
        var m = o.m !== undefined ? o.m : Math.pow(Math.random(), 2.8);
        return {
            x: o.x, y: o.y,
            r: o.r !== undefined ? o.r : 0.42 + m * 1.5,
            a: o.a !== undefined ? o.a : 0.10 + m * 0.62,
            col: o.col || pickCol(),
            tw: o.tw !== undefined ? o.tw : rnd(0.08, 0.4),
            ph: Math.random() * 6.283,
            layer: o.layer || 0,
            vx: o.vx || 0, vy: o.vy || 0,
            halo: m > 0.66, haloK: rnd(2.8, 4.0), haloA: rnd(0.16, 0.30),
            spike: m > 0.90, spikeK: rnd(3.2, 4.8), spikeA: rnd(0.22, 0.42)
        };
    }

    function mkFig(def, cx, cy, size, rot) {
        var pts = [], c = Math.cos(rot), s = Math.sin(rot);
        for (var i = 0; i < def.pts.length; i++) {
            var fx = (def.pts[i][0] - 0.5) * size, fy = (def.pts[i][1] - 0.5) * size;
            pts.push({
                x: cx + fx * c - fy * s, y: cy + fx * s + fy * c,
                r: rnd(1.5, 2.3), a: rnd(0.7, 0.95), col: pickCol(),
                ph: Math.random() * 6.283, tw: rnd(0.2, 0.5),
                halo: true, haloK: 3.4, haloA: 0.55,
                spike: true, spikeK: rnd(4.2, 6.0), spikeA: 0.75,
                flare: 1, flareA: 1
            });
        }
        return { pts: pts, lines: def.lines, cx: cx, cy: cy, size: size, rot: rot, vx: rnd(-0.008, 0.008), vy: rnd(-0.006, 0.006) };
    }

    function placeFigs(count, sMin, sMax) {
        var out = [], guard = 0, m = Math.min(W, H);
        while (out.length < count && guard < 900) {
            guard++;
            var size = rnd(sMin, sMax) * m;
            var cx = rnd(0.07, 0.93) * W, cy = rnd(0.12, 0.88) * H;
            if (Math.abs(cx - W / 2) < W * 0.25 && Math.abs(cy - H / 2) < H * 0.30) continue;  // 让开标题区
            var ok = true;
            for (var i = 0; i < out.length; i++) {
                if (Math.hypot(out[i].cx - cx, out[i].cy - cy) < (out[i].size + size) * 0.6) { ok = false; break; }
            }
            if (!ok) continue;
            out.push(mkFig(FIGS[out.length % FIGS.length], cx, cy, size, rnd(-0.5, 0.5)));
        }
        return out;
    }

    function moveFigs(dt) {
        for (var i = 0; i < figs.length; i++) {
            var f = figs[i];
            f.cx += f.vx * dt * 60; f.cy += f.vy * dt * 60;
            if (f.cx < 30 || f.cx > W - 30) f.vx = -f.vx;
            if (f.cy < 30 || f.cy > H - 30) f.vy = -f.vy;
            for (var j = 0; j < f.pts.length; j++) {
                var p = f.pts[j];
                if (p._ox === undefined) { p._ox = p.x - f.cx; p._oy = p.y - f.cy; }
                p.x = f.cx + p._ox; p.y = f.cy + p._oy;
            }
        }
    }

    function drawFig(fig, alpha) {
        var i, p, q;
        for (i = 0; i < fig.lines.length; i++) {
            p = fig.pts[fig.lines[i][0]]; q = fig.pts[fig.lines[i][1]];
            var qm = (quiet(p.x, p.y) + quiet(q.x, q.y)) / 2;
            ctx.strokeStyle = rgba([170, 204, 242], 0.05 * alpha * qm * LEVEL);
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
            ctx.strokeStyle = rgba([200, 224, 255], 0.34 * alpha * qm * LEVEL);
            ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        for (i = 0; i < fig.pts.length; i++) {
            p = fig.pts[i];
            var tw = 0.9 + 0.1 * Math.sin(t * p.tw + p.ph);
            drawStar(p, p.x, p.y, 1, p.a * alpha * tw * quiet(p.x, p.y));
        }
    }

    /* ---------- 离屏星云（尘埃）与暗角 ---------- */
    function buildNebula() {
        var NW = Math.max(360, Math.round(W + 40)), NH = Math.max(220, Math.round(H + 40));
        var c = document.createElement('canvas'); c.width = NW; c.height = NH;
        var g = c.getContext('2d');
        g.globalCompositeOperation = 'lighter';
        for (var i = 0; i < 320; i++) {
            var bx = rnd(0, NW), by = rnd(0, NH), br = rnd(0.07, 0.20) * NW;
            var bc = NEB[Math.floor(Math.random() * NEB.length)], ba = rnd(0.008, 0.020);
            var gg = g.createRadialGradient(bx, by, 0, bx, by, br);
            gg.addColorStop(0, rgba(bc, ba));
            gg.addColorStop(0.55, rgba(bc, ba * 0.4));
            gg.addColorStop(1, rgba(bc, 0));
            g.fillStyle = gg;
            g.beginPath(); g.arc(bx, by, br, 0, 6.283); g.fill();
        }
        addNoise(c, 7, false);                             // 颗粒：打散暗部色带
        return c;
    }

    function buildVignette() {
        var VW = Math.max(320, Math.round(W)), VH = Math.max(180, Math.round(H));
        var c = document.createElement('canvas'); c.width = VW; c.height = VH;
        var g = c.getContext('2d');
        var gr = g.createRadialGradient(VW / 2, VH / 2, VH * 0.28, VW / 2, VH / 2, Math.max(VW, VH) * 0.72);
        gr.addColorStop(0, 'rgba(3,9,22,0)');
        gr.addColorStop(1, 'rgba(3,9,22,0.62)');
        g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
        addNoise(c, 6, true);
        return c;
    }

    /* ---------- 构建 ---------- */
    function build() {
        var i, L, cnt;
        stars = []; figs = [];
        t = 0; idle = 0;
        vig = buildVignette();
        neb = buildNebula();

        var conf = [[0, 1.0], [1, 0.6], [2, 0.3]];         // 三层视差：远 / 中 / 近
        for (L = 0; L < conf.length; L++) {
            cnt = Math.round(clamp(W * H / 9000, 120, 300) * conf[L][1]);
            for (i = 0; i < cnt; i++) {
                stars.push(mkStar({
                    x: Math.random() * W, y: Math.random() * H,
                    m: Math.pow(Math.random(), 2.2) * 0.9,
                    layer: conf[L][0],
                    vx: rnd(-0.01, 0.01), vy: rnd(-0.008, 0.008)
                }));
            }
        }
        figs = placeFigs(3, 0.15, 0.21);
        px = 0.34; py = 0.36; tpx = 0.34; tpy = 0.36;
    }

    function resize() {
        var w = hero.clientWidth, h = hero.clientHeight;
        if (!w || !h) return;
        W = w; H = h;
        canvas.width = Math.round(w * DPR);
        canvas.height = Math.round(h * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        build();
        if (REDUCE) render(0);
    }

    /* ---------- 渲染 ---------- */
    function render(dt) {
        var i, s, j;
        if (!W || !H) return;
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);

        px += (tpx - px) * 0.06;
        py += (tpy - py) * 0.06;
        t += dt;

        /* 星云层 */
        if (neb) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.72 * LEVEL;
            ctx.drawImage(neb, -20 + Math.sin(t * 0.05) * 14, -20 + Math.cos(t * 0.04) * 9);
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 1;
        }

        /* 星点（第一遍：基础层） */
        ctx.globalCompositeOperation = 'lighter';
        var par = (px - 0.5) * 2, pary = (py - 0.5) * 2;
        for (i = 0; i < stars.length; i++) {
            s = stars[i];
            s.x += s.vx * dt * 60; s.y += s.vy * dt * 60;
            if (s.x < -24) s.x = W + 24; else if (s.x > W + 24) s.x = -24;
            if (s.y < -24) s.y = H + 24; else if (s.y > H + 24) s.y = -24;
            var depth = s.layer === 0 ? 0.25 : (s.layer === 1 ? 0.6 : 1.1);
            var sx = s.x + par * 16 * depth, sy = s.y + pary * 10 * depth;
            var tw = 0.88 + 0.12 * Math.sin(t * s.tw + s.ph);
            drawStar(s, sx, sy, 1, s.a * tw * quiet(sx, sy));
        }

        /* 指尖星图：光标附近点亮并连线 */
        idle += dt;
        if (!hasPtr && idle > 1.2) {                      // 无操作时虚拟光标缓慢游走
            tpx = 0.5 + 0.32 * Math.sin(t * 0.23);
            tpy = 0.5 + 0.26 * Math.cos(t * 0.17 + 1.1);
        }
        var mx = px * W, my = py * H;
        var R = Math.min(W, H) * 0.42;
        var near = [];
        for (i = 0; i < stars.length; i++) {
            s = stars[i];
            var dp = s.layer === 0 ? 0.25 : (s.layer === 1 ? 0.6 : 1.1);
            var nx = s.x + (px - 0.5) * 32 * dp, ny = s.y + (py - 0.5) * 20 * dp;
            var d = Math.hypot(nx - mx, ny - my);
            if (d < R) {
                var k = 1 - d / R;
                s._sx = nx; s._sy = ny; s._k = k;
                near.push(s);
                drawStar(s, nx, ny, 1 + k * 0.3, Math.min(1, s.a * (0.8 + k * 0.45)));
            } else {
                var tw2 = 0.88 + 0.12 * Math.sin(t * s.tw + s.ph);
                drawStar(s, nx, ny, 1, s.a * tw2 * quiet(nx, ny));
            }
        }
        ctx.lineWidth = 0.9;
        for (i = 0; i < near.length; i++) {               // 星 → 光标
            s = near[i];
            ctx.strokeStyle = rgba([190, 220, 255], 0.62 * s._k * LEVEL);
            ctx.beginPath(); ctx.moveTo(s._sx, s._sy); ctx.lineTo(mx, my); ctx.stroke();
        }
        for (i = 0; i < near.length; i++) {               // 星 ↔ 星
            for (j = i + 1; j < near.length; j++) {
                var a = near[i], b = near[j];
                var dd = Math.hypot(a._sx - b._sx, a._sy - b._sy);
                if (dd < 110) {
                    ctx.strokeStyle = rgba([190, 220, 255], 0.32 * (1 - dd / 110) * Math.min(a._k, b._k) * LEVEL);
                    ctx.beginPath(); ctx.moveTo(a._sx, a._sy); ctx.lineTo(b._sx, b._sy); ctx.stroke();
                }
            }
        }
        var g = ctx.createRadialGradient(mx, my, 0, mx, my, R * 0.55);
        g.addColorStop(0, rgba(PAL.blue, 0.09 * LEVEL / 0.55));
        g.addColorStop(1, rgba(PAL.blue, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(mx, my, R * 0.55, 0, 6.283); ctx.fill();
        drawStar({ col: 'white', r: 1.5, halo: true, haloK: 3.4, haloA: 0.4, spike: true, spikeK: 4.2, spikeA: 0.45 }, mx, my, 1, 0.8);

        /* 示意星座 */
        moveFigs(dt);
        for (i = 0; i < figs.length; i++) drawFig(figs[i], 0.6);

        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        if (vig) ctx.drawImage(vig, 0, 0, W, H);
    }

    function step(now) {
        var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        render(dt);
        raf = window.requestAnimationFrame(step);
    }

    function startAnim() {
        if (!raf && isVisible && inViewport && !REDUCE) {
            last = 0;
            raf = window.requestAnimationFrame(step);
        }
    }
    function stopAnim() {
        if (raf) { window.cancelAnimationFrame(raf); raf = null; }
    }

    /* ---------- 事件 ---------- */
    hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        if (!r.width || !r.height) return;
        tpx = clamp((e.clientX - r.left) / r.width, 0, 1);
        tpy = clamp((e.clientY - r.top) / r.height, 0, 1);
        hasPtr = true; idle = 0;
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hasPtr = false; });

    document.addEventListener('visibilitychange', function () {
        isVisible = !document.hidden;
        if (isVisible) startAnim(); else stopAnim();
    });

    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            inViewport = entries[0].isIntersecting;
            if (inViewport) startAnim(); else stopAnim();
        }, { threshold: 0.01 });
        io.observe(canvas);
    }

    var rz = null;
    window.addEventListener('resize', function () {
        if (rz) window.clearTimeout(rz);
        rz = window.setTimeout(function () { resize(); }, 120);
    }, { passive: true });

    buildSprites();
    resize();
    if (REDUCE) render(0); else startAnim();
})();
