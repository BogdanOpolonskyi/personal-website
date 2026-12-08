// Entry point: theme, sidebar, card decks, before/after sliders, stacking cards, sticky header and reveal motion.
// Loaded as <script type="module">, so it is deferred automatically. No dependencies.
import { initTheme } from "./theme.js";
import { initDeck } from "./deck.js";
import { initCompare } from "./compare.js";
import { initMore } from "./more.js";
import { initCopyEmail } from "./copy-email.js";
import { initStack } from "./stack.js";
import { initHeader } from "./header.js";
import { initSidebar } from "./sidebar.js";
import { initReveal } from "./reveal.js";

document.documentElement.classList.add("js");

initTheme();
document.querySelectorAll("[data-deck]").forEach(initDeck);
document.querySelectorAll("[data-compare]").forEach(initCompare);
document.querySelectorAll("[data-more]").forEach(initMore);
document.querySelectorAll("[data-copy-email]").forEach(initCopyEmail);
initStack();
initHeader();
initSidebar();
initReveal();

const year = document.querySelector("[data-year]");
if (year) year.textContent = String(new Date().getFullYear());
