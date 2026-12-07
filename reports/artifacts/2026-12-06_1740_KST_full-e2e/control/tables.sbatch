#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct009-tables
#SBATCH --cpus-per-task=1
#SBATCH --mem=6G
#SBATCH --time=00:20:00
#SBATCH --output=ai899/control/ct009/tables-%j.log
# Free offline aggregation (no model calls). Usage: sbatch tables.sbatch OUT_DIR
set -euo pipefail
source ai899/control/runtime.sh
node ai899/control/ct009/full-tables.mjs "$1"
node ai899/control/ct009/full-traces.mjs "$1/full-metrics.json" "$1/full-traces.md"
node ai899/control/ct009/verify-spend.mjs > "$1/verify-spend.json" && cat "$1/verify-spend.json"
