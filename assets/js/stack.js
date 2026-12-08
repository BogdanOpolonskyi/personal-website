import { reduceMotion, rafThrottle } from "./utils.js";

// Stacking About cards: each card shrinks slightly as the next one slides over it.
// Layout values are cached; reads are batched before writes; the scroll listener
// only exists while the stack is near the viewport.
export function initStack() {
  const stack = document.querySelector("[data-stack]");
  const cards = [...document.querySelectorAll("[data-stack] .stack-card")];
  if (!stack || cards.length < 2 || reduceMotion) return;

  const last = cards.length - 1;
  let stickTops = [];
  let heights = [];
  const applied = new Array(last).fill("");

  const measure = () => {
    stickTops = cards.slice(1).map((c) => Number.parseFloat(getComputedStyle(c).top) || 0);
    heights = cards.slice(0, last).map((c) => c.offsetHeight);
  };

  const update = () => {
    const tops = cards.slice(1).map((c) => c.getBoundingClientRect().top); // reads
    tops.forEach((top, i) => { // writes
      const p = (1 - Math.min(1, Math.max(0, (top - stickTops[i]) / heights[i]))).toFixed(3);
      if (p === applied[i]) return;
      applied[i] = p;
      cards[i].style.setProperty("--p", p);
    });
  };
  const onScroll = rafThrottle(update);

  new ResizeObserver(() => {
    measure();
    update();
  }).observe(stack);

  let listening = false;
  new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting === listening) return;
      listening = entry.isIntersecting;
      if (listening) {
        window.addEventListener("scroll", onScroll, { passive: true });
        update();
      } else {
        window.removeEventListener("scroll", onScroll);
      }
    },
    { rootMargin: "100% 0px" },
  ).observe(stack);
}
