# Anushree Dixit — Portfolio

A static, zero-build portfolio site with a Three.js "scan" hero animation.
No build step required — it's plain HTML/CSS/JS, so Vercel can deploy it as-is.

## Deploy to Vercel

**Option A — drag & drop (fastest)**
1. Go to https://vercel.com/new
2. Drag this whole folder onto the page
3. Deploy — done in under a minute

**Option B — Vercel CLI**
```bash
npm i -g vercel
cd portfolio
vercel
```
Follow the prompts (link/create a project, accept defaults — no build command needed).

**Option C — GitHub**
1. Push this folder to a new GitHub repo
2. In Vercel: New Project → Import the repo
3. Framework preset: "Other" — leave build command empty, output directory `.`
4. Deploy

## Editing content

- All copy lives in `index.html`
- Colors/type/spacing tokens are at the top of `style.css` under `:root`
- The hero 3D scene and scroll animations are in `main.js`

## Notes

- Fonts (Space Grotesk, Inter, IBM Plex Mono) load from Google Fonts
- Three.js loads from an import map pointing at unpkg — no `npm install` needed
- Respects `prefers-reduced-motion` for the hero assembly animation
