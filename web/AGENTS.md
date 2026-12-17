<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Static only: no backend, auth, database, server functions or external APIs. Why: the site is hosted as plain files under a sub-path.
- Every page is prerendered; add each new route to `pages` in `vite.config.ts`. `BASE` env var sets Vite `base` and the router basepath. Why: `vite build` must emit static HTML that works at e.g. `/eic/`.
- Prefix any runtime-fetched or public file URL with `import.meta.env.BASE_URL`. Why: sub-path hosting.
- Components read data only through `src/data/load.ts` (via `useRegister`), in the browser, never in a loader. Why: `public/data/register.json` is swapped in after the build and must not be baked into the HTML.
- Never change the shapes in `src/data/types.ts` without the user asking. Why: it is the contract for the real data file.
- Every figure comes from `src/data/derive.ts`, computed from `bodies` and `codes`; never type a number into copy. Why: figures must update when the real file arrives.
- Every user-facing string lives in `src/content.ts`; sentences with figures are template functions there. Why: wording is edited in one place.
- No shadcn/ui components; use plain semantic HTML with the `field`, `btn`, `link-button`, `num` utilities and base table styles in `src/styles.css`. Why: the strict public-sector visual style.
- Search text, filters, tabs and sort live in URL search params (`src/lib/search-params.ts`), updated with `replace` and `resetScroll: false`. Why: reviewers share links to a view.
- Keep `trailingSlash: "always"` in `src/router.tsx` and list page paths in `vite.config.ts` as `${base}route`. Why: prerender requests `/route/`; a redirect to `/route` makes the build skip the page.
- Read the review switches only through `useConfig()` (`src/lib/use-config.ts`); they live in the root search params `links` and `register`, retained on every link by the root route's search middleware, with defaults in `src/config.ts`. Why: reviewers compare each direction both ways and the choice must survive navigation.
- Every place that shows a code document link or anything about an individual body checks `showLinks` / `showRegister`. Why: either may be switched off for the public release.
- Show a code's name through `codeLabel` / `CodeName`, never `code.name` directly. Why: an own code is displayed as its body, with the code name as secondary text.
- Charts live in `src/components/charts/`, wrapped in `ChartFrame` (question title, computed takeaway, "Show as table"); position maths goes in `src/lib/chart-layout.ts`, colours in `charts/colours.ts` on tokens from `src/styles.css`. Why: one shared set of charts across directions.
- Render anything that depends on the switches or the URL hash inside `WithRegister` or behind `useConfig`. Why: pages are prebuilt without a query string, so a first render that differs breaks hydration.
