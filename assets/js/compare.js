import { reduceMotion } from "./utils.js";

// Before/after slider. The "before" image is clipped to --pos; a native range input on top
// gives drag, click, touch and keyboard support for free. A short hint sweep plays once
// when the slider first comes into view (never with reduced motion).
export function initCompare(root) {
  const range = root.querySelector("[data-compare-range]");
  if (!range) return;

  const set = (value) => {
    root.style.setProperty("--pos", `${value}%`);
  };
  range.addEventListener("input", () => set(range.value));
  set(range.value);

  if (reduceMotion) return;

  let touched = false;
  for (const ev of ["pointerdown", "keydown", "focus"]) {
    range.addEventListener(ev, () => { touched = true; }, { once: true });
  }

  // Ease 50 -> 30 -> 62 -> 50 so visitors see that the image can be dragged.
  const keys = [50, 30, 62, 50];
  const hint = () => {
    const step = 650;
    const total = step * (keys.length - 1);
    let start = null;
    const frame = (t) => {
      if (touched) return;
      start ??= t;
      const elapsed = Math.min(total, t - start);
      const i = Math.min(keys.length - 2, Math.floor(elapsed / step));
      const p = (elapsed - i * step) / step;
      const e = p < 0.5 ? 2 * p ** 2 : 1 - (-2 * p + 2) ** 2 / 2;
      const value = keys[i] + (keys[i + 1] - keys[i]) * e;
      range.value = String(value);
      set(value);
      if (elapsed < total) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      setTimeout(hint, 400);
    },
    { threshold: 0.6 },
  );
  io.observe(root);
}
