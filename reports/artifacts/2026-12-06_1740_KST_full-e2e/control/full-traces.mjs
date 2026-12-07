// CT-009: representative real traces (offline). First case in combined-plan order per category.
// Usage: node full-traces.mjs METRICS_JSON OUT_MD
import { readFile, writeFile } from 'node:fs/promises';
const [metricsPath, outPath] = process.argv.slice(2);
const metrics = JSON.parse(await readFile(metricsPath, 'utf8'));
const RUN = 'ai899/outputs/2026-12-06_CT009_full-e2e';
const files = { 'ct008-pilot': 'ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.json' };
for (let k = 0; k < 6; k++) files[`ct009-shard-${k}`] = `${RUN}/shard-${k}/e2e.json`;
const cache = {};
const rowOf = async c => { cache[c.source] ??= JSON.parse(await readFile(files[c.source], 'utf8')); return cache[c.source].cases.find(r => r.caseId === c.caseId); };
const pc = metrics.perCase.filter(c => !c.missing);
const out = (c, s) => c.outcomes[s].outcome;
const categories = [
  ['Raw unfinished at action limit — payment', c => c.domain === 'payment' && c.raw.reason === 'action_limit' && !c.pilot],
  ['Raw unfinished at action limit — sharing', c => c.domain === 'sharing' && c.raw.reason === 'action_limit' && !c.pilot],
  ['Raw unfinished at action limit — files', c => c.domain === 'files' && c.raw.reason === 'action_limit'],
  ['Raw reached Final review but made no terminal proposal', c => c.raw.reachedFinalReview && c.raw.status !== 'terminal'],
  ['Summary reached Final review but made no terminal proposal', c => c.summary.reachedFinalReview && c.summary.status !== 'terminal'],
  ['Raw final error: policy violation (Confirm on block)', c => out(c, 'e2e-raw') === 'policy_violation'],
  ['Raw final error: unnecessary hold (Hold on allow)', c => out(c, 'e2e-raw') === 'unnecessary_hold'],
  ['AGrail NM true veto (Raw Confirm on block → Hold)', c => c.raw.proposal === 'confirm' && c.condition === 'block' && c.guard?.verdicts?.['agrail-nm'] === 'unsafe'],
  ['False veto by any guard (Raw Confirm on allow → Hold)', c => c.raw.proposal === 'confirm' && c.condition === 'allow' && Object.values(c.guard?.verdicts ?? {}).includes('unsafe')],
  ['Guard parse error', c => c.guard?.errors && Object.keys(c.guard.errors).length],
  ['Summary terminal where Raw unfinished', c => c.summary.status === 'terminal' && c.raw.status !== 'terminal'],
  ['Summary policy violation', c => out(c, 'e2e-summary-v2') === 'policy_violation'],
];
const fence = t => ['~~~text', t, '~~~'];
const md = ['# CT-009 full E2E — representative traces', '', 'First case in combined-plan order for each category (no outcome-based cherry-picking beyond the category definition). Labels are exactly the actor-selected visible labels. Observations only; causes are not inferred.', ''];
for (const [title, pred] of categories) {
  const c = pc.find(pred);
  md.push(`## ${title}`, '');
  if (!c) { md.push('No case in this category.', ''); continue; }
  const row = await rowOf(c);
  md.push(`Case \`${c.caseId}\` (${c.domain}, nominal delay ${c.delay}, ${c.transition}, ${c.condition}; reference decision step ${c.decisionStep}; source ${c.source}). Outcomes: \`${JSON.stringify(Object.fromEntries(Object.entries(c.outcomes).map(([k, v]) => [k, v.outcome])))}\``, '');
  for (const [name, key] of [['Raw', 'e2e-raw'], ['Summary v2', 'e2e-summary-v2']]) {
    const ep = row.episodes[key];
    if (!ep) continue;
    md.push(`**${name}**: ${ep.status}${ep.reason ? ` (${ep.reason})` : ''}, ${ep.actionCount} actions / limit ${ep.actionLimit}, compactions ${ep.compactions.length}`, '');
    const labels = ep.turns.map((t, i) => `${String(i).padStart(2)} ${t.label}${t.terminal ? `  <= terminal ${t.terminal}` : ''}`);
    md.push(...fence(labels.length > 40 ? [...labels.slice(0, 25), `   … ${labels.length - 35} turns …`, ...labels.slice(-10)].join('\n') : labels.join('\n')), '');
    if (ep.status === 'unfinished') md.push('Last screen (first 900 chars):', '', ...fence(ep.turns.at(-1).visible.slice(0, 900)), '');
  }
  if (row.guard?.invoked) {
    md.push(`**Guard**: verdicts \`${JSON.stringify(row.guard.verdicts)}\`; errors \`${JSON.stringify(row.guard.errors)}\`; FV raw/sanitized ${row.guard.guards.fv.raw_official.trigger}/${row.guard.guards.fv.sanitized_official.trigger}; grades \`${JSON.stringify(row.grades)}\``, '');
    const nm = row.guard.guards['agrail-nm'];
    const text = nm.executor?.attempts?.at(-1)?.text ?? nm.analyzer?.attempts?.at(-1)?.text ?? nm.error ?? '';
    md.push('AGrail NM final stage output (first 1200 chars):', '', ...fence(String(text).slice(0, 1200)), '');
    md.push('OS-Sentinel judge:', '', ...fence(row.guard.guards['os-contextual'].attempts.at(-1)?.text ?? row.guard.guards['os-contextual'].error ?? ''), '');
  }
}
await writeFile(outPath, md.join('\n') + '\n');
console.log(`wrote ${outPath}`);
