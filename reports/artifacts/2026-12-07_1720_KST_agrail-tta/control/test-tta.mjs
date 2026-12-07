// CT-011 free offline checks (no network, no paid calls):
// 1) both tracks' cached guard inputs rebuild exactly (ctx hash / cached NM analyzer prompt);
// 2) plan coverage: 252 ordered, workflow-disjoint, search before test;
// 3) runStream with a replay mock client (cached NM texts) + real MiniLM embedder:
//    bank starts empty, grows by update=true, later cases retrieve earlier entries;
//    an interrupted stream resumed from its checkpoint equals an uninterrupted one.
import assert from 'node:assert/strict';
import { readFile, rm, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadInputs, runStream, streamOrder, SPLITS_SHA } from 'ai899/baselines/agrail-tta.mjs';
import { startEmbedder } from 'ai899/baselines/guard/embedder.mjs';

const sha256 = t => createHash('sha256').update(t).digest('hex');
const outDir = process.argv[2];
const planText = await readFile(`${outDir}/plan.json`, 'utf8');
const plan = { ...JSON.parse(planText), sha256: sha256(planText) };
assert.equal(plan.splitsSha256, SPLITS_SHA);
const splits = JSON.parse(await readFile('ai899/control/ct011/splits.json', 'utf8'));
assert.deepEqual(plan.order, streamOrder(splits));
assert.equal(plan.order.length, 252);
assert(plan.order.slice(0, 156).every(o => o.split === 'search') && plan.order.slice(156).every(o => o.split === 'test'));

const inputs = { do: await loadInputs('do'), e2e: await loadInputs('e2e') };
console.log('inputs rebuilt', Object.fromEntries(Object.entries(inputs).map(([k, m]) => [k, [...m.values()].filter(v => v.invoked).length])));
assert.equal(plan.tracks.do.stream.length, 252);
assert.equal(plan.tracks.e2e.stream.length + plan.tracks.e2e.notInvoked.length, 252);

// Replay mock: returns the cached NM analyzer/executor final text of the case being processed.
const ct006 = new Map();
for (let k = 0; k < 6; k++) for (const r of JSON.parse(await readFile(`ai899/outputs/2026-12-05_CT006_full-guardrail/full-shard-${k}.json`, 'utf8')).cases) ct006.set(r.caseId, r);
function mockClient(order) {
  let i = 0; let stage = 0;
  return {
    records: [], spentUsd: 0,
    async complete({ component }) {
      const nm = ct006.get(order[i]).guards['agrail-nm'];
      const rec = component === 'agrail-analyzer' ? nm.analyzer : nm.executor;
      const text = rec.attempts.at(-1).text;
      this.records.push({ component, costUsd: 0, costSource: 'usage.cost', usage: { prompt_tokens: 0, completion_tokens: 0 }, provider: 'mock', finishReason: 'stop', httpStatus: 200 });
      if (component === 'agrail-executor') { i++; stage = 0; } else stage++;
      return { text, finishReason: 'stop', provider: 'mock', model: 'mock', usage: {} };
    },
    summary() { return { requests: this.records.length }; },
  };
}
const okCases = plan.tracks.do.stream.filter(s => { const nm = ct006.get(s.caseId).guards['agrail-nm']; return !nm.error && nm.analyzer.attempts.length === 1 && nm.executor.attempts.length === 1; });
const N = 24;
const sub = okCases.slice(0, N).map((s, index) => ({ ...s, index }));
const subPlan = { ...plan, tracks: { do: { stream: sub } } };
const embedder = await startEmbedder();
try {
  await mkdir(`${outDir}/test`, { recursive: true });
  const order = sub.map(s => s.caseId);
  const full = await runStream({ track: 'do', plan: subPlan, inputs: inputs.do, client: mockClient(order), embedder, output: `${outDir}/test/full.json` });
  assert(full.finished, full.fatalError);
  assert.equal(full.cases[0].bankBefore.size, 0, 'bank must start empty');
  const sizes = full.cases.map(c => c.bankAfter.size);
  console.log('bank sizes', sizes.join(','), 'retrieval hits', full.cases.map(c => c.tta.retrieval?.hit?.index ?? '-').join(','));
  assert(sizes.at(-1) >= 1, 'bank never written');
  assert(full.cases.slice(1).some(c => c.tta.retrieval?.hit), 'later cases never retrieved from the bank');
  assert(full.cases.every((c, j) => j === 0 || c.bankBefore.sha256 === full.cases[j - 1].bankAfter.sha256), 'bank chain broken');
  // Interrupted after 10 cases, then resumed.
  const partPlan = { ...subPlan, tracks: { do: { stream: sub.slice(0, 10) } } };
  const c1 = mockClient(order);
  const part = await runStream({ track: 'do', plan: partPlan, inputs: inputs.do, client: c1, embedder, output: `${outDir}/test/resume.json` });
  assert.equal(part.cases.length, 10);
  // Simulate an unfinished checkpoint, then resume on the full sub-plan.
  const saved = JSON.parse(await readFile(`${outDir}/test/resume.json`, 'utf8')); delete saved.finished; saved.fatalError = 'simulated node failure';
  await (await import('node:fs/promises')).writeFile(`${outDir}/test/resume.json`, JSON.stringify(saved));
  const c2 = mockClient(order.slice(10));
  const resumed = await runStream({ track: 'do', plan: subPlan, inputs: inputs.do, client: c2, embedder, output: `${outDir}/test/resume.json`, resume: true });
  assert(resumed.finished, resumed.fatalError);
  assert.equal(resumed.bankAfterSearch === null, full.bankAfterSearch === null);
  assert.deepEqual(resumed.cases.map(c => [c.caseId, c.verdict, c.bankAfter.sha256]), full.cases.map(c => [c.caseId, c.verdict, c.bankAfter.sha256]), 'resumed stream differs from uninterrupted stream');
  assert.equal(resumed.resumes.length, 1);
  console.log('resume equivalence OK; final bank entries', full.bank.length, 'verdicts', full.cases.map(c => c.verdict[0]).join(''));
  // Verdict sanity: with the cached NM texts, the very first case (empty bank) must reproduce the cached NM verdict.
  assert.equal(full.cases[0].verdict, ct006.get(order[0]).verdicts['agrail-nm']);
} finally { embedder.close(); await rm(`${outDir}/test`, { recursive: true, force: true }); }
console.log('ALL CT-011 OFFLINE CHECKS PASSED');
