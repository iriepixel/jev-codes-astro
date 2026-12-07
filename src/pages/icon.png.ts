import type { APIRoute } from "astro";
import { loadGeistFont, renderPng } from "@/lib/og";

export const prerender = true;

/** PNG favicon for browsers that ignore SVG icons (Safari). Black square, yellow J. */
export const GET: APIRoute = async () => {
  const bold = await loadGeistFont(700);

  return renderPng(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0d0d0d",
          borderRadius: 14,
          color: "#f2c128",
          fontFamily: "Geist",
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1,
          paddingBottom: 4,
        },
        children: "J",
      },
    },
    { width: 64, height: 64, fonts: [bold] },
  );
};
