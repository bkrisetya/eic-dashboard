#!/usr/bin/env python3
"""Build a release of the dashboard from the master spreadsheet, in one command.

    python3 scripts/release.py MASTER.xlsx --design simple|a|b|c|d \\
        --links on|off --bodies on|off [--check-links] [--base /eic/] [--index]

Steps, each of which stops the release on failure:

1. Convert the master (scripts/master-to-dashboard.py), with --summary-only when
   --bodies off and --no-links when --links off, so withheld detail is removed
   from the published files rather than hidden on screen.
2. Check the master (scripts/check-master.py): issues.xlsx is the list for the
   data team. Data problems are reported, not fatal.
3. Build the chosen design for the base path (default /eic/):
   simple   the existing dashboard, simplified (static/eic/simple.html)
   a|b|c|d  the redesign in web/ (A look-up, B codes table, C short report,
            D report with tabs), built with Vite and the switches fixed at build time.
4. Verify the built site: figures match the conversion, no withheld names or
   links appear in any published file, no third-party requests, no sample data.
5. Render the text templates (docs/templates) with the release's figures and
   write release.json (inputs, options, commit, tool versions, checks).

Output: releases/<date>-<design>/ with site/ (what gets published), data/,
checks/, docs/ and release.json. Publish by copying site/ to a static host
(docs/replicate.md).
"""

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PY = sys.executable
THIRD_PARTY = re.compile(r"fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare|googletagmanager|google-analytics")


def run(cmd, **kw):
    print("+", " ".join(str(c) for c in cmd), flush=True)
    subprocess.run([str(c) for c in cmd], check=True, **kw)


def fail(msg):
    sys.exit(f"RELEASE STOPPED: {msg}")


