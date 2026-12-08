import { reduceMotion } from "./utils.js";

// Sidebar: a fixed section list on wide screens, a slide-out drawer on smaller ones.
// The drawer opens from [data-sidebar-open], closes on a link, the backdrop or Escape.
// On pages with matching sections, the link for the section in view gets aria-current.
const WIDE = window.matchMedia("(min-width: 75rem)");

export function initSidebar() {
  const sidebar = document.getElementById("sidebar");
  const opener = document.querySelector("[data-sidebar-open]");
  if (!sidebar) return;
  const closer = sidebar.querySelector("[data-sidebar-close]");
  const backdrop = document.querySelector("[data-sidebar-backdrop]");

  // --- Drawer (narrow screens) ------------------------------------------------------------
  const isOpen = () => document.documentElement.classList.contains("sidebar-open");
  const setInert = () => {
    // Off-canvas drawer must not be reachable by keyboard while closed.
    sidebar.inert = !WIDE.matches && !isOpen();
  };
  const open = () => {
    document.documentElement.classList.add("sidebar-open");
    opener?.setAttribute("aria-expanded", "true");
    setInert();
    (closer ?? sidebar.querySelector("a"))?.focus();
  };
  const close = (returnFocus = true) => {
    if (!isOpen()) return;
    document.documentElement.classList.remove("sidebar-open");
    opener?.setAttribute("aria-expanded", "false");
    setInert();
    if (returnFocus) opener?.focus();
  };

  opener?.addEventListener("click", () => (isOpen() ? close() : open()));
  closer?.addEventListener("click", () => close());
  backdrop?.addEventListener("click", () => close());
  sidebar.addEventListener("click", (e) => {
    if (e.target.closest("a")) close(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });
  WIDE.addEventListener("change", () => {
    close(false);
    setInert();
  });
  setInert();

  // --- Current section highlight ------------------------------------------------------------
  const links = [...sidebar.querySelectorAll("[data-spy]")];
  const sections = links
    .map((a) => document.getElementById(a.dataset.spy))
    .filter(Boolean);
  if (!sections.length) return;

  const mark = (id) => {
    for (const a of links) {
      if (a.dataset.spy === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    }
  };
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
      // The first section (in page order) that crosses the reading line wins.
      const current = sections.find((s) => visible.get(s.id));
      if (current) mark(current.id);
    },
    { rootMargin: "-35% 0px -60% 0px" },
  );
  for (const s of sections) io.observe(s);

  // Smooth jump is handled by CSS scroll-behavior; respect reduced motion there too.
  if (reduceMotion) document.documentElement.style.scrollBehavior = "auto";
}
