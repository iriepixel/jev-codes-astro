import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori, { type Font } from "satori";

export type OgNode =
  | string
  | number
  | {
      type: string;
      props: {
        style?: Record<string, string | number>;
        children?: OgNode | OgNode[];
        [key: string]: unknown;
      };
    };

/**
 * Loads a local Geist WOFF font from `@fontsource/geist` for deterministic,
 * offline-safe Satori image generation at build time.
 */
export async function loadGeistFont(weight: 400 | 500 | 700): Promise<Font> {
  const fontPath = join(
    process.cwd(),
    `node_modules/@fontsource/geist/files/geist-latin-${weight}-normal.woff`,
  );
  const data = await readFile(fontPath);
  return { name: "Geist", data, weight, style: "normal" };
}

const PORTRAIT_CANDIDATES = [
  { file: "src/assets/portrait.png", mime: "image/png" },
  { file: "src/assets/portrait.jpg", mime: "image/jpeg" },
  { file: "src/assets/portrait.jpeg", mime: "image/jpeg" },
] as const;

export async function readPortraitDataUrl() {
  for (const { file, mime } of PORTRAIT_CANDIDATES) {
    try {
      const portrait = await readFile(join(process.cwd(), file));
      return `data:${mime};base64,${portrait.toString("base64")}`;
    } catch {
      // Try next format
    }
  }
  throw new Error("Portrait image not found in src/assets/portrait.{png,jpg,jpeg}");
}

export async function renderPng(
  element: OgNode,
  options: { width: number; height: number; fonts?: Font[] },
) {
  const svg = await satori(element as Parameters<typeof satori>[0], {
    width: options.width,
    height: options.height,
    fonts: options.fonts ?? [],
  });

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: options.width },
  })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
