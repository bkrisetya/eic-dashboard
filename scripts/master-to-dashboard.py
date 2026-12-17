#!/usr/bin/env python3
"""Convert the research team's shared master spreadsheet into the dashboard payloads.

The master (one row per body: name, classification, category, code,
"code URL and text", NP ALL / NP SOME / NP NONE, ...) replaced the
scraper-era workbook in December 2026. This script reads it as it is and
writes:

    register.csv          one row per body, the neutral intermediate
    data-orgs.json        dashboard rows [id, name, category, umbrella]
    data-meta.json        dashboard meta, shared codes and own codes
    conversion-report.md  counts and every row the conversion had to guess

Nothing is fetched and the master is never modified.

Usage:
    python3 scripts/master-to-dashboard.py MASTER.xlsx --out DIR \
        [--static static/eic] [--label "preview, not for publication"]

With --static the dashboard files are copied into DIR/site/ and the two
payloads replaced, so `node dev-server.mjs --root DIR/site` previews it.

Rules (each is reported, none is silent):
- ID: an `id` column is used if the master has one; otherwise a
  provisional ID is derived from the normalised name and category.
- Category: trimmed, and case variants folded into the most common spelling.
- Code link: the cell's hyperlink if present, else the cell text if it is
  itself a web address, else none.
- Status: "none" when the code says no code was located; "unchecked" when the
  code cell is blank; otherwise the body is grouped with every other body that
  has the same code name and link. A group of two or more bodies is a shared
  code; a group of one is the body's own code. Rows with the same code name but
  no link join that name's linked group.
- Nolan: NP ALL / NP SOME / NP NONE give all / some / none; several marks on
  one row, or none, are reported. A shared code takes its bodies' level if they
  agree, else the most common one (reported).
"""

import argparse
import collections
import csv
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

import openpyxl

PRINCIPLES = [
    ("selflessness", "Selflessness", "Act solely in the public interest."),
    ("integrity", "Integrity", "Avoid obligations that could influence official duties."),
    ("objectivity", "Objectivity", "Act and take decisions impartially, fairly and on merit."),
    ("accountability", "Accountability", "Be accountable to the public and submit to scrutiny."),
    ("openness", "Openness", "Act and take decisions in an open and transparent manner."),
    ("honesty", "Honesty", "Be truthful."),
    ("leadership", "Leadership", "Exhibit these principles in your own behaviour."),
]
NONE_CODES = re.compile(r"^no (code|code of conduct) (located|found)$", re.I)
URL = re.compile(r"^https?://\S+$", re.I)
LOCAL = re.compile(r"^(file:|[a-z]:\\|/users/)", re.I)


def norm(s):
    return " ".join(str(s or "").split())


def key(s):
    return norm(s).casefold()


def header_index(ws):
    hdr = [norm(c.value) for c in ws[1]]
    need = ["name", "category", "code", "code URL and text", "NP ALL", "NP SOME", "NP NONE"]
    idx = {}
    for h in need:
        hits = [i for i, x in enumerate(hdr) if x.casefold() == h.casefold()]
        if not hits:
            sys.exit(f"master is missing the column {h!r}; found {hdr}")
        idx[h] = hits[0]
    for opt in ("id", "classification", "url", "notes"):
        hits = [i for i, x in enumerate(hdr) if x.casefold() == opt]
        idx[opt] = hits[0] if hits else None
    return hdr, idx


def read_master(path):
    wb = openpyxl.load_workbook(path)  # not read_only: hyperlinks are needed
    ws = wb.worksheets[0]
    hdr, ix = header_index(ws)
    rows = []
    for r in ws.iter_rows(min_row=2):
        name = norm(r[ix["name"]].value)
        if not name:
            continue
        link_cell = r[ix["code URL and text"]]
        text = norm(link_cell.value)
        target = norm(link_cell.hyperlink.target) if link_cell.hyperlink and link_cell.hyperlink.target else ""
        if target:
            link, link_src = target, "hyperlink"
        elif URL.match(text):
            link, link_src = text, "text"
        else:
            link, link_src = "", "none"
        marks = [lvl for lvl, col in (("all", "NP ALL"), ("some", "NP SOME"), ("none", "NP NONE"))
                 if norm(r[ix[col]].value)]
        rows.append({
            "sheet_row": r[0].row,
            "id": norm(r[ix["id"]].value) if ix["id"] is not None else "",
            "name": name,
            "classification": norm(r[ix["classification"]].value) if ix["classification"] is not None else "",
            "category_raw": str(r[ix["category"]].value or ""),
            "code": norm(r[ix["code"]].value),
            "link_text": text,
            "link": link,
            "link_source": link_src,
            "nolan_marks": marks,
            "website": norm(r[ix["url"]].value) if ix["url"] is not None else "",
            "notes": norm(r[ix["notes"]].value) if ix["notes"] is not None else "",
        })
    return hdr, rows


