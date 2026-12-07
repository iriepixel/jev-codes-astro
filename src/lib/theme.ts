type DocumentWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

export function applyTheme(next: "dark" | "light") {
  document.documentElement.classList.toggle("dark", next === "dark");
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Ignore storage errors (private browsing, etc.)
  }
}

/**
 * Toggles light/dark theme. When the View Transitions API is supported and
 * motion isn't reduced, animates a circular reveal from `anchor` (or the
 * viewport centre if none is provided).
 */
export function toggleTheme(anchor?: HTMLElement | null) {
  const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
  const doc = document as DocumentWithVT;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!doc.startViewTransition || reduceMotion) {
    applyTheme(next);
    return;
  }

  let x = innerWidth / 2;
  let y = innerHeight / 2;
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  root.style.setProperty("--vt-x", `${x}px`);
  root.style.setProperty("--vt-y", `${y}px`);
  root.style.setProperty("--vt-r", `${r}px`);

  doc.startViewTransition(() => applyTheme(next));
}
