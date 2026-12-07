# jev.codes

Personal site for Jev, Full Stack Web Developer in Brighton, UK.

Single page built with Astro, TypeScript, vanilla JS, Three.js, and Tailwind CSS 3. Deployed on Netlify (`@astrojs/netlify`).

## Develop

```bash
npm install
npm run dev     # http://localhost:4321
npm run build   # production build
npm run preview # preview build locally
npm run check   # Astro + TypeScript check
npm run lint    # ESLint
```

## Where things live

- `src/lib/site.ts` – URLs, the "currently" line, and `emailByDomain` (contact email per domain: jev.codes, iriepixel.com, smolnikov.me). Edit here first.
- `src/lib/request.ts` – server helpers that read the incoming request host (origin for metadata, email for the domain).
- `src/pages/index.astro` – the page. Edit the `stack` and `work` arrays to change content.
- `src/layouts/Layout.astro` – fonts (`@fontsource/geist` Latin weights), metadata, Open Graph/Twitter tags, inline theme bootstrap, JSON-LD.
- `src/pages/opengraph-image.png.ts` / `apple-icon.png.ts` / `icon.png.ts` – prerendered build-time share image, iOS icon, and PNG favicon (via `satori` + `@resvg/resvg-js`).
- `src/pages/404.astro` – 404 page.
- `src/components/ThemeToggle.astro` – light/dark switch (dark by default, remembered in `localStorage`; animated circular wipe where View Transitions are supported).
- `src/components/Portrait.astro` – HiDPI `<canvas>` analog glitch portrait (additive RGB convergence split, horizontal-sync wave tearing, RF dropouts, vertical-hold slips); each click switches colour channel (`CH 01`–`CH 06`) with a CRT degauss zap. `BioToggle.astro` – the role line expands a short bio (text in `site.ts`). `PointerGlow.astro` – glow that drifts toward the cursor.
- `src/components/BgScene.astro` + `src/lib/bg-scene.ts` – lazy-loaded, 30fps-capped Three.js sweeping diagonal analog waveform ribbon and faint peripheral phosphor dust with a center quiet-zone mask, synced to channels, pointer parallax, theme, and TV bursts.
- `src/components/TvScreen.astro` + `src/lib/tv-signal.ts` – synchronized live CRT/VHS signal bus, 20fps RF snow `<canvas>` with bottom VHS head-switching jitter, 2px interlaced scanlines, 50Hz PAL hum bar, curved glass sheen, power-on flash, and fading green-phosphor `AV1` (with live Brighton time) / `CH 01`–`CH 06` OSD.
- `src/components/Shortcuts.astro` – keyboard shortcuts: `t` theme, `c` copy email, `1`–`6` switch TV channel, `v` toggle CRT effects, `?` help.
- `netlify.toml` – Netlify build settings and security/cache headers.
- `public/robots.txt` & `public/llms.txt` – crawler and LLM-friendly site summary.
- `src/components/icons/` – inline SVG icons for the tech stack (including Shopify Hydrogen) and UI glyphs.
- `src/styles/globals.css` – colour tokens (`--background`, `--foreground`, `--brand`; light on `:root`, dark under `.dark`), the screen-effect tokens (`--ink` and the `*-alpha` strengths, tuned per theme), the glitch on the heading and portrait, and the fixed overlay layers: film grain, VHS (scanlines, vignette, rolling band, sweep line, tracking tear) and CRT (phosphor grille, tube bezel, power-on sweep). Every animation is gated behind `prefers-reduced-motion`, and the overlays are hidden in print.
- `public/iriepixel.webp` / `src/assets/portrait.png` – portrait for the page and for generated images.
