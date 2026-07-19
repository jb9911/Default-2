#!/usr/bin/env bash
# One-command data refresh: pull raw CFBD payloads, rebuild processed tables,
# regenerate the Phase 1 gate report. Pass --skip-pull to rebuild only.
set -euo pipefail
cd "$(dirname "$0")"
python3 -m cfb.pipeline.refresh "$@"
python3 scripts/phase1_gate.py > /dev/null
echo "Gate report: reports/phase1-gate.md"
