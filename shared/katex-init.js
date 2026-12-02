/* KaTeX 自动渲染（2026-12-02）
   43 个教材/对比页一直引用 KaTeX，却始终没人调用 renderMathInElement，
   于是正文里 256 处 \( ... \) 与 \[ ... \] 一直以原始源码示人。
   这里补上调用：只认这两种定界符，代码块内的不碰，单个公式出错不影响整页。 */
(function () {
  function run() {
    if (typeof window.renderMathInElement !== 'function') return;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }
      ],
      throwOnError: false,
      strict: 'ignore',
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option']
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
