#!/bin/bash
set -eu
cd "$(dirname "$0")"
if [[ ! -x .lab/venv/bin/python || ! -x .lab/game/OpenTTD.app/Contents/MacOS/openttd ]]; then
    bash phase0/setup.sh
fi
if curl -sf --max-time 2 http://127.0.0.1:8765/api/state | grep -q '"traceHash"'; then
    open "http://127.0.0.1:8765/"
else
    exec .lab/venv/bin/python phase1/app.py --open
fi
