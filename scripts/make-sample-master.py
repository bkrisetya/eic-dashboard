#!/usr/bin/env python3
"""Write examples/sample-master.xlsx: a small, made-up spreadsheet in the same
layout as the research team's master, so the pipeline can be built and tested
without the real register (which is not in this repository).

Every body, code and link below is fictional; links use example.org.

    python3 scripts/make-sample-master.py [--out examples/sample-master.xlsx]
"""

import argparse
import random
from pathlib import Path

import openpyxl

HDR = ["name", "classification", "category", "code", "code URL and text", "NP ALL", "NP SOME", "NP NONE", "url "]

SHARED = [  # (code name, link text, url, Nolan mark, category, body stem, count)
    ("Sample Schools Code", "Schools code of conduct", "https://example.org/schools-code.pdf", "ALL", "School", "Primary School", 40),
    ("Sample Councils Code", "Model members' code", "https://example.org/councils-code", "ALL", "Council – England", "Parish Council", 30),
    ("Sample Health Code", "Health service standards", "https://example.org/health-code", "SOME", "Health", "Health Trust", 12),
    ("Sample Police Code", "Code of ethics", "https://example.org/police-code", None, "Police", "Police Service", 6),
    ("Sample Fire Code", "Fire service conduct rules", "https://example.org/fire-code", "NONE", "Fire", "Fire Authority", 4),
]
OWN = [("Advisory", "Advisory Board"), ("Regulator", "Regulatory Authority"), ("Museum", "Museum Trust")]
PLACES = ["Ashford", "Brayton", "Carlow", "Dunmore", "Elmstead", "Fenwick", "Glenrock", "Hartley",
          "Ingleby", "Kelton", "Langley", "Marston", "Norbury", "Oakham", "Penrith", "Quarry",
          "Redhill", "Stanton", "Thornby", "Upwell", "Weston", "Yarford"]


def build(out):
    rng = random.Random(20261217)
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "master"
    ws.append(HDR)
    links = []  # (row, url) to set as hyperlinks behind the link text

    def add(row, url=None):
        ws.append(row)
        if url:
            links.append((ws.max_row, url))

    for code, text, url, mark, cat, stem, n in SHARED:
        for i in range(n):
            name = f"{rng.choice(PLACES)} {stem} {i + 1}"
            marks = [None, None, None] if mark is None else [("Y" if m == mark else None) for m in ("ALL", "SOME", "NONE")]
            add([name, "", cat, code, text, *marks, ""], url)
    for i, (cat, stem) in enumerate(OWN * 3):
        place = PLACES[i % len(PLACES)]
        mark = ("ALL", "SOME", "NONE")[i % 3]
        url = f"https://example.org/{place.lower()}-{stem.split()[0].lower()}/code.pdf"
        add([f"{place} {stem}", "", cat, "Own code", f"{place} {stem} code of conduct",
             *[("Y" if m == mark else None) for m in ("ALL", "SOME", "NONE")], f"https://example.org/{place.lower()}"], url)
    for place in ("Zenith", "Yardley"):
        add([f"{place} Advisory Panel", "", "Advisory", "No code located", "", None, None, None, ""])
    for place in ("Willow", "Vale", "Umber"):
        add([f"{place} Commission", "", "Regulator", "", "", None, None, None, ""])

    for row, url in links:
        ws.cell(row=row, column=5).hyperlink = url
    wb.properties.creator = "sample generator"
    wb.properties.lastModifiedBy = "sample generator"
    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out)
    return ws.max_row - 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(Path(__file__).resolve().parents[1] / "examples" / "sample-master.xlsx"))
    out = Path(ap.parse_args().out)
    print(f"{build(out)} sample bodies -> {out}")
