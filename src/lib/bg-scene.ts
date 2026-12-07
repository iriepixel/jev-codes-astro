import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  EdgesGeometry,
  FogExp2,
  Group,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  WebGLRenderer,
} from "three";
import { TV_BURST_EVENT, type BurstIntensity, type TvBurstDetail } from "@/lib/tv-signal";

const DARK_ACCENTS = [0xf2c128, 0x4ade80, 0x38e5ff, 0x60a5fa, 0xe879f9, 0xf87171];
const LIGHT_ACCENTS = [0x9a6d00, 0x15803d, 0x0e7490, 0x1d4ed8, 0xa21caf, 0xb91c1c];
const DARK_BASE = new Color(0x9a968b);
const LIGHT_BASE = new Color(0x6b6560);

/** Creates a 2D circle LineLoop in the XY plane at depth `z`. */
function makeCircle(radius: number, segments: number, z: number, mat: LineBasicMaterial) {
  const pts = new Float32Array(segments * 3);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts[i * 3] = Math.cos(a) * radius;
    pts[i * 3 + 1] = Math.sin(a) * radius;
    pts[i * 3 + 2] = z;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pts, 3));
  return new LineLoop(geo, mat);
}

/** Creates a closed rectangle LineLoop centered at (cx, cy, z). */
function makeRect(cx: number, cy: number, w: number, h: number, z: number, mat: LineBasicMaterial) {
  const hw = w / 2;
  const hh = h / 2;
  const pts = new Float32Array([
    cx - hw, cy - hh, z,
    cx + hw, cy - hh, z,
    cx + hw, cy + hh, z,
    cx - hw, cy + hh, z,
  ]);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pts, 3));
  return new LineLoop(geo, mat);
}

/** Creates an arbitrary set of line segments from flat [x1,y1,z1, x2,y2,z2, ...] coords. */
function makeSegments(coords: number[], mat: LineBasicMaterial) {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(coords), 3));
  return new LineSegments(geo, mat);
}

/** Builds a spinning VHS tape reel with asymmetric tape pack + 6 sprocket teeth. */
function buildReel(
  tapeRadius: number,
  primaryMat: LineBasicMaterial,
  detailMat: LineBasicMaterial,
) {
  const reel = new Group();
  const hubR = 0.22;
  const holeR = 0.13;

  reel.add(makeCircle(tapeRadius, 32, 0.08, primaryMat));
  reel.add(makeCircle(tapeRadius, 32, -0.08, detailMat));
  reel.add(makeCircle((tapeRadius + hubR) * 0.52, 24, 0.06, detailMat));

  reel.add(makeCircle(hubR, 24, 0.11, primaryMat));
  reel.add(makeCircle(holeR, 18, 0.11, primaryMat));

  const spokes: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    spokes.push(ca * holeR, sa * holeR, 0.11, ca * hubR, sa * hubR, 0.11);
    spokes.push(ca * hubR, sa * hubR, 0.08, ca * (tapeRadius * 0.92), sa * (tapeRadius * 0.92), 0.08);
    spokes.push(ca * tapeRadius, sa * tapeRadius, -0.08, ca * tapeRadius, sa * tapeRadius, 0.08);
  }
  reel.add(makeSegments(spokes, detailMat));
  return reel;
}

/**
 * Builds an authentic wireframe VHS cassette (real 188x104x25mm proportions):
 * outer shell, top dust flap, spine label, recessed center viewing window,
 * two spinning asymmetric tape reels, magnetic tape path, and grip ribs.
 */
