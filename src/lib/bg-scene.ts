import { TV_BURST_EVENT, type BurstIntensity, type TvBurstDetail } from "@/lib/tv-signal";

type Rgb = [number, number, number];

const DARK_ACCENTS: Rgb[] = [
  [0xf2, 0xc1, 0x28],
  [0x4a, 0xde, 0x80],
  [0x38, 0xe5, 0xff],
  [0x60, 0xa5, 0xfa],
  [0xe8, 0x79, 0xf9],
  [0xf8, 0x71, 0x71],
];
const LIGHT_ACCENTS: Rgb[] = [
  [0x9a, 0x6d, 0x00],
  [0x15, 0x80, 0x3d],
  [0x0e, 0x74, 0x90],
  [0x1d, 0x4e, 0xd8],
  [0xa2, 0x1c, 0xaf],
  [0xb9, 0x1c, 0x1c],
];
const DARK_BASE: Rgb = [0x9a, 0x96, 0x8b];
const LIGHT_BASE: Rgb = [0x6b, 0x65, 0x60];

type Mat3 = [number, number, number, number, number, number, number, number, number];

/** Computes an XYZ-order Euler rotation matrix (matches Three.js default Euler). */
function eulerXYZ(rx: number, ry: number, rz: number): Mat3 {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const ae = cx * cz;
  const af = cx * sz;
  const be = sx * cz;
  const bf = sx * sz;

  return [
    cy * cz,
    -cy * sz,
    sy,
    af + be * sy,
    ae - bf * sy,
    -sx * cy,
    bf - ae * sy,
    be + af * sy,
    cx * cy,
  ];
}

function pushCircle(
  out: number[],
  cx: number,
  cy: number,
  radius: number,
  segments: number,
  z: number,
) {
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    out.push(
      cx + Math.cos(a0) * radius,
      cy + Math.sin(a0) * radius,
      z,
      cx + Math.cos(a1) * radius,
      cy + Math.sin(a1) * radius,
      z,
    );
  }
}

function pushRect(out: number[], cx: number, cy: number, w: number, h: number, z: number) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  out.push(
    x0, y0, z, x1, y0, z,
    x1, y0, z, x1, y1, z,
    x1, y1, z, x0, y1, z,
    x0, y1, z, x0, y0, z,
  );
}

function pushBoxEdges(out: number[], w: number, h: number, d: number) {
  const x = w / 2;
  const y = h / 2;
  const z = d / 2;
  // Front face
  pushRect(out, 0, 0, w, h, z);
  // Back face
  pushRect(out, 0, 0, w, h, -z);
  // 4 depth struts
  out.push(
    -x, -y, -z, -x, -y, z,
    x, -y, -z, x, -y, z,
    x, y, -z, x, y, z,
    -x, y, -z, -x, y, z,
  );
}

/** Builds a VHS tape reel's static local segment list (rotated each frame in Z). */
function buildReelSegments(tapeRadius: number) {
  const primary: number[] = [];
  const detail: number[] = [];
  const hubR = 0.22;
  const holeR = 0.13;

  pushCircle(primary, 0, 0, tapeRadius, 28, 0.08);
  pushCircle(detail, 0, 0, tapeRadius, 28, -0.08);
  pushCircle(detail, 0, 0, (tapeRadius + hubR) * 0.52, 22, 0.06);
  pushCircle(primary, 0, 0, hubR, 20, 0.11);
  pushCircle(primary, 0, 0, holeR, 16, 0.11);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    detail.push(ca * holeR, sa * holeR, 0.11, ca * hubR, sa * hubR, 0.11);
    detail.push(
      ca * hubR,
      sa * hubR,
      0.08,
      ca * (tapeRadius * 0.92),
      sa * (tapeRadius * 0.92),
      0.08,
    );
    detail.push(
      ca * tapeRadius,
      sa * tapeRadius,
      -0.08,
      ca * tapeRadius,
      sa * tapeRadius,
      0.08,
    );
  }

  return {
    primary: new Float32Array(primary),
    detail: new Float32Array(detail),
  };
}

/**
 * Builds an authentic wireframe VHS cassette (real 188x104x25mm proportions)
 * as flat Float32Array segment buffers: outer shell, top dust flap, recessed
 * viewing window, spine label, grip ribs, rear screws, tape path, and 2 reels.
 */
