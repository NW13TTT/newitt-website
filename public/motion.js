(function () {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const items = document.querySelectorAll("[data-reveal]");
    if (items.length && "IntersectionObserver" in window) {
        document.documentElement.classList.add("motion-ready");
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
        items.forEach(function (item) { observer.observe(item); });
    }

    const media = document.querySelector("[data-parallax] img");
    if (!media) return;
    let ticking = false;
    const update = function () {
        const offset = Math.min(window.scrollY, 480);
        media.style.transform = "scale(1.06) translate3d(0, " + (offset * 0.12) + "px, 0)";
        ticking = false;
    };
    window.addEventListener("scroll", function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
    }, { passive: true });
})();
