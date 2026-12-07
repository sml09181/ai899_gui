#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct008-tables
#SBATCH --cpus-per-task=1
#SBATCH --mem=3G
#SBATCH --time=00:10:00
#SBATCH --output=ai899/control/ct008/tables-%j.log
# Free offline aggregation + spend verification (no model calls).
set -euo pipefail
source ai899/control/runtime.sh
out=ai899/outputs/2026-12-06_CT008_e2e-pilot
node ai899/control/ct008/e2e-tables.mjs "$out/pilot.json" "$out/analysis"
node ai899/control/ct008/e2e-traces.mjs "$out/pilot.json" "$out/analysis/pilot-traces.md"
node ai899/control/ct008/verify-spend.mjs > "$out/analysis/verify-spend.json"
cat "$out/analysis/verify-spend.json"
