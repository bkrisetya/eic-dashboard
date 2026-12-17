#!/usr/bin/env bash
# One-time setup on a fresh clone: Python environment and the web app's packages.
#
#   scripts/setup.sh
#
# Needs: Python 3.11+, Node.js 22 (see .nvmrc) and Bun 1.3 (see web/package.json
# "packageManager"). Versions of every package are pinned: requirements.txt for
# Python, web/bun.lock for the web app. After setup nothing needs the network
# except the optional link check and publishing.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
need() { command -v "$1" >/dev/null || { echo "missing: $1 ($2)"; exit 1; }; }
need python3 "https://www.python.org/downloads/"
need node "https://nodejs.org/ (version in .nvmrc)"
need bun "https://bun.sh/ (curl -fsSL https://bun.sh/install | bash)"
python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else "Python 3.11 or newer is needed")'
[ -d "$ROOT/.venv" ] || python3 -m venv "$ROOT/.venv"
"$ROOT/.venv/bin/python" -m pip install -q --upgrade pip
"$ROOT/.venv/bin/python" -m pip install -q -r "$ROOT/requirements.txt"
(cd "$ROOT/web" && bun install --frozen-lockfile)
echo "Setup done. Python $("$ROOT/.venv/bin/python" --version | cut -d' ' -f2), Node $(node --version), Bun $(bun --version)."
echo "Next: .venv/bin/python scripts/release.py data/master/LATEST.xlsx (or examples/sample-master.xlsx) --design simple --links on --bodies on"
