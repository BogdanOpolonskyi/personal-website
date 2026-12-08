import { reduceMotion, store } from "./utils.js";

// Theme: follows the system until the visitor picks one. Every [data-theme-toggle]
// (header on small screens, sidebar on wide ones) flips it and keeps its label in sync.
export function initTheme() {
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll("[data-theme-toggle]")];
  if (!buttons.length) return;

  const dark = window.matchMedia("(prefers-color-scheme: dark)");
  const current = () => root.dataset.theme || (dark.matches ? "dark" : "light");
  const other = () => (current() === "dark" ? "light" : "dark");
  const syncLabel = () => {
    for (const b of buttons) b.setAttribute("aria-label", `Switch to ${other()} theme`);
  };

  const toggle = () => {
    const next = other();
    // Update the label inside apply: with a view transition the theme flips a frame later.
    const apply = () => {
      root.dataset.theme = next;
      syncLabel();
    };
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
    else apply();
    store("theme", next);
  };

  for (const b of buttons) b.addEventListener("click", toggle);
  dark.addEventListener("change", syncLabel);
  syncLabel();
}
