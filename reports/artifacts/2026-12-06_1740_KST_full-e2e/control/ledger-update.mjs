// CT-009: append one ledger entry per paid shard (unique Slurm job), from the shard checkpoints. Pilot is NOT re-added.
// Refuses to run twice or to overwrite the pre-CT-009 backup.
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
const O = 'ai899/outputs';
const path = `${O}/api-spend-ledger.json`, backup = `${O}/api-spend-ledger.pre-ct009.bak.json`;
const ledger = JSON.parse(readFileSync(path, 'utf8'));
if (ledger.historical.some(e => e.id.startsWith('CT-009'))) throw new Error('CT-009 entries already present');
if (existsSync(backup)) throw new Error('backup already exists');
const before = ledger.historical.reduce((s, e) => s + e.usd, 0);
if (Math.abs(before - 1.33450160324) > 1e-9) throw new Error(`unexpected prior total ${before}`);
const entries = [0, 1, 2, 3, 4, 5].map(k => {
  const file = `2026-12-06_CT009_full-e2e/shard-${k}/e2e.json`;
  const j = JSON.parse(readFileSync(`${O}/${file}`, 'utf8'));
  if (!j.finishedAt || j.stopReason || j.cost.unknownCostAttempts) throw new Error(`shard ${k} not clean`);
  return { id: `CT-009 full E2E shard ${k} (job ${j.slurmJobId}, ${j.cases.length} cases)`, usd: j.cost.accountedSpendUsd, source: `outputs/${file}` };
});
const added = entries.reduce((s, e) => s + e.usd, 0);
copyFileSync(path, backup);
ledger.historical.push(...entries);
ledger.changeLog.push({ date: '2026-12-07', by: 'CT-009', change: `Added CT-009 full E2E (246 new cases, 6 shards) accounted spend $${added.toFixed(9)} (usage.cost on all 20481 requests, 0 unknown-cost). CT-008 pilot (already in ledger) reused, not re-added. Pre-CT-009 ledger kept as outputs/api-spend-ledger.pre-ct009.bak.json.` });
writeFileSync(path, JSON.stringify(ledger, null, 1) + '\n');
console.log(JSON.stringify({ before, added, after: ledger.historical.reduce((s, e) => s + e.usd, 0) }));
