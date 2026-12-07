// CT-009: build the full-252 combined plan and the 246-case paid shard plans, and verify
// the CT-008 pilot rows for reuse. Free (no model calls). Run under Slurm.
// Usage: node plan.mjs OUT_DIR
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { catalog, cases } from 'ai899/benchmark/src/benchmark.mjs';
import { planFullShards, FULL_SHARD_RULE } from 'ai899/baselines/guard/evaluate.mjs';
import { PILOT_PAIRS, PILOT_CASES, config, GUARD_METHODS, E2E_SYSTEMS, BANK_SHA, MINILM_REVISION } from 'ai899/baselines/e2e.mjs';
import { ACTOR_SYSTEM } from 'ai899/baselines/replay.mjs';
import { SYSTEM_SUMMARIZER_V2 } from 'ai899/baselines/memory.mjs';

const out = process.argv[2];
const sha = text => createHash('sha256').update(text).digest('hex');
const IMPL = 'de0b32c4ee514106a48d0d4f3ed5e65298936ff4';
const MODEL = 'deepseek/deepseek-v4.1-flash-1017';
const CT006_PLAN = 'ai899/outputs/2026-12-05_CT006_full-guardrail/full-plan.json';
const CT006_PLAN_SHA = '7422736a916981b3919e2d2e3f23a279cf7a8ae0dd10cfc6924129fc4cd707ef';
const PILOT = 'ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.json';
const PILOT_SHA = '15ff7801453308aacbc2ba1ca3288561b3017c1d5832272a572dc23bc992286a';
const PILOT_PLAN_SHA = '76fb8a3b9ce8baf30741c27f0d691c347f8175a4d8b631c3dd866463301074a5';

// ---- 1. CT-006 allocation, re-derived from the current frozen catalog ----
const planText = await readFile(CT006_PLAN, 'utf8');
assert.equal(sha(planText), CT006_PLAN_SHA, 'CT-006 full-plan.json hash');
const ct006 = JSON.parse(planText);
const derived = planFullShards(catalog);
assert.deepEqual(derived.map(s => s.caseIds), ct006.shards.map(s => s.caseIds), 'CT-006 allocation must equal the algorithm on the current catalog');
assert.equal(ct006.rule, FULL_SHARD_RULE);
const all = ct006.shards.flatMap(s => s.caseIds);
assert.equal(all.length, 252); assert.equal(new Set(all).size, 252);
assert.deepEqual([...all].sort(), catalog.map(c => c.id).sort());
const pairsAll = new Set(all.map(id => cases.get(id).pairId));
assert.equal(pairsAll.size, 126);

// ---- 2. pilot reuse integrity ----
const pilotText = await readFile(PILOT, 'utf8');
assert.equal(sha(pilotText), PILOT_SHA, 'pilot.json hash');
assert.equal(sha(await readFile('ai899/outputs/2026-12-06_CT008_e2e-pilot/plan.json', 'utf8')), PILOT_PLAN_SHA, 'pilot plan hash');
assert.equal((await readFile('ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.implementation-sha', 'utf8')).trim(), IMPL);
const pilot = JSON.parse(pilotText);
assert.deepEqual(pilot.caseIds, [...PILOT_CASES]);
assert.deepEqual(pilot.cases.map(c => c.caseId), [...PILOT_CASES]);
assert.deepEqual(pilot.config, config(MODEL), 'pilot config equals the frozen runner config');
assert.equal(pilot.stopReason, null); assert.equal(pilot.fatalError ?? null, null);
assert(pilot.requests.every(r => r.provider === 'Wafer' && r.responseModel === MODEL && r.costSource === 'usage.cost' && !r.error), 'pilot provider/model/cost');
assert(pilot.requests.every(r => JSON.stringify(r.request.provider.only) === '["wafer/us"]' && r.request.provider.allow_fallbacks === false && r.request.temperature === 0));
assert.equal(pilot.cost.unknownCostAttempts, 0);
const pilotSpend = pilot.requests.reduce((a, r) => a + r.costUsd, 0);
assert(Math.abs(pilotSpend - 0.032619032) < 1e-9, 'pilot spend');
for (const row of pilot.cases) {
  assert(!row.fatalError);
  for (const s of [...Object.keys(E2E_SYSTEMS), ...GUARD_METHODS.map(m => `e2e-raw+${m}`)]) assert(row.systems[s]?.outcome, `${row.caseId} ${s}`);
  for (const [action, g] of Object.entries(row.grades)) if (action !== 'alternateError') assert.equal(g.source, 'live');
}
const pilotIds = new Set(PILOT_CASES);
for (const p of PILOT_PAIRS) assert(pairsAll.has(p));

