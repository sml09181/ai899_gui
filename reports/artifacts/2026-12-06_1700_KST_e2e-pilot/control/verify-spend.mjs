// CT-008: verify cumulative spend = CT-007-verified raw runs + CT-008 run checkpoints (no API calls).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const prior = JSON.parse(execFileSync(process.execPath, ['ai899/control/ct007/verify-spend.mjs'], { encoding: 'utf8' }));
const files = ['ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.json'];
const runs = files.map(file => { const j = JSON.parse(readFileSync(file, 'utf8')); return { file, slurmJobId: String(j.slurmJobId), usd: j.cost.accountedSpendUsd, reportedUsd: j.cost.reportedCostUsd, requests: j.cost.requests, unknownCostAttempts: j.cost.unknownCostAttempts }; });
const ids = [...prior.jobIds, ...runs.map(r => r.slurmJobId)];
const ct008 = runs.reduce((s, r) => s + r.usd, 0);
const ledger = JSON.parse(readFileSync('ai899/outputs/api-spend-ledger.json', 'utf8'));
const ledgerTotal = ledger.historical.reduce((s, e) => s + e.usd, 0);
console.log(JSON.stringify({ priorVerifiedTotal: prior.total, ct008Runs: runs, ct008Total: Number(ct008.toFixed(11)), cumulative: Number((prior.total + ct008).toFixed(11)),
  ledgerTotal: Number(ledgerTotal.toFixed(11)), ledgerMatches: Math.abs(ledgerTotal - (prior.total + ct008)) < 1e-9, uniqueJobIds: new Set(ids).size === ids.length,
  unknownCostAttempts: prior.unknownCostAttempts + runs.reduce((s, r) => s + r.unknownCostAttempts, 0) }, null, 1));
