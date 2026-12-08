// "Copy email" button: the address is not in the page as text or a mailto link. It is stored
// reversed in two data attributes and only assembled on click, which keeps simple scrapers away.
// Without JS the button stays hidden. If the clipboard is blocked, the address is shown instead.
export function initCopyEmail(btn) {
  const flip = (s) => [...(s ?? "")].reverse().join("");
  const address = `${flip(btn.dataset.u)}@${flip(btn.dataset.h)}`;
  const label = btn.querySelector("[data-copy-label]");
  if (!label || !btn.dataset.u || !btn.dataset.h) return;
  const original = label.textContent;
  let timer;

  btn.hidden = false;
  btn.addEventListener("click", async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(address);
      label.textContent = "Copied ✓";
      timer = setTimeout(() => { label.textContent = original; }, 2000);
    } catch {
      label.textContent = address;
    }
  });
}
