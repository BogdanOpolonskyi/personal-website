import { reduceMotion } from "./utils.js";

// Only elements below the fold start hidden, so nothing visible ever flashes.
export function initReveal() {
  if (reduceMotion) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.remove("pre");
        io.unobserve(target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );

  // Read all positions first, then write, so layout is computed once.
  const below = [...document.querySelectorAll(".reveal")].filter(
    (el) => el.getBoundingClientRect().top > window.innerHeight,
  );
  for (const el of below) {
    el.classList.add("pre");
    io.observe(el);
  }
}
