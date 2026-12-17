#!/usr/bin/env python3
"""Fill the text templates in docs/templates with a release's figures.

Placeholders are {{name}} or {{dotted.name}} from figures.json (written by
scripts/master-to-dashboard.py) plus {{options.*}} from the release options.
Whole numbers are printed with thousands separators. A placeholder that has no
value stops the render, so no template ships with a gap.

    python3 scripts/render-docs.py --figures DATA/figures.json --out DIR [--options JSON]
"""

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PH = re.compile(r"\{\{\s*([\w.]+)\s*\}\}")


def lookup(ctx, dotted):
    cur = ctx
    for part in dotted.split("."):
        if isinstance(cur, list):
            cur = cur[int(part)]
        elif isinstance(cur, dict) and part in cur:
            cur = cur[part]
        else:
            raise KeyError(dotted)
    return cur


def fmt(v):
    if isinstance(v, bool):
        return "yes" if v else "no"
    if isinstance(v, int):
        return f"{v:,}"
    if isinstance(v, float):
        return f"{v:g}"
    return str(v)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--figures", required=True)
    ap.add_argument("--options", default="{}")
    ap.add_argument("--templates", default=str(ROOT / "docs" / "templates"))
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    fig = json.loads(Path(a.figures).read_text(encoding="utf-8"))
    ctx = dict(fig, options=json.loads(a.options))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    missing = []
    for t in sorted(Path(a.templates).glob("*.md")):
        def sub(m):
            try:
                return fmt(lookup(ctx, m.group(1)))
            except (KeyError, IndexError, ValueError):
                missing.append(f"{t.name}: {m.group(1)}")
                return m.group(0)
        (out / t.name).write_text(PH.sub(sub, t.read_text(encoding="utf-8")), encoding="utf-8")
    if missing:
        sys.exit("unfilled placeholders: " + ", ".join(missing))
    print(f"rendered {len(list(out.glob('*.md')))} documents into {out}")


if __name__ == "__main__":
    main()
