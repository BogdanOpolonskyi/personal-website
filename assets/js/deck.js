import { reduceMotion, rafThrottle } from "./utils.js";

const EDGE = 2; // px tolerance when deciding "at start / at end"
const TEXT = "blockquote, figcaption, h3, p"; // selectable text inside a card: never starts a drag

// Card deck: native scroll-snap, plus arrows, dots, keyboard and mouse drag.
export function initDeck(deck) {
  const section = deck.closest("section") ?? document;
  const cards = [...deck.querySelectorAll(".quote, .shot")];
  if (!cards.length) return;

  const prev = section.querySelector("[data-deck-prev]");
  const next = section.querySelector("[data-deck-next]");
  const dotsWrap = section.querySelector("[data-deck-dots]");
  const dots = [];

  let first = 0;
  let pending = null;
  let settle;
  let drag = null;
  let moved = false;

  // --- Cached geometry (card positions don't change while scrolling) -------------------
  let targets = [];
  let max = 0;
  const measure = () => {
    // offsetLeft ignores transforms (inactive cards are scaled), unlike getBoundingClientRect.
    const pad = Number.parseFloat(getComputedStyle(deck).paddingLeft) || 0;
    targets = cards.map((c) => c.offsetLeft - pad);
    max = deck.scrollWidth - deck.clientWidth;
  };

  // --- State -> DOM ---------------------------------------------------------------------
  const update = () => {
    const x = deck.scrollLeft;
    let best = 0;
    let bestDist = Infinity;
    targets.forEach((t, i) => {
      const d = Math.abs(t - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    const atEnd = x >= max - EDGE;
    first = best;
    const active = atEnd ? cards.length - 1 : best;
    cards.forEach((c, i) => c.classList.toggle("is-active", i === active));
    dots.forEach((d, i) => d.setAttribute("aria-current", String(i === active)));
    section.classList.toggle("is-static", max <= EDGE);
    deck.classList.toggle("at-end", atEnd);
    deck.classList.toggle("is-moved", x > EDGE);
    if (prev) prev.disabled = x <= EDGE;
    if (next) next.disabled = atEnd;
  };
  const scheduleUpdate = rafThrottle(update);

  // --- Navigation -----------------------------------------------------------------------
  // Slow eased glide when the deck asks for one (data-glide="ms"); native smooth scroll otherwise.
  const glideMs = Number.parseInt(deck.dataset.glide, 10) || 0;
  let glideFrame = null;
  const stopGlide = () => {
    if (glideFrame) cancelAnimationFrame(glideFrame);
    glideFrame = null;
    deck.classList.remove("is-gliding");
  };

  const glide = (left) => {
    stopGlide();
    if (reduceMotion) return deck.scrollTo({ left, behavior: "auto" });
    if (!glideMs) return deck.scrollTo({ left, behavior: "smooth" });

    const from = deck.scrollLeft;
    const dist = left - from;
    if (Math.abs(dist) < 1) return;
    const dur = Math.min(glideMs * 1.6, glideMs + Math.abs(dist) * 0.25);
    let start = null;
    deck.classList.add("is-gliding");
    const frame = (t) => {
      start ??= t;
      const p = Math.min(1, (t - start) / dur);
      const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      deck.scrollLeft = from + dist * e;
      if (p < 1) {
        glideFrame = requestAnimationFrame(frame);
      } else {
        stopGlide();
        pending = null;
        update();
      }
    };
    glideFrame = requestAnimationFrame(frame);
  };

  const goTo = (index) => {
    let i = Math.max(0, Math.min(cards.length - 1, index));
    const left = Math.min(targets[i], max);
    // Near the end several cards share one scroll position: remember the first of them.
    while (i > 0 && targets[i - 1] >= max - EDGE) i--;
    pending = i;
    glide(left);
  };
  const base = () => pending ?? first;

  // --- Controls -------------------------------------------------------------------------
  if (dotsWrap) {
    cards.forEach((_, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.tabIndex = -1;
      b.setAttribute("aria-label", `Card ${i + 1}`);
      b.addEventListener("click", () => goTo(i));
      dotsWrap.append(b);
      dots.push(b);
    });
  }
  prev?.addEventListener("click", () => goTo(base() - 1));
  next?.addEventListener("click", () => goTo(base() + 1));
  deck.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    goTo(base() + (e.key === "ArrowRight" ? 1 : -1));
  });

  deck.addEventListener(
    "scroll",
    () => {
      scheduleUpdate();
      clearTimeout(settle);
      settle = setTimeout(() => { pending = null; }, 200);
    },
    { passive: true },
  );
  deck.addEventListener("scrollend", () => {
    pending = null;
    update();
  });
  new ResizeObserver(() => {
    measure();
    update();
  }).observe(deck);

  // --- Mouse drag (touch already swipes natively) ---------------------------------------
  // Window listeners exist only for the duration of a drag.
  const onPointerMove = (e) => {
    const dx = e.clientX - drag.x;
    if (!moved && Math.abs(dx) > 6) {
      moved = true;
      deck.classList.add("is-dragging");
    }
    if (moved) deck.scrollLeft = drag.left - dx;
  };
  const endDrag = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", endDrag);
    window.removeEventListener("pointercancel", endDrag);
    drag = null;
    if (!moved) return;
    deck.classList.remove("is-dragging");
    update();
    goTo(first);
  };
  deck.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    // Pressing on text selects it instead of dragging, so quotes can be copied.
    if (e.target.closest(TEXT)) return;
    drag = { x: e.clientX, left: deck.scrollLeft };
    moved = false;
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
  });
  deck.addEventListener(
    "click",
    (e) => {
      if (!moved) return;
      e.preventDefault();
      e.stopPropagation();
      moved = false;
    },
    true,
  );
  deck.addEventListener("dragstart", (e) => e.preventDefault());

  // --- Autoplay -------------------------------------------------------------------------
  // data-autoplay="ms": pauses on hover, focus, interaction, text selection, off-screen and
  // hidden tab. The timer itself only runs while the deck is visible. Never runs with
  // reduced motion.
  const autoplayMs = Number.parseInt(deck.dataset.autoplay, 10) || 0;
  if (autoplayMs && !reduceMotion) {
    let hovering = false;
    let focused = false;
    let inView = false;
    let holdUntil = 0;
    let timer = null;

    const hold = () => { holdUntil = Date.now() + autoplayMs * 2; };
    // Don't slide a quote away while someone has text selected in it.
    const selecting = () => {
      const sel = document.getSelection();
      return Boolean(sel && !sel.isCollapsed && deck.contains(sel.anchorNode));
    };
    const canPlay = () =>
      !hovering && !focused && !drag && !selecting() && Date.now() > holdUntil;
    const tick = () => {
      if (!canPlay()) return;
      if (deck.scrollLeft >= max - EDGE) goTo(0);
      else goTo(base() + 1);
    };
    const syncTimer = () => {
      const shouldRun = inView && !document.hidden;
      if (shouldRun && timer === null) timer = setInterval(tick, autoplayMs);
      else if (!shouldRun && timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    deck.addEventListener("mouseenter", () => { hovering = true; });
    deck.addEventListener("mouseleave", () => { hovering = false; });
    section.addEventListener("focusin", () => { focused = true; });
    section.addEventListener("focusout", () => { focused = false; });
    for (const ev of ["pointerdown", "wheel", "touchstart"]) {
      deck.addEventListener(ev, () => { stopGlide(); hold(); }, { passive: true });
    }
    for (const b of [prev, next, ...dots]) b?.addEventListener("click", hold);

    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncTimer();
      },
      { threshold: 0.4 },
    ).observe(deck);
    document.addEventListener("visibilitychange", syncTimer);
  }

  measure();
  update();
}
