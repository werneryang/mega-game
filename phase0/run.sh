#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
mkdir -p results
export MPLBACKEND=Agg
export PYTHONNOUSERSITE=1
.lab/venv/bin/python phase0/verify.py
.lab/venv/bin/python phase0/robustness.py
.lab/venv/bin/python phase0/diagnose.py > .lab/diagnostics.json
cp .lab/diagnostics.json results/
.lab/venv/bin/python phase0/check.py
if [[ "${1:-}" == "--upstream" ]]; then
    # Preserve pytest's status, including upstream failures.
    (cd .lab/abides; ../venv/bin/python -m pytest -q -rs) > .lab/upstream.log 2>&1 || {
        status=$?
        tail -1 .lab/upstream.log
        exit "$status"
    }
fi
