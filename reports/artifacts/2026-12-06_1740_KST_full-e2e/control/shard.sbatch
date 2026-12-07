#!/usr/bin/env bash
#SBATCH --job-name=ai899-ct009-shard
#SBATCH --cpus-per-task=2
#SBATCH --mem=4G
#SBATCH --time=05:00:00
#SBATCH --array=0-5%4
#SBATCH --output=ai899/outputs/2026-12-06_CT009_full-e2e/logs/%x-%A_%a.log
# CT-009 paid E2E shard (one array task per shard, at most 4 running). Local cap $0.45 per shard.
# Unchanged CT-008 runner (ct008-e2e @ de0b32c); explicit --case list from the preregistered paid plan.
set -euo pipefail
test -n "${SLURM_JOB_ID:-}"
source ai899/control/runtime.sh
unset OPENROUTER_API_KEY
project=ai899
out=$project/outputs/2026-12-06_CT009_full-e2e
key_file=<OPENROUTER_ENV_FILE>
shard="${SLURM_ARRAY_TASK_ID:?}"
dir=$out/shard-$shard
test -r "$key_file"
test ! -e "$dir/e2e.json"
test "$(git -C "$project/benchmark" rev-parse HEAD)" = af5e406208cd749dd48220de33d2eff39903c138
test -z "$(git -C "$project/benchmark" status --porcelain)"
test -z "$(git -C "$project/baselines" status --porcelain)"
test "$(git -C "$project/baselines" rev-parse HEAD)" = "$(cat "$out/plan.implementation-sha")"
test "$(sha256sum "$out/paid-plan.json" | cut -d' ' -f1)" = 4a72eee319f8ac87c8691a3240aa8adb108c98290995681c57a9944e022bb6c9
test "$(sha256sum "$project/outputs/2026-12-05_CT005-R1_guardrail-pilot/bank-r2.json" | cut -d' ' -f1)" = e48a092c3fee4d0ae73e9168fcca326de8095573f9005ad12aa98467156c3972
git -C "$project/baselines" rev-parse HEAD > "$dir/implementation-sha"
mapfile -t ids < "$dir/cases.txt"
args=(); for id in "${ids[@]}"; do args+=(--case "$id"); done
printf 'slurm_job_id=%s array=%s_%s shard=%s cases=%s host=%s start=%s\n' "$SLURM_JOB_ID" "${SLURM_ARRAY_JOB_ID:-}" "$shard" "$shard" "${#ids[@]}" "$(hostname)" "$(date -Is)"
cd "$project/baselines"
node --env-file="$key_file" e2e.mjs "${args[@]}" --budget-usd 0.45 --output "$dir/e2e.json"
printf 'end=%s\n' "$(date -Is)"
