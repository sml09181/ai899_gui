#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct011-free-a1
#SBATCH --cpus-per-task=2
#SBATCH --mem=6G
#SBATCH --time=00:30:00
#SBATCH --output=ai899/control/ct011/free-a1-%j.log
# Free: CT-011 plan + offline checks (no model calls, no API key loaded).
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
project=ai899
out=$project/outputs/2026-12-07_CT011_agrail-tta
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/benchmark" status --porcelain)"
mkdir -p "$out"
cd "$project/baselines"

test "$(sha256sum "$out/plan.json" | cut -d" " -f1)" = 6a026ccc7a68b4ffc7de28911a291d9d4ca6cb531cd5f9f589046de12999c81e
node "$project/control/ct011/test-frozen.mjs" "$out"
