const GLYPHS = "▓▒░█╳╱─#?!*+";

/**
 * Attaches randomized CRT hover glitches to:
 * - `[data-glitch-text]` elements: brief width-locked character scramble +
 *   randomized chromatic split/skew snap.
 * - `[data-glitch-icon]` elements: brief randomized chromatic drop-shadow +
 *   micro-jitter snap.
 *
 * Runs only on hover-capable devices and respects `prefers-reduced-motion`
 * and clean mode (`html[data-tv-clean]`).
 */
export function initHoverGlitch() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(hover: hover)").matches) return;

  // 1. Text links & buttons: randomized in-place character decode + chromatic snap.
  document.querySelectorAll<HTMLElement>("[data-glitch-text]").forEach((el) => {
    const original = el.textContent ?? "";
    if (!original.trim()) return;
    el.dataset.glitch = original;

    let timer: ReturnType<typeof setInterval> | undefined;
    let endTimer: ReturnType<typeof setTimeout> | undefined;
    let active = false;

    const reset = () => {
      if (timer) clearInterval(timer);
      if (endTimer) clearTimeout(endTimer);
      timer = undefined;
      endTimer = undefined;
      active = false;
      el.textContent = original;
      el.dataset.glitch = original;
      el.style.minWidth = "";
      el.classList.remove("is-glitching");
    };

    const trigger = () => {
      if (document.documentElement.hasAttribute("data-tv-clean")) return;
      if (active) reset();
      active = true;

      // Lock rendered width during scramble so sibling nav/work items never shift.
      el.style.minWidth = `${Math.ceil(el.getBoundingClientRect().width)}px`;

      const dir = Math.random() < 0.5 ? -1 : 1;
      const shift = (2 + Math.random() * 3.5).toFixed(1);
      const skew = ((Math.random() - 0.5) * 10).toFixed(1);
      el.style.setProperty("--lg-dir", String(dir));
      el.style.setProperty("--lg-shift", `${shift}px`);
      el.style.setProperty("--lg-skew", `${skew}deg`);
      el.classList.add("is-glitching");

      const totalSteps = 3 + Math.floor(Math.random() * 3); // 3-5 rapid frames
      let step = 0;

      const tick = () => {
        step++;
        if (step > totalSteps) {
          reset();
          return;
        }
        // Progressively resolve more characters back to the real label each tick.
        const corruptChance = Math.max(0.18, 0.72 - (step / totalSteps) * 0.55);
        let scrambled = "";
        for (let i = 0; i < original.length; i++) {
          const ch = original[i];
          if (ch === " " || Math.random() >= corruptChance) {
            scrambled += ch;
          } else {
            scrambled += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
        }
        el.textContent = scrambled;
        el.dataset.glitch = scrambled;
      };

      tick();
      timer = setInterval(tick, 46);
      endTimer = setTimeout(reset, totalSteps * 46 + 60);
    };

    const host = el.closest("a, button") ?? el;
    host.addEventListener("pointerenter", trigger);
    host.addEventListener("pointerleave", reset);
  });

  // 2. Icon controls: crisp randomized chromatic snap on hover.
  document.querySelectorAll<HTMLElement>("[data-glitch-icon]").forEach((el) => {
    let endTimer: ReturnType<typeof setTimeout> | undefined;

    const trigger = () => {
      if (document.documentElement.hasAttribute("data-tv-clean")) return;
      const dir = Math.random() < 0.5 ? -1 : 1;
      const shift = (1.8 + Math.random() * 2.4).toFixed(1);
      el.style.setProperty("--lg-dir", String(dir));
      el.style.setProperty("--lg-shift", `${shift}px`);
      el.classList.remove("is-icon-glitching");
      // Force reflow so rapid re-hovers replay the keyframe cleanly.
      void el.offsetWidth;
      el.classList.add("is-icon-glitching");

      clearTimeout(endTimer);
      endTimer = setTimeout(() => {
        el.classList.remove("is-icon-glitching");
      }, 210);
    };

    el.addEventListener("pointerenter", trigger);
  });
}
