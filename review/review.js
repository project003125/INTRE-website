// Keep the section index in sync when following old deep links or scrolling.
(() => {
    const links = [...document.querySelectorAll('.review-nav a')];
    const headings = links.map(link => document.querySelector(link.hash));
    function updateSection() {
        const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
        let current = 0;
        headings.forEach((heading, i) => {
            if (atEnd || heading.getBoundingClientRect().top <= 130) current = i;
        });
        links.forEach((link, i) => {
            if (i === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    addEventListener('scroll', updateSection, {passive: true});
    addEventListener('resize', updateSection);
    updateSection();
})();
