// "Show all" toggle: [data-more] button expands its section (aria-controls) by adding .is-open.
// Without JS every item stays visible; CSS decides when the button and the cut-off apply.
export function initMore(btn) {
  const target = document.getElementById(btn.getAttribute("aria-controls"));
  const wrap = target?.parentElement;
  if (!wrap) return;
  const total = target.children.length;
  const label = btn.textContent.trim() || `Show all ${total}`;

  btn.hidden = false;
  btn.addEventListener("click", () => {
    const open = wrap.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Show fewer" : label;
    if (!open) wrap.scrollIntoView({ block: "start" });
  });
}
