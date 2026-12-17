# Codes of conduct across UK public bodies

A static, front-end-only design comparison of four directions for the same data dashboard.
There is no backend, sign-in, database or external API: the pages are plain static files.

- `/` chooser
- `/a` Direction A: Look up a body (search first)
- `/b` Direction B: The codes (code-level table first)
- `/c` Direction C: The short report (finding first)
- `/d` Direction D: Report with tabs (the report, the codes table and the body search)

## Where things live

- `src/data/types.ts` the data contract (`Register`, `Code`, `Body`).
- `src/data/load.ts` the only way the app reads data. It fetches `data/register.json` and, if that file
  is missing or does not match the contract, falls back to the generated sample.
- `src/data/sample.ts` deterministic sample register (about 4,000 fictional bodies).
- `src/data/derive.ts` every figure shown in the app, computed from `bodies` and `codes`.
- `src/content.ts` every user-facing string. Sentences with figures are templates.
- `src/config.ts` the two review switches, `showLinks` and `showRegister`.
- `src/components/charts/` the five shared charts. Each has a title, a computed takeaway and a
  "Show as table" alternative.

## Swapping in the real data

1. Save the real file as `public/data/register.json`. It must match `src/data/types.ts` exactly:
   `{ "meta": { "asOf", "total", "sample", "note" }, "codes": [...], "bodies": [...] }`.
2. Set `meta.sample` to `false` in that file. This removes the "Sample data for design review" banner.
   Set `meta.asOf` to the date of the data.
3. Build for the sub-path it will be served from:

   ```sh
   BASE=/eic/ vite build
   ```

   `BASE` defaults to `/`. The static site is written to `dist/client/` (one `index.html` per page,
   plus `assets/` and `data/`). Upload the contents of that folder to the `/eic/` path. The
   `dist/server/` folder is not needed for static hosting.

4. Decide the two review switches in `src/config.ts` (`defaultConfig`) before building:
   - `showLinks: false` removes every link to a code document and shows the code name only.
   - `showRegister: false` hides everything about individual bodies (search, body lists, body
     panels, the "Find a body" tabs) and leaves the charts and the tables by code and sector.

   Either can be overridden for one visit from the URL, which is how reviewers compare them:
   `?links=0` or `?links=1`, and `?register=0` or `?register=1`, for example `/eic/d/?register=0`.
   The "Review settings" box on the start page sets the same parameters, and they are carried
   along on every link within the site.

   `showRegister: false` only hides bodies on screen. The browser still downloads
   `register.json`, so if body names must stay internal, blank each body's `name` in the
   published file (the counts need the rows, not the names). Own codes are labelled with their
   body's name, so check the own-code names in that file too.

No other code changes are needed. All counts, shares and headline sentences are computed from the file:
bodies per code are counted from `bodies[].codeId`, and totals from the length of `bodies`, not
from `meta.total` or `codes[].bodies`. The data file is fetched by the browser, so it can also be
replaced on the server after the build without rebuilding.

# Built with Lovable

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
