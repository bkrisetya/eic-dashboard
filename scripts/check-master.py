#!/usr/bin/env python3
"""Check the master spreadsheet and list what still needs fixing, one row per problem.

Reads the master exactly as scripts/master-to-dashboard.py does (same rules, same
IDs), never modifies it, and writes:

    issues.csv / issues.xlsx   sheet row, body, category, problem, detail, what to do
    issues-summary.md          counts per problem, for an email or the release log
    link-check.csv             (with --links) every distinct code link and its result

Usage:
    python3 scripts/check-master.py MASTER.xlsx --out DIR [--links] [--workers 16]

Exit code is 0 unless the master cannot be read; problems in the data are
reported, not fatal, because they are the data team's to fix.
"""

import argparse
import collections
import concurrent.futures as cf
import csv
import importlib.util
import re
import ssl
import sys
import urllib.error
import urllib.request
from pathlib import Path

import openpyxl

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("m2d", HERE / "master-to-dashboard.py")
m2d = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(m2d)

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
STOP = re.compile(r"\b(the|of|and|for|&)\b")


def loose(name):
    """Name key that ignores 'The', 'of', 'and', punctuation and possessives."""
    s = m2d.key(name).replace("'s", "").replace("\u2019s", "")
    s = STOP.sub(" ", s)
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", s).split())


def check_link(url, timeout=20):
    ctx = ssl.create_default_context()
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA, "Accept": "*/*"})
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
                return "ok", r.status, r.geturl()
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 405, 400, 429, 500, 501, 503):
                continue  # many servers refuse HEAD; retry with GET
            if e.code in (404, 410):
                return "dead", e.code, url
            if e.code in (401, 403, 429):
                return "blocked", e.code, url
            return "error", e.code, url
        except Exception as e:  # DNS, TLS, timeout
            if method == "HEAD":
                continue
            msg = str(getattr(e, "reason", e))
            return ("dead" if "Name or service not known" in msg or "nodename nor servname" in msg else "unreachable"), 0, msg[:120]
    return "error", 0, url


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("master")
    ap.add_argument("--out", required=True)
    ap.add_argument("--links", action="store_true", help="test every distinct code link over the network")
    ap.add_argument("--workers", type=int, default=16)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    report = {}
    _, rows = m2d.read_master(a.master)
    m2d.fold_categories(rows, report)
    m2d.assign_ids(rows, report)
    m2d.classify(rows, report)
    m2d.link_checks(rows, report)
    _, meta, _ = m2d.build(rows, "check", report)
    umbrellas = meta["umbrellas"]
    by_row = {r["sheet_row"]: r for r in rows}
    issues = []

    def add(r, problem, detail, fix):
        issues.append({"sheet row": r["sheet_row"] if r else "", "body": r["name"] if r else "",
                       "category": r["category"] if r else "", "problem": problem, "detail": detail, "what to do": fix})

    for dup in report["duplicate_ids"]:
        for row, name, cat in dup[1:]:
            add(by_row[row], "Duplicate body", f"Same name and category as row {dup[0][0]}",
                "Delete one of the two rows, or tell them apart in the name")
    seen = collections.defaultdict(list)
    for r in rows:
        seen[loose(r["name"])].append(r)
    for group in seen.values():
        exact = {m2d.key(x["name"]) + "|" + m2d.key(x["category"]) for x in group}
        if len(group) > 1 and len(exact) > 1:
            first = group[0]
            for r in group[1:]:
                add(r, "Possible duplicate", f"Looks like row {first['sheet_row']} ({first['name']}, {first['category']})",
                    "Check whether these are the same body; if so keep one row")
    for row, name, marks in report["nolan_conflicts"]:
        add(by_row[row], "Conflicting Nolan marks", f"Marked {', '.join(marks).upper()} on the same row",
            "Keep exactly one of NP ALL / NP SOME / NP NONE")
    for m in report["mixed_shared_levels"]:
        add(None, "Shared code marked differently", f"{m['code']} ({m['bodies']} bodies): {m['levels']}",
            "Use one Nolan mark for every body under this code")
    for u in sorted(umbrellas.values(), key=lambda u: -u["bodies"]):
        if u["nolanLevel"] not in ("all", "some", "none"):
            add(None, "Shared code with no Nolan mark", f"{u['name']} covers {u['bodies']} bodies",
                "Mark the code ALL, SOME or NONE once and apply it to every body under it")
    for row, name, link in report["local_file_links"]:
        add(by_row[row], "Link to a file on someone's computer", link, "Replace with the public web address")
    for row, name, code in report["own_without_link"]:
        add(by_row[row], "Own code with no link", code, "Add the web address of the code")
    for r in rows:
        if r["status"] == "unchecked":
            add(r, "No code recorded", "Code cell is blank", "Record the code, or 'No code located'")
        if r["nolan"] == "" and r["status"] == "own":
            add(r, "Own code with no Nolan mark", r["code"], "Mark ALL, SOME or NONE")
    for f in report["category_folds"]:
        add(None, "Category spelling", f"{f['from']!r} used on {f['rows']} rows; read as {f['to']!r}",
            "Use one spelling for the category")

    if a.links:
        uses = collections.defaultdict(list)
        for r in rows:
            if r["link"] and m2d.URL.match(r["link"]):
                uses[r["link"]].append(r)
        print(f"checking {len(uses)} distinct links", file=sys.stderr)
        with cf.ThreadPoolExecutor(a.workers) as ex:
            results = dict(zip(uses, ex.map(check_link, uses)))
        with open(out / "link-check.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["link", "result", "status", "final address or error", "rows using it"])
            for link, (res, code, final) in sorted(results.items(), key=lambda kv: kv[1][0]):
                w.writerow([link, res, code, final, len(uses[link])])
        for link, (res, code, final) in results.items():
            if res == "dead":
                rs = uses[link]
                add(rs[0], "Dead link", f"{link} returns {code or final}" + (f" (used on {len(rs)} rows)" if len(rs) > 1 else ""),
                    "Find the code's current address")
        blocked = sum(1 for v in results.values() if v[0] in ("blocked", "unreachable", "error"))
        report["links_checked"], report["links_unverified"] = len(results), blocked

    cols = ["sheet row", "body", "category", "problem", "detail", "what to do"]
    with open(out / "issues.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(issues)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "To check"
    ws.append(cols)
    for i in issues:
        ws.append([i[c] for c in cols])
    for col, width in zip("ABCDEF", (10, 45, 28, 32, 70, 55)):
        ws.column_dimensions[col].width = width
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions
    wb.save(out / "issues.xlsx")

    counts = collections.Counter(i["problem"] for i in issues)
    L = ["# Master check", "", f"Source: `{Path(a.master).name}`, {len(rows)} bodies", "",
         f"{len(issues)} problems:", ""]
    L += [f"- {p}: {n}" for p, n in counts.most_common()]
    if a.links:
        L += ["", f"Links tested: {report['links_checked']}; could not be verified automatically "
                  f"(blocked or no answer, not counted as dead): {report['links_unverified']}"]
    (out / "issues-summary.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print("\n".join(L))


if __name__ == "__main__":
    main()