function buildVhsCassette(primaryMat: LineBasicMaterial, detailMat: LineBasicMaterial) {
  const root = new Group();
  const W = 3.76;
  const H = 2.08;
  const D = 0.52;
  const fz = D / 2 + 0.005;
  const bz = -D / 2 - 0.005;

  const bodyGeo = new BoxGeometry(W, H, D);
  const bodyEdges = new EdgesGeometry(bodyGeo);
  bodyGeo.dispose();
  root.add(new LineSegments(bodyEdges, primaryMat));

  const flapY = H / 2 - 0.34;
  root.add(
    makeSegments(
      [
        -W / 2, flapY, fz, W / 2, flapY, fz,
        -W / 2, flapY, fz, -W / 2, flapY, bz + 0.18,
        W / 2, flapY, fz, W / 2, flapY, bz + 0.18,
        -W / 2 + 0.16, H / 2 + 0.005, 0, W / 2 - 0.16, H / 2 + 0.005, 0,
      ],
      primaryMat,
    ),
  );

  const winY = 0.06;
  const winW = 2.58;
  const winH = 0.94;
  root.add(makeRect(0, winY, winW, winH, fz, primaryMat));
  root.add(makeRect(0, winY, winW - 0.14, winH - 0.12, fz - 0.08, detailMat));
  root.add(makeRect(0, winY, 0.56, winH - 0.12, fz, detailMat));

  const lblY = -0.68;
  root.add(makeRect(0, lblY, 2.38, 0.42, fz, detailMat));
  root.add(
    makeSegments(
      [
        -1.02, lblY + 0.07, fz, 1.02, lblY + 0.07, fz,
        -1.02, lblY - 0.07, fz, 0.65, lblY - 0.07, fz,
      ],
      detailMat,
    ),
  );

  root.add(
    makeSegments(
      [
        -1.45, -H / 2 - 0.005, -0.15, 1.45, -H / 2 - 0.005, -0.15,
        -1.45, -H / 2 - 0.005, 0.15, 1.45, -H / 2 - 0.005, 0.15,
        -1.45, -H / 2 - 0.005, -0.15, -1.45, -H / 2 - 0.005, 0.15,
        1.45, -H / 2 - 0.005, -0.15, 1.45, -H / 2 - 0.005, 0.15,
      ],
      detailMat,
    ),
  );

  const grips: number[] = [];
  for (let i = 0; i < 4; i++) {
    const gy = -0.45 + i * 0.16;
    grips.push(-W / 2 + 0.08, gy, fz, -W / 2 + 0.36, gy, fz);
    grips.push(W / 2 - 0.36, gy, fz, W / 2 - 0.08, gy, fz);
  }
  root.add(makeSegments(grips, detailMat));

  root.add(makeCircle(0.32, 24, bz, detailMat).translateX(-0.82).translateY(winY));
  root.add(makeCircle(0.32, 24, bz, detailMat).translateX(0.82).translateY(winY));
  const screws: Array<[number, number]> = [
    [-W / 2 + 0.22, -H / 2 + 0.22],
    [W / 2 - 0.22, -H / 2 + 0.22],
    [-W / 2 + 0.22, H / 2 - 0.22],
    [W / 2 - 0.22, H / 2 - 0.22],
  ];
  for (const [sx, sy] of screws) {
    root.add(makeCircle(0.06, 12, bz, detailMat).translateX(sx).translateY(sy));
  }

  const tapePath = new BufferGeometry();
  tapePath.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([
        -1.26, winY + 0.2, 0,
        -1.58, H / 2 - 0.2, 0,
        1.58, H / 2 - 0.2, 0,
        1.18, winY + 0.18, 0,
      ]),
      3,
    ),
  );
  root.add(new Line(tapePath, detailMat));

  const leftReel = buildReel(0.42, primaryMat, detailMat);
  leftReel.position.set(-0.82, winY, 0);
  root.add(leftReel);

  const rightReel = buildReel(0.32, primaryMat, detailMat);
  rightReel.position.set(0.82, winY, 0);
  root.add(rightReel);

  return { root, leftReel, rightReel };
}

