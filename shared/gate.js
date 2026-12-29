/* INTRE 阅读须知门禁（2026-10-31 主理会话令；同日视觉改版＋外审文案返修 v1.1；2026-12-02 记忆改为 7 天）——全站首次访问拦截，localStorage 记住 7 天 */
(function () {
  var KEY = 'intre-gate-ack';
  var TTL = 7 * 24 * 60 * 60 * 1000;   // 7 天
  function acknowledged() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var t = parseInt(raw, 10) || 0;          // 兼容旧值 '1'
        if (t === 0) { t = Date.now(); localStorage.setItem(KEY, String(t)); }
        if (Date.now() - t < TTL) return true;
        localStorage.removeItem(KEY);
        return false;
      }
      if (sessionStorage.getItem(KEY) === '1') return true;   // 老会话记忆仍认
    } catch (e) {}
    return false;
  }
  if (acknowledged()) return;
  if (document.querySelector('.intre-gate')) return;
  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    // Keep the reading surface opaque. Legacy standalone pages may omit brand.css.
    var css = `
      .intre-gate {
        --ig-pad: clamp(20px, 4vw, 36px);
        --ig-accent: var(--link,#1f4880);
        --ig-rule: var(--border-faint,rgba(31,72,128,.1));
        position:fixed; inset:0; z-index:9999; display:flex; align-items:center; justify-content:center;
        box-sizing:border-box; margin:0; width:100%; height:100%; max-width:none; max-height:none;
        padding:20px; border:0; background:rgba(10,30,61,.55); color:var(--text-body,#334155);
        -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);
        font-family:var(--font-body,"Inter",-apple-system,BlinkMacSystemFont,"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif);
        text-align:left; animation:igFade .18s ease-out;
      }
      .intre-gate::backdrop { background:transparent; }
      .intre-gate * { box-sizing:border-box; }
      .ig-card {
        display:flex; flex-direction:column; width:100%; max-width:736px; max-height:100%;
        overflow:hidden; background:var(--bg-surface,#fff);
        border:1px solid var(--border-subtle,rgba(31,72,128,.14)); border-radius:20px;
        box-shadow:0 40px 90px -36px rgba(10,30,61,.55),0 8px 24px -12px rgba(10,30,61,.25);
        animation:igRise .22s cubic-bezier(.2,.8,.2,1);
      }
      .ig-head {
        position:relative; isolation:isolate; overflow:hidden; display:flex; align-items:center;
        justify-content:space-between; flex:none; gap:12px; padding:22px var(--ig-pad);
        background:var(--book-dusk,var(--color-navy-800,#122f5c));
      }
      .intre-gate .ig-card .ig-head :is(.ig-title,.ig-brand,.ig-kicker) { color:white; }
      .ig-head .ig-kicker {
        margin:0 0 6px; font:500 var(--text-2xs,.6875rem)/1.4 var(--font-mono,monospace);
        letter-spacing:.16em; text-transform:uppercase; opacity:.82;
      }
      .ig-title { margin:0; font-size:var(--text-xl,1.5rem); line-height:1.3; font-weight:700; }
      .ig-brand { font:600 21px/1 var(--wordmark,sans-serif); letter-spacing:0; white-space:nowrap; }
      .ig-engraving {
        position:absolute; inset:0 0 0 auto; width:82%; height:100%; z-index:-1;
        stroke:white; fill:none; stroke-width:.8; opacity:.2; pointer-events:none;
        -webkit-mask-image:linear-gradient(to left,transparent calc(var(--ig-pad) + 88px),black calc(var(--ig-pad) + 150px));
        mask-image:linear-gradient(to left,transparent calc(var(--ig-pad) + 88px),black calc(var(--ig-pad) + 150px));
      }
      @supports not ((mask-image:linear-gradient(black,transparent)) or (-webkit-mask-image:linear-gradient(black,transparent))) {
        .ig-engraving { display:none; }
      }
      .ig-body {
        min-height:0; overflow-y:auto; overscroll-behavior:contain;
        padding:6px var(--ig-pad) 20px; scroll-padding:12px;
        font-size:var(--text-sm,.875rem); line-height:1.75; overflow-wrap:anywhere;
      }
      .ig-body dl { margin:0; padding:0; }
      .ig-row {
        display:grid; grid-template-columns:6em minmax(0,1fr); gap:20px;
        padding:13px 0; border-bottom:1px solid var(--ig-rule);
      }
      .ig-row:last-child { border-bottom:0; }
      .ig-row .ig-k { margin:0; font-weight:700; color:var(--ig-accent); }
      .ig-row .ig-v { margin:0; color:inherit; text-wrap:balance; }
      .ig-more {
        margin:6px 0 0; padding:0; border:1px solid var(--border-subtle,rgba(31,72,128,.14));
        border-radius:10px; background:var(--bg-surface-2,#f8fafc);
      }
      .ig-more[open] { background:var(--bg-surface,#fff); }
      .ig-more summary {
        display:flex; align-items:center; gap:10px; padding:12px 16px; border-radius:9px;
        font-size:inherit; font-weight:600; line-height:1.5; color:var(--text-strong,#1a3866);
        cursor:pointer; list-style:none;
      }
      .ig-more summary::-webkit-details-marker { display:none; }
      .ig-more summary svg, .ig-btn svg {
        width:18px; height:18px; flex:none; stroke:currentColor; stroke-width:1.6;
        stroke-linecap:round; stroke-linejoin:round; fill:none;
      }
      .ig-more summary::after {
        content:""; flex:none; width:7px; height:7px; margin:-4px 2px 0 auto;
        border-right:2px solid currentColor; border-bottom:2px solid currentColor;
        transform:rotate(45deg); transition:transform .18s ease;
      }
      .ig-more[open] summary::after { transform:translateY(4px) rotate(-135deg); }
      .ig-more summary:hover { color:var(--ig-accent); }
      .ig-full { padding:0 16px; border-top:1px solid var(--ig-rule); }
      .ig-clause { padding:12px 0; border-bottom:1px solid var(--ig-rule); }
      .ig-clause:last-child { border-bottom:0; }
      .ig-clause b { display:block; margin-bottom:3px; color:var(--text-strong,#1a3866); }
      .ig-clause span { display:block; }
      .ig-foot {
        display:flex; flex:none; align-items:center; justify-content:space-between; gap:14px;
        padding:18px var(--ig-pad); border-top:1px solid var(--ig-rule);
      }
      .ig-hint { font-size:var(--text-xs,.75rem); line-height:1.6; color:var(--text-muted,#475569); text-wrap:balance; }
      .ig-btn {
        display:inline-flex; align-items:center; justify-content:center; flex:none; gap:12px;
        max-width:100%; min-height:46px; padding:12px 22px; border:0; border-radius:999px;
        background:var(--color-navy-600,#1f4880); color:#fff; cursor:pointer;
        font:600 var(--text-sm,.875rem)/1.5 var(--font-body,sans-serif);
        transition:background .15s ease;
      }
      .ig-btn:hover { background:var(--color-navy-500,#2a5da0); }
      .ig-btn svg { transition:transform .18s ease; }
      .ig-btn:hover svg { transform:translateX(3px); }
      .intre-gate :is(summary,.ig-btn,.ig-body):focus-visible { outline:2px solid var(--ig-accent); outline-offset:2px; }
      .intre-gate .ig-card .ig-body:focus-visible { outline-offset:-3px; }
      html[data-theme="dark"] .intre-gate {
        --ig-accent:var(--link,#8fb7e8); --ig-rule:rgba(255,255,255,.1);
        --bg-surface:var(--paper,#101d31); --bg-surface-2:var(--silicon-panel,#16263d);
        --text-strong:#f1f6fb; --text-muted:#a9b9cd; color:#dce6f2;
      }
      html[data-theme="dark"] .ig-card { border-color:rgba(255,255,255,.1); }
      html[data-theme="dark"] .ig-head { border-bottom:1px solid var(--ig-rule); }
      html[data-theme="dark"] .ig-btn { background:#2a5da0; }
      .ig-out { opacity:0; transition:opacity .16s ease; }
      @media (max-width:768px) {
        .intre-gate { -webkit-backdrop-filter:blur(12px); backdrop-filter:blur(12px); }
      }
      @media (max-height:740px) {
        .ig-head { padding-block:16px; }
        .ig-row { padding-block:10px; }
        .ig-foot { padding-block:14px; }
      }
      @media (max-width:620px) {
        .ig-foot { flex-direction:column-reverse; align-items:stretch; gap:8px; }
        .ig-hint { text-align:center; }
        .ig-btn { width:100%; }
      }
      @media (max-width:560px) {
        .intre-gate { padding:0; }
        .ig-card { height:100%; border:0; border-radius:0; }
        .ig-head { padding-block:calc(16px + env(safe-area-inset-top)) 16px; }
        .ig-body { padding-block:4px 14px; }
        .ig-row { grid-template-columns:5em minmax(0,1fr); gap:14px; padding-block:11px; }
        .ig-foot { padding-block:12px calc(12px + env(safe-area-inset-bottom)); }
        .ig-more summary { padding-inline:12px; font-size:var(--text-xs,.75rem); }
        .ig-full { padding-inline:12px; }
      }
      @media (max-width:360px) {
        .intre-gate { --ig-pad:16px; }
        .ig-row { grid-template-columns:1fr; gap:2px; }
        .ig-more summary svg { display:none; }
        .ig-hint { font-size:var(--text-2xs,.6875rem); }
      }
      @media (max-height:500px) {
        .intre-gate { padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left); }
        .ig-head { padding-block:10px; }
        .ig-head .ig-heading { display:flex; align-items:baseline; gap:14px; }
        .ig-title { font-size:var(--text-lg,1.25rem); }
        .ig-foot { padding-block:8px calc(8px + env(safe-area-inset-bottom)); }
      }
      @media (max-height:500px) and (max-width:640px) {
        .ig-engraving { display:none; }
      }
      @media (prefers-reduced-motion:reduce) {
        .intre-gate,.ig-card,.ig-btn,.ig-btn svg,.ig-more summary::after { animation:none; transition:none; }
        .ig-btn:hover svg { transform:none; }
      }
      @keyframes igFade { from{opacity:0} to{opacity:1} }
      @keyframes igRise { from{opacity:0; transform:translateY(8px)} to{opacity:1; transform:none} }
    `;
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    var rows = [
      ['阶段状态', '本项目处于早期建构阶段（理论蓝图期），内容持续修订中，暂不宜作为定稿引用。'],
      ['术语变动', '术语与命名可能随版本修订调整，请以各页标注的最新版本为准。'],
      ['错漏与修订', '内容可能存在错漏，欢迎指出；学术规范与伦理相关问题将优先核实（不构成持续更新承诺）。'],
      ['反馈渠道', '如有异议或勘误建议，欢迎邮件反馈：zhou781670711@outlook.com（仅用于沟通，不作他用）。'],
      ['非专业建议', '本站内容不构成医疗、心理诊断、治疗或任何专业建议；干预语法（如 DMD）为研究性描述、量表数值为示例，均不可用于个体诊疗或产品决策；相关需求请咨询合格专业人士。'],
      ['非机构背书', '站内观点仅代表作者个人，不代表任何教育或研究机构立场。']
    ];
    var full = [
      ['框架定位', 'INTRE 受益于变量范式的测量与因果研究成果，并以状态范式在功能层补状态描述与干预语法——两套范式分工而非替代。'],
      ['研究快照·无更新义务', '页面内容为撰写时点快照，按「现状」提供（as is）；作者不承担持续更新或纠错义务。在法律允许的最大范围内不承担责任；本条不排除依法不得排除的责任（如故意或重大过失、人身损害）。'],
      ['学术引用规范', '本站原创内容采用 CC0 1.0 公共领域贡献（第三方内容除外，见下条）；CC0 不免除学术诚信义务——引用请注明出处、版本与访问日期（此为学术规范请求，非 CC0 附加条件）。'],
      ['未认证声明', '本站内容（含 REVER 伦理引擎设计、实验方案与量表数值）未经伦理审查、同行评审定稿或任何监管认证（不构成 IRB／伦理委员会批准、医疗器械注册或心理治疗资质）；REVER 为设计性伦理护栏，不构成伦理合规认证或合规依据。'],
      ['第三方内容', '站内涉及的 DSM-5、RDoC 等第三方分类体系，其版权与商标归原机构；外部链接（Zenodo、GitHub 等）内容归其所有者，链接不构成背书。'],
      ['观点属性', '本框架属建构期一家之言，不代表学界共识；建议将支持性与批评性证据并读。'],
      ['未成年人提示', '本站面向研究者与成年读者；未满 18 周岁请在监护人指导下阅读，本站不提供任何专业服务。'],
      ['隐私与数据', '本站不主动收集个人数据；门禁仅在你本机 localStorage 记住「已确认」7 天（可用浏览器清站点数据随时清除）；邮件反馈以邮件内容为限。'],
      ['适用法律与管辖', '本须知及本站使用适用中华人民共和国法律；因本站内容产生的争议，由作者住所地有管辖权的人民法院管辖。']
    ];
    var trs = rows.map(function (r) {
      return '<div class="ig-row"><dt class="ig-k">' + r[0] + '</dt><dd class="ig-v">' + r[1] + '</dd></div>';
    }).join('');
    var ps = full.map(function (r) {
      return '<div class="ig-clause"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
    }).join('');

    // Engraved lines interpolate between two curves and stay clear of the wordmark.
    var lines = '';
    for (var i = 0; i <= 18; i++) {
      lines += '<path d="M0 ' + (106 + i * 4) + ' C130 ' + (112 - i * 8) +
        ' 170 ' + (-45 + i * 11) + ' 304 ' + (38 + i * 4) +
        ' S420 ' + (111 - i * 6) + ' 550 ' + (74 - i * 9) + '"/>';
    }
    var nativeDialog = typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal;
    var ov = document.createElement(nativeDialog ? 'dialog' : 'div');
    ov.className = 'intre-gate';
    if (!nativeDialog) ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'igTitle');
    ov.innerHTML =
      '<div class="ig-card">' +
        '<div class="ig-head">' +
          '<svg class="ig-engraving" viewBox="0 0 540 100" preserveAspectRatio="none" aria-hidden="true">' + lines + '</svg>' +
          '<div class="ig-heading"><p class="ig-kicker" lang="en">Reading Notice</p><div class="ig-title" id="igTitle">阅读须知</div></div>' +
          '<div class="ig-brand">INTRE</div>' +
        '</div>' +
        '<div class="ig-body" tabindex="0" role="region" aria-labelledby="igTitle">' +
          '<dl>' + trs + '</dl>' +
          '<details class="ig-more"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H5v18h14V8l-5-5v5h5M9 12h6M9 16h6"/></svg>阅读完整声明（免责与使用条款 · 9 条）</summary><div class="ig-full">' + ps + '</div></details>' +
        '</div>' +
        '<div class="ig-foot"><div class="ig-hint" id="igHint">确认后在本浏览器记住 7 天 · 按 Esc 可暂离（不记忆）</div>' +
          '<button class="ig-btn" type="button" aria-describedby="igHint" autofocus>我已阅读并理解 · 确认进入<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>' +
        '</div>' +
      '</div>';
    var previousFocus = document.activeElement;
    var previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.appendChild(ov);
    var btn = ov.querySelector('.ig-btn');
    var summary = ov.querySelector('.ig-more summary');
    var body = ov.querySelector('.ig-body');
    summary.parentNode.addEventListener('toggle', function () {
      if (!this.open) return;
      // Scroll the disclosure within the notice only, keeping the page underneath still.
      body.scrollTop += this.getBoundingClientRect().top - body.getBoundingClientRect().top - 8;
    });
    if (nativeDialog) ov.showModal();
    else btn.focus();
    function close(remember) {
      if (ov.classList.contains('ig-out')) return;
      if (remember) { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }
      ov.classList.add('ig-out');
      window.setTimeout(function () {
        if (nativeDialog) ov.close();
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        document.documentElement.style.overflow = previousOverflow;
        if (!nativeDialog && previousFocus) previousFocus.focus();
      }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 160);
    }
    btn.addEventListener('click', function () { close(true); });
    ov.addEventListener('cancel', function (e) { e.preventDefault(); close(false); });
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
      if (e.key === 'Tab') {
        var f = [body, summary, btn];
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); btn.focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i === -1)) { e.preventDefault(); body.focus(); }
      }
    });
  });
})();
