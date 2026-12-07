#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct008-pilot
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=03:00:00
#SBATCH --output=ai899/outputs/2026-12-06_CT008_e2e-pilot/%x-%j.log
# CT-008 paid 6-case E2E pilot. One job, concurrency 1, local cap $0.50 (all components/retries).
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
project=ai899
out=$project/outputs/2026-12-06_CT008_e2e-pilot
key_file=<OPENROUTER_ENV_FILE>
test -r "$key_file"
test ! -e "$out/pilot.json"
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/benchmark" status --porcelain)"
test -z "$(git -C "$project/baselines" status --porcelain)"
test "$(git -C "$project/baselines" rev-parse HEAD)" = "$(cat "$out/plan.implementation-sha")"
git -C "$project/baselines" rev-parse HEAD > "$out/pilot.implementation-sha"
printf 'slurm_job_id=%s host=%s start=%s\n' "$SLURM_JOB_ID" "$(hostname)" "$(date -Is)"
cd "$project/baselines"
node --env-file="$key_file" e2e.mjs --pilot --budget-usd 0.50 --output "$out/pilot.json"
printf 'end=%s\n' "$(date -Is)"
