// Header rule appears once the page scrolls. Only touches the DOM when the state flips.
export function initHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let scrolled = null;
  const onScroll = () => {
    const next = window.scrollY > 8;
    if (next === scrolled) return;
    scrolled = next;
    header.classList.toggle("is-scrolled", next);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}