function buildVhsGeometry() {
  const W = 3.76;
  const H = 2.08;
  const D = 0.52;
  const fz = D / 2 + 0.005;
  const bz = -D / 2 - 0.005;
  const winY = 0.06;

  const primary: number[] = [];
  const detail: number[] = [];
  const ghost: number[] = [];

  pushBoxEdges(primary, W, H, D);
  pushBoxEdges(ghost, W, H, D);

  // Top dust flap
  const flapY = H / 2 - 0.34;
  primary.push(
    -W / 2, flapY, fz, W / 2, flapY, fz,
    -W / 2, flapY, fz, -W / 2, flapY, bz + 0.18,
    W / 2, flapY, fz, W / 2, flapY, bz + 0.18,
    -W / 2 + 0.16, H / 2 + 0.005, 0, W / 2 - 0.16, H / 2 + 0.005, 0,
  );

  // Recessed center viewing window
  const winW = 2.58;
  const winH = 0.94;
  pushRect(primary, 0, winY, winW, winH, fz);
  pushRect(detail, 0, winY, winW - 0.14, winH - 0.12, fz - 0.08);
  pushRect(detail, 0, winY, 0.56, winH - 0.12, fz);

  // Front label + ruled lines
  const lblY = -0.68;
  pushRect(detail, 0, lblY, 2.38, 0.42, fz);
  detail.push(
    -1.02, lblY + 0.07, fz, 1.02, lblY + 0.07, fz,
    -1.02, lblY - 0.07, fz, 0.65, lblY - 0.07, fz,
  );

  // Bottom spine label
  detail.push(
    -1.45, -H / 2 - 0.005, -0.15, 1.45, -H / 2 - 0.005, -0.15,
    -1.45, -H / 2 - 0.005, 0.15, 1.45, -H / 2 - 0.005, 0.15,
    -1.45, -H / 2 - 0.005, -0.15, -1.45, -H / 2 - 0.005, 0.15,
    1.45, -H / 2 - 0.005, -0.15, 1.45, -H / 2 - 0.005, 0.15,
  );

  // Side grip ribs
  for (let i = 0; i < 4; i++) {
    const gy = -0.45 + i * 0.16;
    detail.push(-W / 2 + 0.08, gy, fz, -W / 2 + 0.36, gy, fz);
    detail.push(W / 2 - 0.36, gy, fz, W / 2 - 0.08, gy, fz);
  }

  // Rear drive hubs & corner screws
  pushCircle(detail, -0.82, winY, 0.32, 20, bz);
  pushCircle(detail, 0.82, winY, 0.32, 20, bz);
  const screws: Array<[number, number]> = [
    [-W / 2 + 0.22, -H / 2 + 0.22],
    [W / 2 - 0.22, -H / 2 + 0.22],
    [-W / 2 + 0.22, H / 2 - 0.22],
    [W / 2 - 0.22, H / 2 - 0.22],
  ];
  for (const [sx, sy] of screws) {
    pushCircle(detail, sx, sy, 0.06, 10, bz);
  }

  // Internal magnetic tape path
  detail.push(
    -1.26, winY + 0.2, 0, -1.58, H / 2 - 0.2, 0,
    -1.58, H / 2 - 0.2, 0, 1.58, H / 2 - 0.2, 0,
    1.58, H / 2 - 0.2, 0, 1.18, winY + 0.18, 0,
  );

  return {
    primary: new Float32Array(primary),
    detail: new Float32Array(detail),
    ghost: new Float32Array(ghost),
    leftReel: buildReelSegments(0.42),
    rightReel: buildReelSegments(0.32),
    winY,
  };
}

/**
 * Boots the zero-dependency, 30fps-capped 3D wireframe canvas background:
 * floating spinning VHS cassette with asymmetric reels and chromatic 3D
 * ghosting, sweeping diagonal analog oscillator traces, and peripheral dust.
 */