def fold_categories(rows, report):
    counts = collections.Counter(norm(r["category_raw"]) for r in rows)
    best = {}
    for c, n in counts.most_common():
        best.setdefault(c.casefold(), c)
    for r in rows:
        r["category"] = best[norm(r["category_raw"]).casefold()]
    folded = sorted({(r["category_raw"], r["category"]) for r in rows if r["category_raw"] != r["category"]})
    report["category_folds"] = [{"from": a, "to": b, "rows": sum(1 for r in rows if r["category_raw"] == a)}
                                for a, b in folded]


def assign_ids(rows, report):
    if all(r["id"] for r in rows):
        report["id_source"] = "master id column"
    else:
        report["id_source"] = "provisional (name + category), until the master has an ID column"
        for r in rows:
            r["id"] = "p" + hashlib.sha1(f"{key(r['name'])}|{key(r['category'])}".encode()).hexdigest()[:10]
    seen = collections.defaultdict(list)
    for r in rows:
        seen[r["id"]].append(r)
    dups = [v for v in seen.values() if len(v) > 1]
    report["duplicate_ids"] = [[(x["sheet_row"], x["name"], x["category"]) for x in v] for v in dups]
    for v in dups:  # keep every row: suffix repeats so the dashboard can tell them apart
        for n, x in enumerate(v[1:], start=2):
            x["id"] = f"{x['id']}-{n}"


def classify(rows, report):
    named_links = collections.defaultdict(collections.Counter)
    for r in rows:
        if r["code"] and r["link"]:
            named_links[key(r["code"])][r["link"]] += 1
    for r in rows:
        if not r["code"]:
            r["status"], r["group"] = "unchecked", ""
        elif NONE_CODES.match(r["code"]):
            r["status"], r["group"] = "none", ""
        else:
            link = r["link"]
            if not link and named_links[key(r["code"])]:
                # a link-less row joins its code name's main linked group
                link = named_links[key(r["code"])].most_common(1)[0][0]
                r["link_inherited"] = link
            r["group"] = f"{key(r['code'])}|{link or key(r['link_text'])}"
    size = collections.Counter(r["group"] for r in rows if r["group"])
    for r in rows:
        if r["group"]:
            r["status"] = "shared" if size[r["group"]] >= 2 else "own"
    report["small_shared_groups"] = [
        {"code": g.split("|")[0], "link": g.split("|", 1)[1], "bodies": [r["name"] for r in rows if r["group"] == g]}
        for g, n in size.items() if 2 <= n <= 3]


def level_of(marks):
    return marks[0] if len(marks) == 1 else ("conflict" if marks else "")


def nolan_obj(level):
    cov = {"all": "yes", "none": "no"}.get(level, "unknown")
    return {pid: {"covered": cov, "evidence": ""} for pid, _, _ in PRINCIPLES}


def nolan_str(level):
    return {"all": "y", "none": "n"}.get(level, "u") * 7


