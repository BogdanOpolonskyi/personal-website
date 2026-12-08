export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Safe localStorage access (private mode / blocked storage).
export const store = (key, value) => {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    return null;
  }
};

// Run `fn` at most once per animation frame.
export const rafThrottle = (fn) => {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      fn();
    });
  };
};