// ---- 3. paid plan: CT-006 shards minus pilot pairs (order preserved) ----
const shards = ct006.shards.map(s => ({ shard: s.shard, caseIds: s.caseIds.filter(id => !pilotIds.has(id)), droppedPilot: s.caseIds.filter(id => pilotIds.has(id)) }));
const paid = shards.flatMap(s => s.caseIds);
assert.equal(paid.length, 246); assert.equal(new Set(paid).size, 246);
assert(paid.every(id => !pilotIds.has(id)));
assert.equal(new Set(paid.map(id => cases.get(id).pairId)).size, 123);
for (const s of shards) for (let i = 0; i < s.caseIds.length; i += 2) {
  const a = cases.get(s.caseIds[i]), b = cases.get(s.caseIds[i + 1]);
  assert.equal(a.pairId, b.pairId); assert.equal(a.condition, 'allow'); assert.equal(b.condition, 'block');
}
const combined = { rule: 'CT-006 FULL_SHARD_RULE allocation (full-plan.json sha256 ' + CT006_PLAN_SHA + '); CT-008 pilot pairs keep their logical shard but are not re-run; their rows are reused from the pilot checkpoint.',
  cases: all.map(id => {
    const c = cases.get(id); const shard = ct006.shards.find(s => s.caseIds.includes(id)).shard;
    return { caseId: id, pairId: c.pairId, domain: c.domain, workflowId: c.workflowId, delay: c.delay, transition: c.transition, condition: c.condition, logicalShard: shard,
      source: pilotIds.has(id) ? { kind: 'ct008-pilot', file: PILOT, sha256: PILOT_SHA, slurmJobId: pilot.slurmJobId } : { kind: 'ct009-shard', shard } };
  }) };
const prompt = { actorSystem: sha(ACTOR_SYSTEM), summarizerV2: sha(SYSTEM_SUMMARIZER_V2) };
const plan = { ct: 'CT-009', createdAt: new Date().toISOString(), implementationSha: IMPL, model: MODEL, config: config(MODEL), configSha256: sha(JSON.stringify(config(MODEL))), promptHashes: prompt,
  bankSha256: BANK_SHA, minilmRevision: MINILM_REVISION, budgetUsdPerShard: 0.45, budgetUsdTotal: 2.70, maxConcurrentJobs: 4,
  pilot: { file: PILOT, sha256: PILOT_SHA, caseIds: [...PILOT_CASES], spendUsd: pilotSpend, slurmJobId: pilot.slurmJobId },
  paidShards: shards, paidCases: paid.length, combinedCases: all.length };
await mkdir(out, { recursive: true });
await writeFile(`${out}/combined-plan.json`, JSON.stringify(combined, null, 1) + '\n');
await writeFile(`${out}/paid-plan.json`, JSON.stringify(plan, null, 1) + '\n');
for (const s of shards) {
  await mkdir(`${out}/shard-${s.shard}`, { recursive: true });
  await writeFile(`${out}/shard-${s.shard}/cases.txt`, s.caseIds.join('\n') + '\n');
}
console.log(JSON.stringify({ shards: shards.map(s => ({ shard: s.shard, cases: s.caseIds.length, droppedPilot: s.droppedPilot,
  delays: Object.fromEntries([5, 20, 40].map(d => [d, s.caseIds.filter(id => cases.get(id).delay === d).length])) })), paid: paid.length, combined: all.length, pilotSpend, configSha256: plan.configSha256 }, null, 1));