def build(rows, label, report):
    for r in rows:
        r["nolan"] = level_of(r["nolan_marks"])
    report["nolan_conflicts"] = [(r["sheet_row"], r["name"], r["nolan_marks"]) for r in rows if r["nolan"] == "conflict"]

    groups = collections.defaultdict(list)
    for r in rows:
        if r["status"] == "shared":
            groups[r["group"]].append(r)
    umbrellas, uid_of = {}, {}
    mixed = []
    for n, (g, members) in enumerate(sorted(groups.items(), key=lambda kv: -len(kv[1])), start=1):
        uid = f"S{n:03d}"
        uid_of[g] = uid
        levels = collections.Counter(m["nolan"] for m in members if m["nolan"] in ("all", "some", "none"))
        level = levels.most_common(1)[0][0] if levels else ""
        if len(levels) > 1:
            mixed.append({"code": members[0]["code"], "levels": dict(levels), "bodies": len(members)})
        link = next((m["link"] or m.get("link_inherited", "") for m in members if m["link"] or m.get("link_inherited")), "")
        title = collections.Counter(m["link_text"] for m in members if m["link_text"]).most_common(1)
        umbrellas[uid] = {
            "id": uid,
            "name": members[0]["code"],
            "linkText": title[0][0] if title else "",
            "short": members[0]["code"],
            "nolan": nolan_obj(level),
            "nolanLevel": level or "not marked",
            "coc": {"found": True, "doc_type": members[0]["code"], "url": link},
            "group": members[0]["category"],
            "bodies": len(members),
        }
    report["mixed_shared_levels"] = mixed

    orgs, own, checked_none = [], [], []
    for r in rows:
        r["umbrella"] = uid_of.get(r["group"], "") if r["status"] == "shared" else ""
        orgs.append([r["id"], r["name"], r["category"], r["umbrella"]])
        if r["status"] == "own":
            own.append({"id": r["id"], "name": r["name"], "category": r["category"], "url": r["website"],
                        "coded": True, "nolan": nolan_str(r["nolan"]), "nolanLevel": r["nolan"] or "not marked",
                        "coc": {"doc_type": r["code"], "url": r["link"]}, "umbrella": ""})
        elif r["status"] == "none":
            checked_none.append(r["id"])

    cov = collections.Counter(r["status"] for r in rows)
    by_cat = collections.defaultdict(collections.Counter)
    for r in rows:
        by_cat[r["category"]][r["status"]] += 1
    cats = sorted(by_cat, key=lambda c: -sum(by_cat[c].values()))
    meta = {
        "total": len(rows), "in_scope": len(rows), "out_of_scope": 0,
        "snapshot": label, "correctAsOf": label, "allInScope": True, "scopeDropped": True,
        "coded": cov["own"],
        "coverage": {"own": cov["own"], "shared": cov["shared"], "checked": cov["none"],
                     "tocheck": cov["unchecked"], "periphery_out": 0, "notscoped": 0},
        "scopeFacets": [{"value": "IS", "label": "In scope", "count": len(rows)}],
        "categoryFacets": [{"value": c, "label": c, "count": sum(by_cat[c].values())} for c in cats],
        "coverageByCategory": [{"name": c, "total": sum(by_cat[c].values()), "own": by_cat[c]["own"],
                                "shared": by_cat[c]["shared"], "checked": by_cat[c]["none"],
                                "tocheck": by_cat[c]["unchecked"], "rest": 0} for c in cats],
        "ownOrgs": own, "checkedNone": checked_none,
        "nolanLevels": dict(collections.Counter(r["nolan"] or "not marked" for r in rows)),
    }
    payload_meta = {"meta": meta,
                    "principles": [{"id": i, "name": n, "def": d} for i, n, d in PRINCIPLES],
                    "scope_labels": {"IS": "In scope"}, "umbrellas": umbrellas}
    return orgs, payload_meta, cov


def link_checks(rows, report):
    report["local_file_links"] = [(r["sheet_row"], r["name"], r["link"]) for r in rows if r["link"] and LOCAL.match(r["link"])]
    report["text_but_no_link"] = sum(1 for r in rows if r["status"] in ("own", "shared") and not r["link"]
                                     and not r.get("link_inherited"))
    report["own_without_link"] = [(r["sheet_row"], r["name"], r["code"]) for r in rows
                                  if r["status"] == "own" and not r["link"]]


