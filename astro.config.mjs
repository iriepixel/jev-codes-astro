import { defineConfig, passthroughImageService } from "astro/config";
import netlify from "@astrojs/netlify";

export default defineConfig({
  site: "https://jev.codes",
  output: "server",
  build: {
    inlineStylesheets: "always",
  },
  adapter: netlify({
    imageCDN: false,
  }),
  image: {
    service: passthroughImageService(),
  },
  vite: {
    ssr: {
      external: ["@resvg/resvg-js"],
    },
  },
});
