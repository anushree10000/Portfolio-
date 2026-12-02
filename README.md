# Anushree Dixit, portfolio

Live at https://anushreedixit.vercel.app

A single static page: no framework, no build step. Vercel serves it as-is.

- `index.html`: the whole site (inline CSS and JS; Three.js loads from unpkg for the hero point field)
- `resume.pdf`: one-page résumé linked from the hero and top bar

## Sections

1. Hero: interactive 3D point field, name, one-line summary, résumé link
2. Experience: animated timeline and role cards
3. Selected work: live charts built from each project's own benchmark and eval results
4. How I got here: a scroll story from 2024 to now
5. Contact

## Deploy

Push to `main`. If the Vercel project is linked to this repo, it redeploys automatically.
Otherwise drag the folder onto https://vercel.com/new or run `vercel --prod` here.
