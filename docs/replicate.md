# Building and publishing the dashboard

This is the whole procedure, from a fresh clone to a published site. Nothing
in it needs an AI service or a paid API.

## 1. Set up (once per computer)

You need Python 3.11 or newer, Node.js 22 (`.nvmrc`) and Bun 1.3
(`web/package.json`, `packageManager`). Then:

```
git clone https://github.com/bkrisetya/eic-dashboard.git && cd eic-dashboard
scripts/setup.sh
```

`setup.sh` creates `.venv` with the pinned Python packages
(`requirements.txt`) and installs the web app's packages exactly as locked in
`web/bun.lock`.

## 2. Add the master spreadsheet

Save the team's spreadsheet as `data/master/master-YYYYMMDD.xlsx` and copy it
to `data/master/LATEST.xlsx`. `data/` is ignored by git, so the register never
ends up in a commit. Do not edit the spreadsheet: the conversion reads it as
it is. It needs these columns in the first row: `name`, `category`, `code`,
`code URL and text`, `NP ALL`, `NP SOME`, `NP NONE`; `id`, `classification`,
`url` and `notes` are used when present. When the master gains an `id`
column, it replaces the provisional IDs (made from name and category).
`examples/sample-master.xlsx` shows the layout with made-up rows.

## 3. Build a release

```
.venv/bin/python scripts/release.py data/master/LATEST.xlsx \
    --design simple --links on --bodies on --check-links
```

| Option | Values | Meaning |
| --- | --- | --- |
| `--design` | `simple`, `a`, `b`, `c`, `d` | `simple`: the existing dashboard, simplified. `a` look up a body, `b` the codes table, `c` the short report, `d` report with tabs |
| `--links` | `on`, `off` | Off removes every link to a code document from the published files |
| `--bodies` | `on`, `off` | Off publishes a summary only: no body names, IDs or own-code titles in any published file; counts and charts unchanged |
| `--check-links` | | Test every code link over the network (about a minute) |
| `--label` | text | The "correct as of" wording; default today's date |
| `--base` | path | Where the site is served; default `/eic/` |
| `--index` | | Let search engines index the site (default: not indexed) |

The release stops, with the reason, if any check fails: the figures in the
built site must equal the conversion's, no withheld name or link may appear in
any published file, no page may load anything from another server, and the
redesigns refuse to fall back to sample data.

Output, in `releases/<date>-<design>/` (not committed):

- `site/`: exactly what gets published.
- `checks/issues.xlsx`, `issues-summary.md`, `link-check.csv`: the problems
  in the master, one row each, with what to do. Send `issues.xlsx` to the
  data team.
- `data/conversion-report.md`: every choice the conversion made.
- `data/register.csv`: the full register in one table (internal).
- `docs/summary.md`, `methods.md`, `limitations.md`: the text, with this
  release's figures filled in.
- `release.json`: inputs (with checksum), options, commit, tool versions,
  figures and check results.

## 4. Look at it, then publish

```
node dev-server.mjs --root releases/<date>-<design>/site --port 7111
```

opens the release on this computer only. To publish, copy `site/` to any
static host (GitHub Pages, Cloudflare, Netlify, a university web server),
having built it with `--base` set to the path it will be served under (`/`
for a whole domain). Check it on a computer and a phone before announcing it.

## Tests

```
.venv/bin/python -m unittest discover -s tests/pipeline
(cd web && bun run test && bunx tsc -p tsconfig.json --noEmit)
```

The `validate` workflow runs these on every push, and builds two releases
from `examples/sample-master.xlsx` from a clean checkout.

## Where things come from

- Chart library: ECharts 5.5.1, `static/eic/vendor/echarts.min.js`.
- Font: Source Sans 3 (SIL Open Font Licence), `static/eic/vendor/fonts/`.
  The redesign uses the system font.
- Web app: React 19, TanStack Router and Start, Vite, Tailwind and Recharts;
  first drafted with Lovable (December 2026) and maintained here; Lovable is
  not needed to build it.
