# Codes of conduct across UK public bodies: dashboard toolkit

Code that turns a spreadsheet of UK public bodies (one row per body, with the
code of conduct that applies to it, a link, and whether the code covers all,
some or none of the seven Nolan principles) into a checked, static dashboard.
It was built for a register prepared for the Ethics and Integrity Commission
by a UCL research team.

**The register itself is not in this repository.** To build the real
dashboard, put the team's spreadsheet in `data/master/` (ignored by git). The
made-up spreadsheet in `examples/` shows the expected layout and is what the
tests and the automatic checks build from.

## Quick start

Needs Python 3.11+, Node.js 22 and Bun 1.3. Every package version is pinned
(`requirements.txt`, `web/bun.lock`), and the chart library and fonts are
stored here, so a built site makes no requests to other servers.

```
scripts/setup.sh                                          # once
.venv/bin/python scripts/release.py examples/sample-master.xlsx \
    --design simple --links on --bodies on                # build and verify a release
node dev-server.mjs --root releases/<date>-simple/site --port 7111   # look at it
```

Each release has three choices:

- `--design`: `simple` (the existing dashboard, simplified) or a redesign:
  `a` look up a body, `b` the codes table, `c` the short report, `d` report
  with tabs.
- `--links on|off`: whether codes link to their documents. Off removes the
  links from the published files, not just from the screen.
- `--bodies on|off`: off publishes a summary only. Body names, IDs and
  own-code titles are removed from the published files; counts and charts
  stay the same.

A release also writes `checks/issues.xlsx` (duplicates, conflicting Nolan
marks, codes without a mark, missing or dead links), a conversion report of
every choice the conversion made, and the summary, methods and caveats text
with the release's own figures. Full guide: `docs/replicate.md`.

## What is where

- `scripts/master-to-dashboard.py`: spreadsheet to dashboard data.
- `scripts/check-master.py`: the problem list for the data team.
- `scripts/release.py`: one command that converts, checks, builds and
  verifies a release.
- `scripts/render-docs.py` and `docs/templates/`: text with figures filled in.
- `scripts/make-sample-master.py`: regenerates `examples/sample-master.xlsx`.
- `static/eic/`: the existing dashboard (`simple.html`, `simple.js`,
  `simple.css` are the simplified view).
- `web/`: the redesigned dashboard (React, Vite), designs A to D, with tests.
- `tests/`: tests for the conversion and the published-file redaction.

## Licence

No open-source licence is attached. Please ask before reusing the code.
