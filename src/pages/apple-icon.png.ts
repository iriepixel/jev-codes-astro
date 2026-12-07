import type { APIRoute } from "astro";
import { readPortraitDataUrl, renderPng } from "@/lib/og";

export const prerender = true;

export const GET: APIRoute = async () => {
  const src = await readPortraitDataUrl();

  return renderPng(
    {
      type: "div",
      props: {
        style: { display: "flex", width: "100%", height: "100%", background: "#f2c128" },
        children: {
          type: "img",
          props: { src, width: 180, height: 180, alt: "" },
        },
      },
    },
    { width: 180, height: 180 },
  );
};
