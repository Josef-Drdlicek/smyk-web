/** Moves [data-parallax] layers slower than the page scroll. Skipped when the user prefers reduced motion. */
export function initParallax(speed = 0.35) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layers = [...document.querySelectorAll<HTMLElement>("[data-parallax]")];
  if (!layers.length) return;

  let queued = false;
  const update = () => {
    queued = false;
    const y = window.scrollY;
    // Only the hero is above the fold, so stop work once it has scrolled away.
    if (y > window.innerHeight * 1.2) return;
    for (const el of layers) el.style.transform = `translate3d(0, ${y * speed}px, 0) scale(1.05)`;
  };
  addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
}
