(() => {
  const bar = document.querySelector(".sticky-cta");
  const heroBtn = document.querySelector("[data-hero-cta]");
  const end = document.querySelector("[data-cta-end]") || document.querySelector(".site-footer");
  if (!bar || !heroBtn || !("IntersectionObserver" in window)) return;

  let heroVisible = true;
  let endVisible = false;
  const sync = () => {
    const show = !heroVisible && !endVisible && window.matchMedia("(max-width: 47.99rem)").matches;
    bar.hidden = !show;
    document.body.classList.toggle("sticky-on", show);
  };

  new IntersectionObserver((entries) => {
    heroVisible = entries[0].isIntersecting;
    sync();
  }, { threshold: 0.15 }).observe(heroBtn);

  if (end) {
    new IntersectionObserver((entries) => {
      endVisible = entries[0].isIntersecting;
      sync();
    }, { threshold: 0.05 }).observe(end);
  }

  window.addEventListener("resize", sync);
  sync();
})();
