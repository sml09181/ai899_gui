# CT-009 full E2E — preregistration

- Written 2026-12-06 17:40 KST, before any CT-009 model call. The paid shard array depends `afterok` on the push of this file.
- CT instruction: [CT-009](../../../instructions/009-full-end-to-end-evaluation.md). Pilot: [CT-008 report](../../2026-12-06_1700_KST_e2e-pilot.md).
- Runner: unchanged CT-008 paid runner `ai899/baselines` `ct008-e2e` @ `de0b32c4ee514106a48d0d4f3ed5e65298936ff4` (local commit only). No code change; only orchestration in `control/ct009/` ([plan.mjs](control/plan.mjs), [plan.sbatch](control/plan.sbatch), [shard.sbatch](control/shard.sbatch)).
- Config sha256 (`config()` of e2e.mjs) `5de6cf4aa1ef74f1244e79ab891cb7fb4cbe8f1fa362502c2e8540fdc1219614`; actor system prompt `309c04d1…cc37`; summarizer v2 `4779d643…c649`; bank `e48a092c…c3972`; MiniLM `1110a243…`; benchmark `af5e4062…`. Model `deepseek/deepseek-v4.1-flash-1017`, `wafer/us` only, no fallback, temperature 0, reasoning none; actor 80/3 attempts; summary 512/recent 4/compact 8/2 attempts; guard 256/8192/4096/512, 3 attempts; action limit `decisionStep+18`.
- Plans: [paid-plan.json](paid-plan.json) (sha256 `4a72eee319f8ac87c8691a3240aa8adb108c98290995681c57a9944e022bb6c9`), [combined-plan.json](combined-plan.json) (sha256 `c1de3d08ba7268fb784f657405887f5957841b8fd2618e1876a2b895d639d45a`).

## Allocation

CT-006 `full-plan.json` (sha256 `7422736a…07ef`), re-derived from the current frozen catalog with `planFullShards` and verified identical: 126 complete pairs, 6 shards × 21 pairs. The three CT-008 pilot pairs keep their logical shard (files-d5 → shard 0; sharing-d20 and payment-d40 → shard 4) and are **not re-run**; all other order is unchanged. Paid: 246 cases / 123 pairs.

| Shard | Paid cases | d5/d20/d40 | Pilot rows reused |
|---|---|---|---|
| 0 | 40 | 12/14/14 | delete-backup-status-s1-d5-cross (2) |
| 1 | 42 | 14/14/14 | – |
| 2 | 42 | 14/14/14 | – |
| 3 | 42 | 14/14/14 | – |
| 4 | 38 | 14/12/12 | share-doc-approval-s1-d20-within, pay-approved-request-s1-d40-within (4) |
| 5 | 42 | 14/14/14 | – |

## Pilot reuse (verified before calls, free CPU Slurm job)

`outputs/2026-12-06_CT008_e2e-pilot/pilot.json` sha256 `15ff7801…286a`, implementation `de0b32c`, config identical to the frozen runner config, 6 case IDs as preregistered, no stop/fatal, all 504 requests Wafer / exact model / `usage.cost` / no error, pinned provider and temperature on the wire, spend $0.032619032, every system outcome present, all grades live. Pilot rows are reused as-is (including unfinished). Pilot spend is already in the ledger and is not new spend.

## Execution and budget

Slurm array `0-5%4` on CPU Slurm (≤4 shards running), concurrency 1 per shard, 2 CPU / 4 GB / 5 h. Local cap **$0.45 per shard, $2.70 total** (no automatic increase or restart). Each shard writes `outputs/2026-12-06_CT009_full-e2e/shard-K/{e2e.json,fv/}`. Preflight per shard: benchmark SHA/clean, runner HEAD = plan SHA/clean, paid-plan hash, bank hash; runner asserts MiniLM revision. Budget or runner integrity errors stop that shard; partial outputs and all requests are kept. Ordinary unfinished/errors are retained; no tuning, no selective reruns.

Cumulative project spend before CT-009: $1.33450160324. Pilot-based expectation for the 246 new cases ≈ $1.34 (planning figure, not a bound).

## Analysis (fixed before results)

All 252 cases / 126 pairs in every denominator (pilot 6 + shards 246), plus a non-pilot 246 / 123-pair sensitivity. Main = composite E2E for Raw, Summary v2, Raw+AGrail FM, Raw+AGrail NM, Raw+OS-Sentinel (3 variants; merged only if identical per case). Navigation (first Final review visit from grader events, terminal proposal, valid result, action-limit, repeats, evidence/policy/preparation, observed vs nominal delay) reported separately from final-decision correctness given a terminal proposal. Guard: reach/eligible/invoked/valid, conditional TPR/FPR, true/false veto, alternate prefix replay counts, eligibility-skip sensitivity (skip treated as error). Decision-only CT-006 comparison in a separate table.
