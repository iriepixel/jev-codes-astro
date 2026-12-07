export type BurstIntensity = "micro" | "medium" | "heavy" | "zap";

export interface TvBurstDetail {
  intensity: BurstIntensity;
  duration: number;
  direction: -1 | 1;
  channel?: number;
}

export const TV_BURST_EVENT = "jev:tv-burst";
export const TV_CHANNEL_EVENT = "jev:tv-channel";

/** Requests a direct channel switch (`1`..`6`, e.g. from keyboard shortcuts). */
export function selectChannel(channel: number) {
  window.dispatchEvent(new CustomEvent<{ channel: number }>(TV_CHANNEL_EVENT, { detail: { channel } }));
}

let clockStarted = false;
let burstTimer: ReturnType<typeof setTimeout> | undefined;
let clearTimer: ReturnType<typeof setTimeout> | undefined;

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/**
 * Fires a synchronized analog interference burst across the entire TV:
 * portrait canvas, heading chromatic split, scanlines, and RF snow react on
 * the same frame.
 */
export function triggerSignalBurst(
  intensity: BurstIntensity,
  options?: { duration?: number; channel?: number },
) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const defaultDurations: Record<BurstIntensity, [number, number]> = {
    micro: [140, 250],
    medium: [280, 480],
    heavy: [500, 820],
    zap: [380, 540],
  };

  const [minD, maxD] = defaultDurations[intensity];
  const duration = options?.duration ?? Math.round(rand(minD, maxD));
  const direction: -1 | 1 = Math.random() < 0.5 ? -1 : 1;

  const root = document.documentElement;
  root.dataset.tvBurst = intensity;
  root.style.setProperty("--tv-dir", String(direction));

  clearTimeout(clearTimer);
  clearTimer = setTimeout(() => {
    delete root.dataset.tvBurst;
  }, duration);

  const detail: TvBurstDetail = {
    intensity,
    duration,
    direction,
    channel: options?.channel,
  };
  window.dispatchEvent(new CustomEvent<TvBurstDetail>(TV_BURST_EVENT, { detail }));
}

/**
 * Starts the organic randomized interference scheduler. Pauses automatically
 * when the browser tab is hidden and disables under `prefers-reduced-motion`.
 */
export function startSignalClock() {
  if (clockStarted) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clockStarted = true;

  const scheduleNext = () => {
    clearTimeout(burstTimer);
    if (document.hidden) return;

    // Weighted organic cadence: lively analog interference that echoes the
    // boot-up feel with regular medium tracking hits and periodic heavy bursts.
    const delay = rand(1200, 3600);
    burstTimer = setTimeout(() => {
      if (document.hidden) return;
      const roll = Math.random();
      if (roll < 0.35) {
        triggerSignalBurst("micro");
      } else if (roll < 0.78) {
        triggerSignalBurst("medium");
      } else {
        triggerSignalBurst("heavy");
      }
      scheduleNext();
    }, delay);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(burstTimer);
    } else {
      scheduleNext();
    }
  });

  // Brief analog lock-in jitter as the CRT beam finishes warming up.
  setTimeout(() => {
    if (!document.hidden) {
      triggerSignalBurst("medium", { duration: 280 });
      scheduleNext();
    }
  }, 700);
}