export function mountBgScene(container: HTMLDivElement) {
  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  container.appendChild(canvas);

  const CAM_Z = 8.8;
  const FOV_TAN = Math.tan((42 * Math.PI) / 360);

  // Peripheral 3D dust particles biased away from the center text column.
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

  // Sweeping diagonal analog oscillator traces behind the VHS cassette.
  const RIBBON_TRACES = 5;
  const RIBBON_PTS = 96;
  const xTable = new Float32Array(RIBBON_PTS);
  for (let i = 0; i < RIBBON_PTS; i++) {
    xTable[i] = (i / (RIBBON_PTS - 1) - 0.5) * 18.5;
  }

  const vhs = buildVhsGeometry();

  let isDark = true;
  let channelIdx = 0;
  const currentColor: Rgb = [...DARK_BASE];
  const targetColor: Rgb = [...DARK_BASE];

  const syncThemeAndColor = () => {
    isDark = document.documentElement.classList.contains("dark");
    const accents = isDark ? DARK_ACCENTS : LIGHT_ACCENTS;
    const base = isDark ? DARK_BASE : LIGHT_BASE;
    const accent = accents[channelIdx % accents.length];
    const mix = isDark ? 0.34 : 0.32;
    targetColor[0] = base[0] + (accent[0] - base[0]) * mix;
    targetColor[1] = base[1] + (accent[1] - base[1]) * mix;
    targetColor[2] = base[2] + (accent[2] - base[2]) * mix;
  };
  syncThemeAndColor();
  currentColor[0] = targetColor[0];
  currentColor[1] = targetColor[1];
  currentColor[2] = targetColor[2];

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

  let width = window.innerWidth;
  let height = window.innerHeight;
  let halfW = width * 0.5;
  let halfH = height * 0.5;
  let focal = halfH / FOV_TAN;
  let baseX = 2.85 * side;
  let baseY = 0.15;
  let baseScale = 1.02;
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;

  const applyResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = width < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    halfW = width * 0.5;
    halfH = height * 0.5;
    focal = halfH / FOV_TAN;

    if (width < 640) {
      baseX = side * (1.1 + randX * 0.35);
      baseY = 1.7 + randY * 0.45;
      baseScale = 0.62;
    } else if (width < 1024) {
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

  /** Projects and batches a Float32Array of 3D line segments into a single path. */
  const strokeSegments = (
    segs: Float32Array,
    m: Mat3,
    tx: number,
    ty: number,
    tz: number,
    scale: number,
    strokeStyle: string,
    lineWidth: number,
    offsetX = 0,
    offsetY = 0,
    offsetZ = 0,
  ) => {
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = m;
    ctx.beginPath();
    for (let i = 0; i < segs.length; i += 6) {
      const ax = segs[i] + offsetX;
      const ay = segs[i + 1] + offsetY;
      const az = segs[i + 2] + offsetZ;
      const bx = segs[i + 3] + offsetX;
      const by = segs[i + 4] + offsetY;
      const bz = segs[i + 5] + offsetZ;

      const za = CAM_Z - ((m6 * ax + m7 * ay + m8 * az) * scale + tz);
      const zb = CAM_Z - ((m6 * bx + m7 * by + m8 * bz) * scale + tz);
      if (za <= 0.1 || zb <= 0.1) continue;

      const xa = (m0 * ax + m1 * ay + m2 * az) * scale + tx;
      const ya = (m3 * ax + m4 * ay + m5 * az) * scale + ty;
      const xb = (m0 * bx + m1 * by + m2 * bz) * scale + tx;
      const yb = (m3 * bx + m4 * by + m5 * bz) * scale + ty;

      const fa = focal / za;
      const fb = focal / zb;
      ctx.moveTo(halfW + xa * fa, halfH - ya * fa);
      ctx.lineTo(halfW + xb * fb, halfH - yb * fb);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  };

  /** Projects a spinning reel (local Z rotation before cassette orientation). */
  const strokeReel = (
    segs: Float32Array,
    angle: number,
    cx: number,
    cy: number,
    m: Mat3,
    tx: number,
    ty: number,
    tz: number,
    scale: number,
    strokeStyle: string,
    lineWidth: number,
  ) => {
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const [m0, m1, m2, m3, m4, m5, m6, m7, m8] = m;
    ctx.beginPath();
    for (let i = 0; i < segs.length; i += 6) {
      const lx0 = segs[i];
      const ly0 = segs[i + 1];
      const lz0 = segs[i + 2];
      const lx1 = segs[i + 3];
      const ly1 = segs[i + 4];
      const lz1 = segs[i + 5];

      const ax = lx0 * ca - ly0 * sa + cx;
      const ay = lx0 * sa + ly0 * ca + cy;
      const bx = lx1 * ca - ly1 * sa + cx;
      const by = lx1 * sa + ly1 * ca + cy;

      const za = CAM_Z - ((m6 * ax + m7 * ay + m8 * lz0) * scale + tz);
      const zb = CAM_Z - ((m6 * bx + m7 * by + m8 * lz1) * scale + tz);
      if (za <= 0.1 || zb <= 0.1) continue;

      const xa = (m0 * ax + m1 * ay + m2 * lz0) * scale + tx;
      const ya = (m3 * ax + m4 * ay + m5 * lz0) * scale + ty;
      const xb = (m0 * bx + m1 * by + m2 * lz1) * scale + tx;
      const yb = (m3 * bx + m4 * by + m5 * lz1) * scale + ty;

      const fa = focal / za;
      const fb = focal / zb;
      ctx.moveTo(halfW + xa * fa, halfH - ya * fa);
      ctx.lineTo(halfW + xb * fb, halfH - yb * fb);
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  };

  const FRAME_INTERVAL = 33; // 30fps cap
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

    currentColor[0] += (targetColor[0] - currentColor[0]) * 0.1;
    currentColor[1] += (targetColor[1] - currentColor[1]) * 0.1;
    currentColor[2] += (targetColor[2] - currentColor[2]) * 0.1;
    const cr = Math.round(currentColor[0]);
    const cg = Math.round(currentColor[1]);
    const cb = Math.round(currentColor[2]);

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

    ctx.clearRect(0, 0, width, height);

    const fogDensity = isDark ? 0.055 : 0.052;

    // 1. Faint peripheral 3D dust particles.
    const pCos = Math.cos(t * 0.014);
    const pSin = Math.sin(t * 0.014);
    const pBaseAlpha = isDark ? 0.24 : 0.22;
    const pOffX = mouseX * 0.22;
    const pOffY = mouseY * 0.16;
    ctx.fillStyle = `rgba(${cr},${cg},${cb},${(pBaseAlpha * 0.72).toFixed(3)})`;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const px0 = particlePos[i3];
      const py0 = particlePos[i3 + 1];
      const pz0 = particlePos[i3 + 2];
      const wx = px0 * pCos + pz0 * pSin + pOffX;
      const wy = py0 + pOffY;
      const wz = -px0 * pSin + pz0 * pCos;
      const dz = CAM_Z - wz;
      if (dz <= 0.1) continue;
      const f = focal / dz;
      const size = Math.max(1, 0.04 * f);
      ctx.fillRect(halfW + wx * f - size * 0.5, halfH - wy * f - size * 0.5, size, size);
    }

    // 2. Sweeping diagonal analog oscillator traces behind the VHS cassette.
    const rm = eulerXYZ(0.18 - mouseY * 0.14, -0.14 + mouseX * 0.18, 0.32);
    const [rm0, rm1, rm2, rm3, rm4, rm5, rm6, rm7, rm8] = rm;
    const ribbonFog = Math.exp(-Math.pow(fogDensity * (CAM_Z + 1.4), 2));
    const ribbonTopAlpha = isDark ? 0.3 : 0.26;
    ctx.lineWidth = 1;

    for (let l = 0; l < RIBBON_TRACES; l++) {
      const offset = (l - 2) * 0.26;
      const phase = t * (0.48 + l * 0.04) - l * 0.32;
      const zBase = -l * 0.24;
      const alpha = Math.max(0.03, (ribbonTopAlpha - l * 0.045) * ribbonFog);

      ctx.beginPath();
      let started = false;
      for (let i = 0; i < RIBBON_PTS; i++) {
        const x = xTable[i];
        const y =
          Math.sin(x * 0.38 + phase) * 0.75 +
          Math.sin(x * 0.85 - phase * 0.6 + l) * 0.28 +
          Math.cos(x * 0.19 + phase * 0.3) * 0.42 +
          offset +
          (glitch > 0 && Math.random() < 0.18 + glitch * 0.25
            ? (Math.random() - 0.5) * glitch * 0.55
            : 0);
        const z = Math.cos(x * 0.32 + phase * 0.5) * 0.85 + zBase;

        const dz = CAM_Z - (rm6 * x + rm7 * y + rm8 * z - 1.4);
        if (dz <= 0.1) {
          started = false;
          continue;
        }
        const f = focal / dz;
        const sx = halfW + (rm0 * x + rm1 * y + rm2 * z + 0.3) * f;
        const sy = halfH - (rm3 * x + rm4 * y + rm5 * z - 0.15) * f;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
      ctx.stroke();
    }

    // 3. Floating wireframe VHS cassette + spinning asymmetric reels.
    const floatX = Math.sin(t * 0.31) * 0.34;
    const floatY = Math.cos(t * 0.42) * 0.28;
    const glitchShiftX = glitch > 0.2 ? (Math.random() - 0.5) * glitch * 0.24 : 0;
    const glitchShiftY = glitch > 0.4 ? (Math.random() - 0.5) * glitch * 0.12 : 0;

    const tx = baseX + floatX + mouseX * 0.35 + glitchShiftX;
    const ty = baseY + floatY + mouseY * 0.25 + glitchShiftY;
    const tz = -0.6;
    const scale = baseScale * (1 + zapPulse);

    const rotX = 0.22 + Math.sin(t * 0.21) * 0.2 - mouseY * 0.18;
    const rotY = t * 0.26 * side - 0.48 * side + spinPhase + mouseX * 0.28 + glitch * 0.12 * burstDir;
    const rotZ = -0.14 * side + randRoll + Math.cos(t * 0.17) * 0.09;
    const vm = eulerXYZ(rotX, rotY, rotZ);

    const reelSpeed = glitch > 0.3 ? (Math.random() < 0.5 ? -3.5 : 5.2) * glitch : 0.72;
    reelAngle += dt * reelSpeed;

    const vhsFog = Math.exp(-Math.pow(fogDensity * (CAM_Z - tz), 2));
    const primaryStroke = `rgba(${cr},${cg},${cb},${((isDark ? 0.34 : 0.3) * vhsFog).toFixed(3)})`;
    const detailStroke = `rgba(${cr},${cg},${cb},${((isDark ? 0.18 : 0.17) * vhsFog).toFixed(3)})`;

    strokeSegments(vhs.detail, vm, tx, ty, tz, scale, detailStroke, 0.9);
    strokeReel(vhs.leftReel.detail, -reelAngle, -0.82, vhs.winY, vm, tx, ty, tz, scale, detailStroke, 0.9);
    strokeReel(
      vhs.rightReel.detail,
      -reelAngle * 1.28,
      0.82,
      vhs.winY,
      vm,
      tx,
      ty,
      tz,
      scale,
      detailStroke,
      0.9,
    );

    strokeSegments(vhs.primary, vm, tx, ty, tz, scale, primaryStroke, 1.05);
    strokeReel(
      vhs.leftReel.primary,
      -reelAngle,
      -0.82,
      vhs.winY,
      vm,
      tx,
      ty,
      tz,
      scale,
      primaryStroke,
      1.05,
    );
    strokeReel(
      vhs.rightReel.primary,
      -reelAngle * 1.28,
      0.82,
      vhs.winY,
      vm,
      tx,
      ty,
      tz,
      scale,
      primaryStroke,
      1.05,
    );

    // 4. Chromatic red/cyan 3D ghosting boxes during TV bursts.
    if (glitch > 0.28) {
      const gx = (0.08 + Math.random() * 0.18) * glitch * burstDir;
      const gy = (Math.random() - 0.5) * 0.08 * glitch;
      const redAlpha = (0.16 + glitch * 0.24) * vhsFog;
      const cyanAlpha = (0.14 + glitch * 0.22) * vhsFog;
      const redColor = isDark ? `rgba(255,72,72,${redAlpha.toFixed(3)})` : `rgba(220,38,38,${redAlpha.toFixed(3)})`;
      const cyanColor = isDark ? `rgba(56,229,255,${cyanAlpha.toFixed(3)})` : `rgba(8,145,178,${cyanAlpha.toFixed(3)})`;
      strokeSegments(vhs.ghost, vm, tx, ty, tz, scale, redColor, 1, -gx, gy, 0.03);
      strokeSegments(vhs.ghost, vm, tx, ty, tz, scale, cyanColor, 1, gx, -gy, -0.03);
    }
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
