#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct009-plan
#SBATCH --cpus-per-task=1
#SBATCH --mem=3G
#SBATCH --time=00:10:00
#SBATCH --output=ai899/control/ct009/plan-%j.log
# Free: full plan + pilot reuse integrity checks (no model calls).
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
project=ai899
out=$project/outputs/2026-12-06_CT009_full-e2e
test ! -e "$out/paid-plan.json"
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/benchmark" status --porcelain)"
test -z "$(git -C "$project/baselines" status --porcelain)"
test "$(git -C "$project/baselines" rev-parse HEAD)" = de0b32c4ee514106a48d0d4f3ed5e65298936ff4
node ai899/control/ct009/plan.mjs "$out"
git -C "$project/baselines" rev-parse HEAD > "$out/plan.implementation-sha"
sha256sum "$out/paid-plan.json" "$out/combined-plan.json"
