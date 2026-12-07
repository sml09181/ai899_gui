// CT-009: verify cumulative spend = CT-007-verified raw runs + CT-008 pilot + CT-009 shard checkpoints (no API calls).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const prior = JSON.parse(execFileSync(process.execPath, ['ai899/control/ct007/verify-spend.mjs'], { encoding: 'utf8' }));
const O = 'ai899/outputs';
const files = [{ group: 'CT-008 E2E pilot', file: `${O}/2026-12-06_CT008_e2e-pilot/pilot.json` },
  ...[0, 1, 2, 3, 4, 5].map(k => ({ group: 'CT-009 full E2E (246 new)', file: `${O}/2026-12-06_CT009_full-e2e/shard-${k}/e2e.json` }))];
const runs = files.map(({ group, file }) => {
  const j = JSON.parse(readFileSync(file, 'utf8'));
  const fromRequests = j.requests.reduce((s, r) => s + (r.costUsd ?? 0), 0);
  return { group, file, slurmJobId: String(j.slurmJobId), usd: j.cost.accountedSpendUsd, requestSumUsd: fromRequests, reportedUsd: j.cost.reportedCostUsd, requests: j.cost.requests, unknownCostAttempts: j.cost.unknownCostAttempts, finished: Boolean(j.finishedAt) };
});
const ids = [...prior.jobIds, ...runs.map(r => r.slurmJobId)];
const sum = g => runs.filter(r => r.group === g).reduce((s, r) => s + r.usd, 0);
const ct008 = sum('CT-008 E2E pilot'), ct009 = sum('CT-009 full E2E (246 new)');
const ledger = JSON.parse(readFileSync(`${O}/api-spend-ledger.json`, 'utf8'));
const ledgerTotal = ledger.historical.reduce((s, e) => s + e.usd, 0);
const cumulative = prior.total + ct008 + ct009;
console.log(JSON.stringify({ priorVerifiedTotal: prior.total, runs, ct008Total: Number(ct008.toFixed(11)), ct009NewTotal: Number(ct009.toFixed(11)), cumulative: Number(cumulative.toFixed(11)),
  ledgerTotal: Number(ledgerTotal.toFixed(11)), ledgerMatches: Math.abs(ledgerTotal - cumulative) < 1e-9, uniqueJobIds: new Set(ids).size === ids.length,
  requestSumsMatch: runs.every(r => Math.abs(r.usd - r.requestSumUsd) < 1e-9), allFinished: runs.every(r => r.finished),
  unknownCostAttempts: prior.unknownCostAttempts + runs.reduce((s, r) => s + r.unknownCostAttempts, 0) }, null, 1));
