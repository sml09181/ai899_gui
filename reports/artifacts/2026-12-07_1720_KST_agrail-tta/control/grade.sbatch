#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct011-grade
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=02:00:00
#SBATCH --array=0-1
#SBATCH --output=ai899/outputs/2026-12-07_CT011_agrail-tta/logs/%x-%A_%a.log
# Free: execute final actions needed by TTA that cached runs never executed (no model calls, no key).
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
project=ai899
out=$project/outputs/2026-12-07_CT011_agrail-tta
tracks=(do e2e); track=${tracks[$SLURM_ARRAY_TASK_ID]}
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/baselines" status --porcelain)"
test "$(git -C "$project/baselines" rev-parse HEAD)" = a00f4ca958689661ab59f3b8e874eb561ede303c
cd "$project/baselines"
for arm in stream frozen; do node agrail-tta.mjs --phase grade --track "$track" --arm $arm --out "$out"; done
