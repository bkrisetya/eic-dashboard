"""Tests for the December 2026 pipeline: master spreadsheet -> dashboard payloads,
the published-file redaction (--summary-only, --no-links) and the master check list."""

import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "master-to-dashboard.py"
CHECK = ROOT / "scripts" / "check-master.py"
HDR = ["name", "classification", "category", "code", "code URL and text", "NP ALL", "NP SOME", "NP NONE", "url "]


def make_master(path):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(HDR)
    rows = [
        ["Alpha Parish Council", "", "Council – England", "Local Government Association", "LGA code", None, None, None, ""],
        ["Beta Parish Council", "", "Council – England", "Local Government Association", "LGA code", "Y", None, None, ""],
        ["Gamma Board", "", "Advisory ", "Own code", "Gamma code", None, "Y", None, "https://gamma.example"],
        ["Delta Agency", "", "advisory", "No code located", "", None, None, None, ""],
        ["Epsilon Office", "", "Advisory", "", "", None, None, None, ""],
        ["The Alpha Parish Council", "", "Council – England", "Local Government Association", "LGA code", "Y", "Y", None, ""],
    ]
    for r in rows:
        ws.append(r)
    for cell in ("E2", "E3", "E7"):
        ws[cell].hyperlink = "https://lga.example/code"
    ws["E4"].hyperlink = "https://gamma.example/code.pdf"
    wb.save(path)


def convert(tmp, *flags):
    src = tmp / "master.xlsx"
    make_master(src)
    out = tmp / ("out" + "".join(flags).replace("-", ""))
    res = subprocess.run([sys.executable, str(SCRIPT), str(src), "--out", str(out), *flags], capture_output=True, text=True)
    assert res.returncode == 0, res.stderr
    return json.loads(res.stdout), out


class MasterToDashboardTest(unittest.TestCase):
    def setUp(self):
        self._d = tempfile.TemporaryDirectory()
        self.tmp = Path(self._d.name)

    def tearDown(self):
        self._d.cleanup()

    def test_conversion(self):
        summary, out = convert(self.tmp)
        self.assertEqual(summary, {"bodies": 6, "shared": 3, "own": 1, "none": 1, "unchecked": 1, "shared_codes": 1, "out": str(out)})
        orgs = json.loads((out / "data-orgs.json").read_text())
        meta = json.loads((out / "data-meta.json").read_text())
        self.assertEqual({o[2] for o in orgs}, {"Council – England", "Advisory"})  # "Advisory " and "advisory" folded
        (uid, u), = meta["umbrellas"].items()
        self.assertEqual((u["bodies"], u["nolanLevel"], u["coc"]["url"]), (3, "all", "https://lga.example/code"))
        self.assertEqual(u["name"], "Local Government Association")  # code name only, no link text appended
        own, = meta["meta"]["ownOrgs"]
        self.assertEqual((own["name"], own["nolanLevel"], own["coc"]["url"]), ("Gamma Board", "some", "https://gamma.example/code.pdf"))
        self.assertEqual(len(meta["meta"]["checkedNone"]), 1)
        self.assertEqual(meta["meta"]["coverage"]["tocheck"], 1)
        self.assertEqual(len({o[0] for o in orgs}), 6)

    def test_register_json_contract(self):
        _, out = convert(self.tmp)
        reg = json.loads((out / "register.json").read_text())
        self.assertIs(reg["meta"]["sample"], False)
        ids = {c["id"] for c in reg["codes"]}
        self.assertTrue(all(b["codeId"] in ids for b in reg["bodies"] if b["codeId"]))
        self.assertEqual(sorted(b["status"] for b in reg["bodies"]), ["none", "own", "shared", "shared", "shared", "unchecked"])

    def test_figures(self):
        _, out = convert(self.tmp)
        fig = json.loads((out / "figures.json").read_text())
        self.assertEqual((fig["bodies"], fig["shared"], fig["own"], fig["sharedCodes"]), (6, 3, 1, 1))
        self.assertEqual(fig["nolanBodies"], {"all": 3, "some": 1, "none": 0, "unassessed": 0})

    def test_summary_only_removes_every_body_name(self):
        _, out = convert(self.tmp, "--summary-only")
        published = "".join((out / n).read_text() for n in ("data-orgs.json", "data-meta.json", "register.json"))
        for name in ("Alpha Parish", "Gamma Board", "Delta Agency", "Epsilon Office", "Gamma code", "gamma.example"):
            self.assertNotIn(name, published)
        reg = json.loads((out / "register.json").read_text())
        self.assertEqual(len(reg["bodies"]), 6)  # counts unchanged
        self.assertIn("Alpha Parish Council", (out / "register.csv").read_text())  # internal file keeps detail

    def test_no_links_removes_every_code_link(self):
        _, out = convert(self.tmp, "--no-links")
        published = "".join((out / n).read_text() for n in ("data-orgs.json", "data-meta.json", "register.json"))
        self.assertNotIn("lga.example", published)
        self.assertNotIn("gamma.example/code.pdf", published)

    def test_check_list(self):
        src = self.tmp / "master.xlsx"
        make_master(src)
        out = self.tmp / "checks"
        res = subprocess.run([sys.executable, str(CHECK), str(src), "--out", str(out)], capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, res.stderr)
        problems = [r["problem"] for r in csv.DictReader(open(out / "issues.csv", encoding="utf-8"))]
        self.assertIn("Conflicting Nolan marks", problems)
        self.assertIn("Possible duplicate", problems)  # "The Alpha Parish Council"
        self.assertIn("No code recorded", problems)
        self.assertIn("Category spelling", problems)
        self.assertTrue((out / "issues.xlsx").exists())


if __name__ == "__main__":
    unittest.main()