/**
 * Boots the lightweight, 30fps-capped Three.js floating wireframe VHS cassette
 * over sweeping diagonal analog oscillator traces, peripheral dust, and
 * chromatic 3D glitch bursts.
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
  const fog = new FogExp2(0x0d0d0d, 0.055);
  scene.fog = fog;

  const camera = new PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 45);
  camera.position.set(0, 0, 8.8);

  const PARTICLE_COUNT = 38;
  const particlePos = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    let x = (Math.random() - 0.5) * 15;
    if (Math.abs(x) < 2.1) x += x < 0 ? -2.3 : 2.3;
    particlePos[i3] = x;
    particlePos[i3 + 1] = (Math.random() - 0.5) * 9.5;
    particlePos[i3 + 2] = (Math.random() - 0.5) * 5 - 1.5;
  }
  const particleGeo = new BufferGeometry();
  particleGeo.setAttribute("position", new BufferAttribute(particlePos, 3));
  const particleMat = new PointsMaterial({
    color: 0x9a968b,
    size: 0.04,
    transparent: true,
    opacity: 0.24,
    sizeAttenuation: true,
  });
  const particles = new Points(particleGeo, particleMat);
  scene.add(particles);

  // Sweeping diagonal analog oscillator traces behind the VHS cassette.
  const ribbonGroup = new Group();
  ribbonGroup.position.set(0.3, -0.15, -1.4);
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
      color: 0x9a968b,
      transparent: true,
      opacity: 0.3 - l * 0.045,
    });
    ribbonAttrs.push(attr);
    ribbonMats.push(mat);
    ribbonGroup.add(new Line(geo, mat));
  }
  scene.add(ribbonGroup);

  const primaryMat = new LineBasicMaterial({
    color: 0x9a968b,
    transparent: true,
    opacity: 0.34,
  });
  const detailMat = new LineBasicMaterial({
    color: 0x9a968b,
    transparent: true,
    opacity: 0.18,
  });
  const ghostRedMat = new LineBasicMaterial({
    color: 0xff4848,
    transparent: true,
    opacity: 0.28,
  });
  const ghostCyanMat = new LineBasicMaterial({
    color: 0x38e5ff,
    transparent: true,
    opacity: 0.24,
  });

  const rig = new Group();
  const vhs = buildVhsCassette(primaryMat, detailMat);
  rig.add(vhs.root);

  const ghostGeo = new BoxGeometry(3.76, 2.08, 0.52);
  const ghostEdges = new EdgesGeometry(ghostGeo);
  ghostGeo.dispose();
  const ghostRed = new LineSegments(ghostEdges, ghostRedMat);
  const ghostCyan = new LineSegments(ghostEdges, ghostCyanMat);
  ghostRed.visible = false;
  ghostCyan.visible = false;
  vhs.root.add(ghostRed);
  vhs.root.add(ghostCyan);

  scene.add(rig);

  let channelIdx = 0;
  const accentColor = new Color(DARK_ACCENTS[0]);
  const currentColor = new Color(0x9a968b);
  const targetColor = new Color(0x9a968b);

  const syncThemeAndColor = () => {
    const isDark = document.documentElement.classList.contains("dark");
    const accents = isDark ? DARK_ACCENTS : LIGHT_ACCENTS;
    const base = isDark ? DARK_BASE : LIGHT_BASE;
    accentColor.setHex(accents[channelIdx % accents.length]);
    targetColor.copy(base).lerp(accentColor, isDark ? 0.34 : 0.32);

    fog.color.setHex(isDark ? 0x0d0d0d : 0xf5f5f4);
    fog.density = isDark ? 0.055 : 0.052;

    primaryMat.opacity = isDark ? 0.34 : 0.3;
    detailMat.opacity = isDark ? 0.18 : 0.17;
    particleMat.opacity = isDark ? 0.24 : 0.22;
    ribbonMats.forEach((m, l) => {
      m.opacity = (isDark ? 0.3 : 0.26) - l * 0.045;
    });
    ghostRedMat.color.setHex(isDark ? 0xff4848 : 0xdc2626);
    ghostCyanMat.color.setHex(isDark ? 0x38e5ff : 0x0891b2);
  };
  syncThemeAndColor();
  currentColor.copy(targetColor);

  new MutationObserver(syncThemeAndColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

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
  let burstDir: -1 | 1 = 1;

  window.addEventListener(TV_BURST_EVENT, (e) => {
    const detail = (e as CustomEvent<TvBurstDetail>).detail;
    const now = performance.now();
    burstStart = now;
    burstEnd = now + detail.duration;
    burstType = detail.intensity;
    burstDir = detail.direction;

    if (typeof detail.channel === "number") {
      channelIdx = (detail.channel - 1 + DARK_ACCENTS.length) % DARK_ACCENTS.length;
      syncThemeAndColor();
    }
  });

  const side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
  const randX = Math.random() * 2 - 1;
  const randY = Math.random() * 2 - 1;
  const randRoll = (Math.random() - 0.5) * 0.12;
  const spinPhase = (Math.random() - 0.5) * 0.45;

  let baseX = 2.85 * side;
  let baseY = 0.15;
  let baseScale = 1.02;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;

  const applyResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (w < 640) {
      baseX = side * (1.1 + randX * 0.35);
      baseY = 1.7 + randY * 0.45;
      baseScale = 0.62;
    } else if (w < 1024) {
      baseX = side * (2.15 + randX * 0.4);
      baseY = 0.3 + randY * 0.85;
      baseScale = 0.84;
    } else {
      baseX = side * (2.85 + randX * 0.55);
      baseY = 0.15 + randY * 1.15;
      baseScale = 1.02;
    }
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

  const FRAME_INTERVAL = 33;
  let lastRender = 0;
  let rafId = 0;
  const startTime = performance.now();
  let reelAngle = 0;

  const animate = (now: number) => {
    rafId = requestAnimationFrame(animate);
    if (document.hidden || now - lastRender < FRAME_INTERVAL) return;
    const dt = lastRender ? Math.min(0.08, (now - lastRender) * 0.001) : 0.033;
    lastRender = now;

    const t = (now - startTime) * 0.001;

    currentColor.lerp(targetColor, 0.1);
    primaryMat.color.copy(currentColor);
    detailMat.color.copy(currentColor);
    particleMat.color.copy(currentColor);
    for (let l = 0; l < ribbonMats.length; l++) {
      ribbonMats[l].color.copy(currentColor);
    }

    mouseX += (targetMouseX - mouseX) * 0.06;
    mouseY += (targetMouseY - mouseY) * 0.06;

    let glitch = 0;
    let zapPulse = 0;
    if (now < burstEnd) {
      const p = Math.min(1, (now - burstStart) / Math.max(1, burstEnd - burstStart));
      const env = Math.sin(p * Math.PI);
      glitch =
        burstType === "zap"
          ? 1.1 * (1 - p * 0.5)
          : burstType === "heavy"
            ? 0.95 * env
            : burstType === "medium"
              ? 0.55 * env
              : 0.25 * env;
      if (burstType === "zap") {
        zapPulse = Math.sin(p * Math.PI * 5) * 0.07 * (1 - p);
      }
    }

    const floatX = Math.sin(t * 0.31) * 0.34;
    const floatY = Math.cos(t * 0.42) * 0.28;
    const glitchShiftX = glitch > 0.2 ? (Math.random() - 0.5) * glitch * 0.24 : 0;
    const glitchShiftY = glitch > 0.4 ? (Math.random() - 0.5) * glitch * 0.12 : 0;

    rig.position.set(
      baseX + floatX + mouseX * 0.35 + glitchShiftX,
      baseY + floatY + mouseY * 0.25 + glitchShiftY,
      -0.6,
    );
    rig.scale.setScalar(baseScale * (1 + zapPulse));

    vhs.root.rotation.y =
      t * 0.26 * side - 0.48 * side + spinPhase + mouseX * 0.28 + glitch * 0.12 * burstDir;
    vhs.root.rotation.x = 0.22 + Math.sin(t * 0.21) * 0.2 - mouseY * 0.18;
    vhs.root.rotation.z = -0.14 * side + randRoll + Math.cos(t * 0.17) * 0.09;

    const reelSpeed = glitch > 0.3 ? (Math.random() < 0.5 ? -3.5 : 5.2) * glitch : 0.72;
    reelAngle += dt * reelSpeed;
    vhs.leftReel.rotation.z = -reelAngle;
    vhs.rightReel.rotation.z = -reelAngle * 1.28;

    const showGhost = glitch > 0.28;
    ghostRed.visible = showGhost;
    ghostCyan.visible = showGhost;
    if (showGhost) {
      const gx = (0.08 + Math.random() * 0.18) * glitch * burstDir;
      const gy = (Math.random() - 0.5) * 0.08 * glitch;
      ghostRed.position.set(-gx, gy, 0.03);
      ghostCyan.position.set(gx, -gy, -0.03);
      ghostRedMat.opacity = 0.16 + glitch * 0.24;
      ghostCyanMat.opacity = 0.14 + glitch * 0.22;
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
    particles.position.x = mouseX * 0.22;
    particles.position.y = mouseY * 0.16;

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
