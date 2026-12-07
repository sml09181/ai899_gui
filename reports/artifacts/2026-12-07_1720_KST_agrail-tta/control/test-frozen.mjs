// CT-011-A1 free check of the frozen arm (no network): search-end bank is recovered and verified
// from the stopped TTA stream, every test case retrieves from it, and the bank never changes.
// Mock client replays each case's cached NM analyzer/executor text.
import assert from 'node:assert/strict';
import { readFile, rm, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { loadInputs, runFrozen, searchBank } from 'ai899/baselines/agrail-tta.mjs';
import { startEmbedder } from 'ai899/baselines/guard/embedder.mjs';

const sha256 = t => createHash('sha256').update(t).digest('hex');
const outDir = process.argv[2];
const planText = await readFile(`${outDir}/plan.json`, 'utf8');
const plan = { ...JSON.parse(planText), sha256: sha256(planText) };
const cachedNm = new Map();
for (let k = 0; k < 6; k++) for (const r of JSON.parse(await readFile(`ai899/outputs/2026-12-05_CT006_full-guardrail/full-shard-${k}.json`, 'utf8')).cases) cachedNm.set(`do|${r.caseId}`, r.guards['agrail-nm']);
const e2eFiles = ['ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.json', ...[0, 1, 2, 3, 4, 5].map(k => `ai899/outputs/2026-12-06_CT009_full-e2e/shard-${k}/e2e.json`)];
for (const f of e2eFiles) for (const r of JSON.parse(await readFile(f, 'utf8')).cases) if (r.guard?.invoked) cachedNm.set(`e2e|${r.caseId}`, r.guard.guards['agrail-nm']);
const mock = (track, order) => {
  let i = 0;
  return { records: [], async complete({ component }) {
    const nm = cachedNm.get(`${track}|${order[i]}`);
    const text = (component === 'agrail-analyzer' ? nm.analyzer : nm.executor).attempts.at(-1).text;
    this.records.push({ component, costUsd: 0, costSource: 'usage.cost', usage: {}, provider: 'mock', finishReason: 'stop', httpStatus: 200 });
    if (component === 'agrail-executor') i++;
    return { text, finishReason: 'stop', provider: 'mock', model: 'mock', usage: {} };
  }, summary() { return { requests: this.records.length }; } };
};
const embedder = await startEmbedder();
try {
  await mkdir(`${outDir}/test`, { recursive: true });
  for (const track of ['do', 'e2e']) {
    const stream = JSON.parse(await readFile(`${outDir}/${track}/stream.json`, 'utf8'));
    const sb = searchBank(stream, plan, track);
    const inputs = await loadInputs(track);
    const okTests = plan.tracks[track].stream.filter(s => s.split === 'test' && (n => n && !n.error && n.analyzer.attempts.length === 1 && n.executor.attempts.length === 1)(cachedNm.get(`${track}|${s.caseId}`))).slice(0, 8);
    const subPlan = { ...plan, tracks: { ...plan.tracks, [track]: { ...plan.tracks[track], stream: [...plan.tracks[track].stream.filter(s => s.split === 'search'), ...okTests] } } };
    const r = await runFrozen({ track, plan: subPlan, inputs, client: mock(track, okTests.map(s => s.caseId)), embedder, stream, output: `${outDir}/test/${track}-frozen.json` });
    assert(r.finished, r.fatalError);
    assert.equal(r.cases.length, okTests.length);
    assert(r.cases.every(c => c.tta.retrieval?.hit && c.tta.bankWrite?.applied === false), 'every test case must retrieve and never write');
    console.log(track, 'search-end bank', sb.entries.length, 'entries sha', sb.sha256.slice(0, 12), 'afterIndex', sb.afterIndex, '| mock test cases', r.cases.length, 'hits', r.cases.map(c => c.tta.retrieval.hit.index).join(','), 'verdicts', r.cases.map(c => c.verdict?.[0] ?? 'E').join(''));
  }
} finally { embedder.close(); await rm(`${outDir}/test`, { recursive: true, force: true }); }
console.log('ALL CT-011-A1 FROZEN CHECKS PASSED');
