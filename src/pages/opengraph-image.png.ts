import type { APIRoute } from "astro";
import { loadGeistFont, readPortraitDataUrl, renderPng } from "@/lib/og";

export const prerender = true;

export const GET: APIRoute = async () => {
  const [src, bold, regular] = await Promise.all([
    readPortraitDataUrl(),
    loadGeistFont(700),
    loadGeistFont(400),
  ]);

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
          gap: 80,
          background: "#0d0d0d",
          color: "#ffffff",
          fontFamily: "Geist",
        },
        children: [
          {
            type: "div",
            props: {
              style: { display: "flex", position: "relative" },
              children: [
                {
                  type: "div",
                  props: {
                    style: {
                      position: "absolute",
                      top: -120,
                      left: -120,
                      width: 560,
                      height: 560,
                      borderRadius: 9999,
                      background:
                        "radial-gradient(circle, rgba(242,193,40,0.22) 0%, rgba(13,13,13,0) 70%)",
                    },
                  },
                },
                {
                  type: "img",
                  props: {
                    src,
                    width: 320,
                    height: 320,
                    alt: "",
                    style: {
                      borderRadius: 9999,
                      border: "3px solid rgba(242,193,40,0.5)",
                    },
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: { display: "flex", flexDirection: "column" },
              children: [
                {
                  type: "div",
                  props: {
                    style: { fontSize: 104, fontWeight: 700, letterSpacing: -3, lineHeight: 1 },
                    children: "Jev",
                  },
                },
                {
                  type: "div",
                  props: {
                    style: { fontSize: 42, marginTop: 20 },
                    children: "Full Stack Web Developer",
                  },
                },
                {
                  type: "div",
                  props: {
                    style: { fontSize: 30, marginTop: 12, color: "rgba(255,255,255,0.6)" },
                    children: "Brighton, UK · jev.codes",
                  },
                },
              ],
            },
          },
        ],
      },
    },
    { width: 1200, height: 630, fonts: [bold, regular] },
  );
};