def write_report(path, src, hdr, rows, cov, report, umbrellas):
    L = [f"# Conversion report", "", f"Source: `{src}`", f"Columns: {', '.join(hdr)}", "",
         "## Counts", "",
         f"- Bodies: {len(rows)}",
         f"- Shared code: {cov['shared']} bodies under {len(umbrellas)} shared codes",
         f"- Own code: {cov['own']}",
         f"- No code located: {cov['none']}",
         f"- Code cell blank (not yet checked): {cov['unchecked']}",
         f"- IDs: {report['id_source']}",
         f"- Nolan marks: " + ", ".join(f"{k} {v}" for k, v in sorted(
             collections.Counter(r['nolan'] or 'not marked' for r in rows).items())), "",
         "## Largest shared codes", ""]
    for u in sorted(umbrellas.values(), key=lambda u: -u["bodies"])[:15]:
        L.append(f"- {u['bodies']:>6}  {u['name'][:90]}  (Nolan: {u['nolanLevel']})")
    def section(title, items, fmt):
        L.extend(["", f"## {title} ({len(items)})", ""])
        L.extend(fmt(x) for x in items[:60])
        if len(items) > 60:
            L.append(f"- ... and {len(items) - 60} more (see register.csv)")
    section("Category spellings folded", report["category_folds"], lambda x: f"- {x['from']!r} -> {x['to']!r} ({x['rows']} rows)")
    section("Duplicate IDs (same name and category)", report["duplicate_ids"], lambda x: f"- {x}")
    section("Rows with more than one Nolan mark", report["nolan_conflicts"], lambda x: f"- row {x[0]} {x[1]}: {x[2]}")
    section("Shared codes whose bodies disagree on Nolan", report["mixed_shared_levels"], lambda x: f"- {x['code']} ({x['bodies']} bodies): {x['levels']}")
    section("Small shared groups (2 to 3 bodies; check they really share a code)", report["small_shared_groups"],
            lambda x: f"- {x['code']}: {', '.join(x['bodies'])}")
    section("Own codes with no link", report["own_without_link"], lambda x: f"- row {x[0]} {x[1]}: {x[2]}")
    section("Links to a file on someone's computer", report["local_file_links"], lambda x: f"- row {x[0]} {x[1]}: {x[2]}")
    L.extend(["", f"Rows whose code name has a link elsewhere but not on this row (link borrowed for the preview): "
                  f"{sum(1 for r in rows if r.get('link_inherited'))}",
              f"Code cells with text but no link anywhere: {report['text_but_no_link']}", ""])
    Path(path).write_text("\n".join(L), encoding="utf-8")


def register_json(rows, umbrellas, label):
    """The redesign's data contract: {meta, codes[], bodies[]} (see the Lovable design sketch)."""
    nol = lambda lvl: lvl if lvl in ("all", "some", "none") else "unmarked"
    codes = [{"id": u["id"], "name": u["coc"]["doc_type"], "short": u["short"], "kind": "shared",
              "url": u["coc"]["url"] or None, "nolan": nol(u["nolanLevel"]), "sector": u["group"],
              "bodies": u["bodies"]} for u in umbrellas.values()]
    bodies = []
    for r in rows:
        code_id = r["umbrella"] or None
        if r["status"] == "own":
            code_id = f"own-{r['id']}"
            codes.append({"id": code_id, "name": r["code"], "short": r["code"], "kind": "own",
                          "url": r["link"] or None, "nolan": nol(r["nolan"]), "sector": r["category"], "bodies": 1})
        bodies.append({"id": r["id"], "name": r["name"], "category": r["category"],
                       "status": r["status"], "codeId": code_id})
    return {"meta": {"asOf": label, "total": len(bodies), "sample": False,
                     "note": "Converted from the team's master spreadsheet"},
            "codes": codes, "bodies": bodies}


def figures(rows, umbrellas, label):
    """Headline figures for the text templates in docs/templates (scripts/render-docs.py)."""
    n = len(rows)
    cov = collections.Counter(r["status"] for r in rows)
    lvl_of_code = {u["id"]: (u["nolanLevel"] if u["nolanLevel"] in ("all", "some", "none") else "unassessed")
                   for u in umbrellas.values()}
    by_body = collections.Counter()
    own_lv = collections.Counter()
    for r in rows:
        if r["status"] == "shared":
            by_body[lvl_of_code.get(r["umbrella"], "unassessed")] += 1
        elif r["status"] == "own":
            lv = r["nolan"] if r["nolan"] in ("all", "some", "none") else "unassessed"
            by_body[lv] += 1
            own_lv[lv] += 1
    top = sorted(umbrellas.values(), key=lambda u: -u["bodies"])
    cum, k = 0, 0
    for u in top:
        cum, k = cum + u["bodies"], k + 1
        if cum / n >= 0.9:
            break
    def pct(x):
        if not n:
            return 0
        v = round(100 * x / n, 1)
        return round(100 * x / n, 2) if v == 0 and x else v
    return {
        "asOf": label, "bodies": n, "sharedCodes": len(umbrellas),
        "shared": cov["shared"], "sharedPct": pct(cov["shared"]),
        "own": cov["own"], "ownPct": pct(cov["own"]), "none": cov["none"], "unchecked": cov["unchecked"],
        "codesToNinety": k, "codesToNinetyPct": pct(cum),
        "topCodes": [{"name": u["name"], "bodies": u["bodies"], "pct": pct(u["bodies"]), "nolan": u["nolanLevel"]} for u in top[:5]],
        "nolanBodies": {lv: by_body[lv] for lv in ("all", "some", "none", "unassessed")},
        "nolanBodiesPct": {lv: pct(by_body[lv]) for lv in ("all", "some", "none", "unassessed")},
        "ownNolan": {lv: own_lv[lv] for lv in ("all", "some", "none", "unassessed")},
        "unassessedSharedCodes": [{"name": u["name"], "bodies": u["bodies"]} for u in top
                                  if lvl_of_code[u["id"]] == "unassessed"][:8],
    }


