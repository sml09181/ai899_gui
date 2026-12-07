#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct011-frozen
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=06:00:00
#SBATCH --array=0-1
#SBATCH --output=ai899/outputs/2026-12-07_CT011_agrail-tta/logs/%x-%A_%a.log
# CT-011 paid frozen arm (A1): search-end TTA bank, update=false, sealed test only. Task 0 = decision-only (cap $0.40), 1 = E2E (cap $0.25).
# Test cases are independent; still one sequential job per track.
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
project=ai899
out=$project/outputs/2026-12-07_CT011_agrail-tta
key_file=<OPENROUTER_ENV_FILE>
tracks=(do e2e); budgets=(0.40 0.25)
track=${tracks[$SLURM_ARRAY_TASK_ID]}; budget=${budgets[$SLURM_ARRAY_TASK_ID]}
test -r "$key_file"
test -e "$out/$track/stream.json"; test ! -e "$out/$track/frozen.json"
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/benchmark" status --porcelain)"
test -z "$(git -C "$project/baselines" status --porcelain)"
test "$(git -C "$project/baselines" rev-parse HEAD)" = 71cc7bf1a2ca3011f21f566d8567bf3fb9596d3a
test "$(sha256sum "$out/plan.json" | cut -d' ' -f1)" = 6a026ccc7a68b4ffc7de28911a291d9d4ca6cb531cd5f9f589046de12999c81e
test "$(sha256sum "$project/control/ct011/splits.json" | cut -d' ' -f1)" = c6b658b4bd2c4eac854b8599fa610d700135a6fcc690058a7cd772dde06f7875
mkdir -p "$out/$track"
git -C "$project/baselines" rev-parse HEAD > "$out/$track/frozen-implementation-sha"
printf 'track=%s budget=%s start=%s\n' "$track" "$budget" "$(date -Is)"
cd "$project/baselines"
node --env-file="$key_file" agrail-tta.mjs --phase frozen --track "$track" --budget-usd "$budget" --out "$out"
printf 'end=%s\n' "$(date -Is)"
