import {
  BufferAttribute,
  BufferGeometry,
  Color,
  FogExp2,
  Group,
  Line,
  LineBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from "three";
import { TV_BURST_EVENT, type BurstIntensity, type TvBurstDetail } from "@/lib/tv-signal";

const DARK_ACCENTS = [0xf2c128, 0x4ade80, 0x38e5ff, 0x60a5fa, 0xe879f9, 0xf87171];
const LIGHT_ACCENTS = [0x9a6d00, 0x15803d, 0x0e7490, 0x1d4ed8, 0xa21caf, 0xb91c1c];
const DARK_BASE = new Color(0x8a877d);
const LIGHT_BASE = new Color(0x78716c);

/**
 * Boots the lightweight, 30fps-capped Three.js sweeping diagonal analog
 * waveform ribbon + faint peripheral phosphor dust inside `container`.
 */
export function mountBgScene(container: HTMLDivElement) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
  } catch {
    return;
  }

  renderer.setPixelRatio(1);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const fog = new FogExp2(0x0d0d0d, 0.068);
  scene.fog = fog;

  const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 45);
  camera.position.set(0, 0, 8.2);

  // Faint peripheral phosphor dust biased away from the center column.
  const PARTICLE_COUNT = 42;
  const particlePos = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    let x = (Math.random() - 0.5) * 15;
    if (Math.abs(x) < 2.2) x += x < 0 ? -2.4 : 2.4;
    particlePos[i3] = x;
    particlePos[i3 + 1] = (Math.random() - 0.5) * 9.5;
    particlePos[i3 + 2] = (Math.random() - 0.5) * 5 - 1.5;
  }
  const particleGeo = new BufferGeometry();
  particleGeo.setAttribute("position", new BufferAttribute(particlePos, 3));
  const particleMat = new PointsMaterial({
    color: 0x8a877d,
    size: 0.042,
    transparent: true,
    opacity: 0.3,
    sizeAttenuation: true,
  });
  const particles = new Points(particleGeo, particleMat);
  scene.add(particles);

  // Sweeping diagonal analog waveform: 5 staggered open hairline traces.
  const ribbonGroup = new Group();
  ribbonGroup.position.set(0.3, -0.15, -1.0);
  ribbonGroup.rotation.set(0.18, -0.14, 0.32);

  const RIBBON_TRACES = 5;
  const RIBBON_PTS = 96;
  const xTable = new Float32Array(RIBBON_PTS);
  for (let i = 0; i < RIBBON_PTS; i++) {
    xTable[i] = (i / (RIBBON_PTS - 1) - 0.5) * 18.5;
  }

  const ribbonAttrs: BufferAttribute[] = [];
  const ribbonMats: LineBasicMaterial[] = [];

  for (let l = 0; l < RIBBON_TRACES; l++) {
    const arr = new Float32Array(RIBBON_PTS * 3);
    const attr = new BufferAttribute(arr, 3);
    const geo = new BufferGeometry();
    geo.setAttribute("position", attr);
    const mat = new LineBasicMaterial({
      color: 0x8a877d,
      transparent: true,
      opacity: 0.42 - l * 0.06,
    });
    ribbonAttrs.push(attr);
    ribbonMats.push(mat);
    ribbonGroup.add(new Line(geo, mat));
  }
  scene.add(ribbonGroup);

  // Tonal background-merged colour + theme + fog sync.
  let channelIdx = 0;
  const accentColor = new Color(DARK_ACCENTS[0]);
  const currentColor = new Color(0x8a877d);
  const targetColor = new Color(0x8a877d);

  const syncThemeAndColor = () => {
    const isDark = document.documentElement.classList.contains("dark");
    const accents = isDark ? DARK_ACCENTS : LIGHT_ACCENTS;
    const base = isDark ? DARK_BASE : LIGHT_BASE;
    accentColor.setHex(accents[channelIdx % accents.length]);
    targetColor.copy(base).lerp(accentColor, isDark ? 0.32 : 0.3);

    fog.color.setHex(isDark ? 0x0d0d0d : 0xf5f5f4);
    fog.density = isDark ? 0.068 : 0.065;

    particleMat.opacity = isDark ? 0.3 : 0.28;
    ribbonMats.forEach((m, l) => {
      m.opacity = (isDark ? 0.42 : 0.36) - l * 0.06;
    });
  };
  syncThemeAndColor();
  currentColor.copy(targetColor);

  new MutationObserver(syncThemeAndColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  // Pointer parallax & TV burst reactivity.
  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;

  if (window.matchMedia("(hover: hover)").matches) {
    window.addEventListener(
      "pointermove",
      (e) => {
        targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
        targetMouseY = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true },
    );
  }

  let burstStart = 0;
  let burstEnd = 0;
  let burstType: BurstIntensity = "micro";

  window.addEventListener(TV_BURST_EVENT, (e) => {
    const detail = (e as CustomEvent<TvBurstDetail>).detail;
    const now = performance.now();
    burstStart = now;
    burstEnd = now + detail.duration;
    burstType = detail.intensity;

    if (typeof detail.channel === "number") {
      channelIdx = (detail.channel - 1 + DARK_ACCENTS.length) % DARK_ACCENTS.length;
      syncThemeAndColor();
    }
  });

  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  const applyResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  applyResize();
  window.addEventListener(
    "resize",
    () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(applyResize, 120);
    },
    { passive: true },
  );

  // 30fps-capped animation loop.
  const FRAME_INTERVAL = 33;
  let lastRender = 0;
  let rafId = 0;
  const startTime = performance.now();

  const animate = (now: number) => {
    rafId = requestAnimationFrame(animate);
    if (document.hidden || now - lastRender < FRAME_INTERVAL) return;
    lastRender = now;

    const t = (now - startTime) * 0.001;

    currentColor.lerp(targetColor, 0.1);
    particleMat.color.copy(currentColor);
    for (let l = 0; l < ribbonMats.length; l++) {
      ribbonMats[l].color.copy(currentColor);
    }

    mouseX += (targetMouseX - mouseX) * 0.07;
    mouseY += (targetMouseY - mouseY) * 0.07;

    let glitch = 0;
    if (now < burstEnd) {
      const p = Math.min(1, (now - burstStart) / Math.max(1, burstEnd - burstStart));
      const env = Math.sin(p * Math.PI);
      glitch =
        burstType === "zap"
          ? 1.0 * (1 - p * 0.55)
          : burstType === "heavy"
            ? 0.85 * env
            : burstType === "medium"
              ? 0.45 * env
              : 0.2 * env;
    }

    for (let l = 0; l < RIBBON_TRACES; l++) {
      const attr = ribbonAttrs[l];
      const arr = attr.array as Float32Array;
      const offset = (l - 2) * 0.26;
      const phase = t * (0.48 + l * 0.04) - l * 0.32;
      const zBase = -l * 0.24;

      for (let i = 0; i < RIBBON_PTS; i++) {
        const x = xTable[i];
        const y =
          Math.sin(x * 0.38 + phase) * 0.75 +
          Math.sin(x * 0.85 - phase * 0.6 + l) * 0.28 +
          Math.cos(x * 0.19 + phase * 0.3) * 0.42 +
          offset;
        const z = Math.cos(x * 0.32 + phase * 0.5) * 0.85 + zBase;
        const spike =
          glitch > 0 && Math.random() < 0.18 + glitch * 0.25
            ? (Math.random() - 0.5) * glitch * 0.55
            : 0;

        const i3 = i * 3;
        arr[i3] = x;
        arr[i3 + 1] = y + spike;
        arr[i3 + 2] = z;
      }
      attr.needsUpdate = true;
    }

    ribbonGroup.rotation.y = -0.14 + mouseX * 0.18;
    ribbonGroup.rotation.x = 0.18 - mouseY * 0.14;

    particles.rotation.y = t * 0.014;
    particles.position.x = mouseX * 0.25;
    particles.position.y = mouseY * 0.18;

    renderer.render(scene, camera);
  };

  const start = () => {
    if (!rafId) rafId = requestAnimationFrame(animate);
  };
  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  start();
  requestAnimationFrame(() => {
    container.classList.remove("opacity-0");
    container.classList.add("opacity-100");
  });
}