def publishable(orgs, meta, reg, summary_only=False, no_links=False):
    """Strip what the published site must not carry.

    no_links: every link to a code document is removed from the payloads, not just hidden.
    summary_only: no body can be identified. Names are blanked, IDs replaced by
    sequence numbers, and own codes (whose title or link names the body) become
    "Own code"; category, status, shared code and Nolan level stay, so every
    count and chart is unchanged. register.csv and the report keep full detail
    and are never published.
    """
    umbrellas = meta["umbrellas"]
    own = meta["meta"]["ownOrgs"]
    if no_links:
        for u in umbrellas.values():
            u["coc"]["url"] = ""
            u.pop("source", None)
        for o in own:
            o["coc"]["url"] = ""
        for c in reg["codes"]:
            c["url"] = None
    if summary_only:
        anon = {row[0]: f"b{n:05d}" for n, row in enumerate(orgs, start=1)}
        for row in orgs:
            row[0], row[1] = anon[row[0]], ""
        for o in own:
            o.update(id=anon[o["id"]], name="", url="", notes="")
            o["coc"] = {"doc_type": "Own code", "url": ""}
        meta["meta"]["checkedNone"] = [anon[i] for i in meta["meta"]["checkedNone"]]
        own_ids = {}
        for c in reg["codes"]:
            if c["kind"] == "own":
                new = f"own-{anon[c['id'][4:]]}"
                own_ids[c["id"]] = new
                c.update(id=new, name="Own code", short="Own code", url=None)
        for b in reg["bodies"]:
            b.update(id=anon[b["id"]], name="", codeId=own_ids.get(b["codeId"], b["codeId"]))
        reg["meta"]["summaryOnly"] = True
    return orgs, meta, reg


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("master")
    ap.add_argument("--out", required=True)
    ap.add_argument("--static")
    ap.add_argument("--label", default="preview, not for publication")
    ap.add_argument("--summary-only", action="store_true",
                    help="published payloads carry no body names, IDs or own-code titles")
    ap.add_argument("--no-links", action="store_true", help="published payloads carry no links to code documents")
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    report = {}
    hdr, rows = read_master(a.master)
    fold_categories(rows, report)
    assign_ids(rows, report)
    classify(rows, report)
    link_checks(rows, report)
    orgs, meta, cov = build(rows, a.label, report)

    with open(out / "register.csv", "w", newline="", encoding="utf-8") as f:
        cols = ["id", "sheet_row", "name", "category", "category_raw", "status", "code", "link", "link_source",
                "link_text", "nolan", "umbrella", "website", "notes"]
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    write_report(out / "conversion-report.md", a.master, hdr, rows, cov, report, meta["umbrellas"])
    (out / "figures.json").write_text(json.dumps(figures(rows, meta["umbrellas"], a.label), indent=1), encoding="utf-8")
    reg = register_json(rows, meta["umbrellas"], a.label)
    orgs, meta, reg = publishable(orgs, meta, reg, a.summary_only, a.no_links)
    (out / "data-orgs.json").write_text(dump(orgs), encoding="utf-8")
    (out / "data-meta.json").write_text(dump(meta), encoding="utf-8")
    (out / "register.json").write_text(dump(reg), encoding="utf-8")

    if a.static:
        site = out / "site"
        if site.exists():
            shutil.rmtree(site)
        shutil.copytree(a.static, site, ignore=shutil.ignore_patterns("downloads"))
        for n in ("data-orgs.json", "data-meta.json"):
            shutil.copy(out / n, site / n)
        for idx in (site / "index.html", site / "simple.html"):
            if not idx.exists():
                continue
            html = idx.read_text(encoding="utf-8")
            if 'name="robots"' not in html:
                html = html.replace("<head>", '<head>\n<meta name="robots" content="noindex,nofollow">', 1)
            idx.write_text(html, encoding="utf-8")
    print(json.dumps({"bodies": len(rows), **{k: cov[k] for k in ("shared", "own", "none", "unchecked")},
                      "shared_codes": len(meta["umbrellas"]), "out": str(out)}))


if __name__ == "__main__":
    main()