def sha256(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def tool_version(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=30).stdout.strip().splitlines()[0]
    except Exception:
        return "unavailable"


def inject_head(html_path, snippet):
    s = html_path.read_text(encoding="utf-8")
    if snippet not in s:
        s = s.replace("<head>", "<head>\n" + snippet, 1)
    html_path.write_text(s, encoding="utf-8")


def build_simple(data, site, links, bodies, base):
    shutil.copytree(ROOT / "static" / "eic", site, ignore=shutil.ignore_patterns(
        "downloads", "index.html", "data-*.json", "*.bak*"))
    for n in ("data-orgs.json", "data-meta.json"):
        shutil.copy(data / n, site / n)
    html = (ROOT / "static" / "eic" / "simple.html").read_text(encoding="utf-8")
    html = html.replace('<html lang="en">',
                        f'<html lang="en" data-links="{"1" if links else "0"}" data-summary="{"0" if bodies else "1"}" data-lock="1">', 1)
    (site / "index.html").write_text(html, encoding="utf-8")
    (site / "simple.html").unlink(missing_ok=True)


def build_web(design, data, site, links, bodies, base):
    web = ROOT / "web"
    if not (web / "node_modules").exists():
        run(["bun", "install", "--frozen-lockfile"], cwd=web)
    env = dict(os.environ, BASE=base, VITE_SHOW_LINKS="1" if links else "0", VITE_SHOW_REGISTER="1" if bodies else "0",
               VITE_LOCK_SWITCHES="1", VITE_NO_SAMPLE="1", VITE_RELEASE_ROUTE=design)
    shutil.rmtree(web / ".output", ignore_errors=True)
    run(["bun", "run", "build"], cwd=web, env=env)
    out = web / ".output" / "public"
    if not out.exists():
        fail("web build produced no .output/public")
    shutil.copytree(out, site)
    for junk in ("_headers", "robots.txt"):
        (site / junk).unlink(missing_ok=True)
    for other in "abcd":  # publish only the chosen design
        if other != design:
            shutil.rmtree(site / other, ignore_errors=True)
    (site / "data").mkdir(exist_ok=True)
    shutil.copy(data / "register.json", site / "data" / "register.json")
    # The root address opens the chosen design; the design-review chooser is not published.
    (site / "index.html").write_text(
        f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Codes of conduct across UK public bodies</title>'
        f'<meta http-equiv="refresh" content="0; url={base}{design}/"><link rel="canonical" href="{base}{design}/"></head>'
        f'<body><a href="{base}{design}/">Codes of conduct across UK public bodies</a></body></html>\n', encoding="utf-8")


def verify(site, data, fig, links, bodies, design):
    problems = []
    texts = {}
    for p in site.rglob("*"):
        if p.is_file() and p.suffix in (".html", ".js", ".css", ".json", ".txt", ".csv"):
            texts[p] = p.read_text(encoding="utf-8", errors="ignore")
    blob = "\n".join(texts.values())
    if THIRD_PARTY.search("\n".join(t for p, t in texts.items() if p.suffix != ".json")):
        problems.append("a published page loads something from a third-party server")
    import csv
    reg_rows = list(csv.DictReader(open(data / "register.csv", encoding="utf-8")))
    if design == "simple":
        meta = json.loads((site / "data-meta.json").read_text(encoding="utf-8"))["meta"]
        orgs = json.loads((site / "data-orgs.json").read_text(encoding="utf-8"))
        if meta["total"] != fig["bodies"] or len(orgs) != fig["bodies"]:
            problems.append(f"body count {len(orgs)} does not match the conversion ({fig['bodies']})")
        if meta["coverage"]["own"] != fig["own"] or meta["coverage"]["shared"] != fig["shared"]:
            problems.append("own/shared counts do not match the conversion")
    else:
        reg = json.loads((site / "data" / "register.json").read_text(encoding="utf-8"))
        if reg["meta"].get("sample") is not False:
            problems.append("register.json is marked as sample data")
        if len(reg["bodies"]) != fig["bodies"]:
            problems.append(f"register.json has {len(reg['bodies'])} bodies, the conversion {fig['bodies']}")
        counts = {s: sum(1 for b in reg["bodies"] if b["status"] == s) for s in ("shared", "own", "none", "unchecked")}
        if counts != {k: fig[k] for k in ("shared", "own", "none", "unchecked")}:
            problems.append(f"status counts {counts} do not match the conversion")
    if not bodies:
        # Names that the page template itself mentions (e.g. the Commission) are not leaks.
        shell = "".join(f.read_text(encoding="utf-8") for f in (ROOT / "web/src/content.ts", ROOT / "static/eic/simple.html"))
        names = [r["name"] for r in reg_rows if r["status"] in ("own", "none") and len(r["name"]) >= 14]
        names += [r["name"] for r in reg_rows[::97] if len(r["name"]) >= 14]
        leaked = [n for n in names if n in blob and n not in shell]
        if leaked:
            problems.append(f"{len(leaked)} body names appear in the summary-only site, e.g. {leaked[:3]}")
    if not links:
        urls = {r["link"] for r in reg_rows if r["link"].startswith("http") and len(r["link"]) > 20}
        leaked = [u for u in urls if u in blob or json.dumps(u)[1:-1] in blob]
        if leaked:
            problems.append(f"{len(leaked)} code links appear in a no-links site, e.g. {leaked[:2]}")
    return problems


def render_docs(fig, out, opts):
    script = ROOT / "scripts" / "render-docs.py"
    if script.exists():
        run([PY, script, "--figures", out / "data" / "figures.json", "--options", json.dumps(opts), "--out", out / "docs"])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("master")
    ap.add_argument("--design", required=True, choices=["simple", "a", "b", "c", "d"])
    ap.add_argument("--links", required=True, choices=["on", "off"])
    ap.add_argument("--bodies", required=True, choices=["on", "off"], help="off = public summary only, no body-level detail")
    ap.add_argument("--base", default="/eic/", help="path the site is served under (default /eic/)")
    ap.add_argument("--label", help="'correct as of' text; default: today's date")
    ap.add_argument("--check-links", action="store_true", help="test every code link (needs network, about a minute)")
    ap.add_argument("--index", action="store_true", help="allow search engines (default: noindex)")
    ap.add_argument("--out", help="output folder (default releases/<date>-<design>)")
    a = ap.parse_args()

    master = Path(a.master).resolve()
    if not master.exists():
        fail(f"no such file: {master}")
    base = "/" + a.base.strip("/") + "/" if a.base.strip("/") else "/"
    links, bodies = a.links == "on", a.bodies == "on"
    today = dt.date.today()
    label = a.label or f"{today.day} {today:%B %Y}"
    out = Path(a.out or ROOT / "releases" / f"{today:%Y%m%d}-{a.design}").resolve()
    if out.exists():
        shutil.rmtree(out)
    data, checks, site = out / "data", out / "checks", out / "site"

    conv = [PY, ROOT / "scripts" / "master-to-dashboard.py", master, "--out", data, "--label", label]
    conv += [] if bodies else ["--summary-only"]
    conv += [] if links else ["--no-links"]
    run(conv)
    run([PY, ROOT / "scripts" / "check-master.py", master, "--out", checks] + (["--links"] if a.check_links else []))
    fig = json.loads((data / "figures.json").read_text(encoding="utf-8"))

    (build_simple if a.design == "simple" else lambda *x: build_web(a.design, *x))(data, site, links, bodies, base)
    if not a.index:
        for h in site.rglob("*.html"):
            inject_head(h, '<meta name="robots" content="noindex,nofollow">')
    (site / ".nojekyll").write_text("", encoding="utf-8")

    problems = verify(site, data, fig, links, bodies, a.design)
    if problems:
        fail("; ".join(problems))
    opts = {"design": a.design, "links": a.links, "bodies": a.bodies, "base": base, "label": label}
    render_docs(fig, out, opts)
    commit = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    dirty = bool(subprocess.run(["git", "status", "--porcelain"], cwd=ROOT, capture_output=True, text=True).stdout.strip())
    manifest = {
        "built": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
        "master": {"file": master.name, "sha256": sha256(master)},
        "options": opts, "git": {"commit": commit, "uncommitted_changes": dirty},
        "tools": {"python": sys.version.split()[0], "node": tool_version(["node", "--version"]),
                  "bun": tool_version(["bun", "--version"])},
        "figures": fig,
        "checks": (checks / "issues-summary.md").read_text(encoding="utf-8"),
        "site_files": sum(1 for p in site.rglob("*") if p.is_file()),
    }
    (out / "release.json").write_text(json.dumps(manifest, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\nRelease ready: {out}\n  site:   {site}\n  checks: {checks / 'issues.xlsx'}\n"
          f"  {fig['bodies']:,} bodies; {fig['shared']:,} shared ({fig['sharedPct']}%), {fig['own']} own, "
          f"{fig['none']} none, {fig['unchecked']} unchecked\n"
          f"Next: node dev-server.mjs --root {site} --port 7111, then copy site/ to the host")


if __name__ == "__main__":
    main()
