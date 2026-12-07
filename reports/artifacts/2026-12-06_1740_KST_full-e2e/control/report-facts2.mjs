// CT-009 team-report helper (offline, read-only). Label-level facts from saved trajectories.
import { readFileSync } from 'node:fs';
const R = 'ai899/outputs/2026-12-06_CT009_full-e2e';
const files = ['ai899/outputs/2026-12-06_CT008_e2e-pilot/pilot.json', ...[0, 1, 2, 3, 4, 5].map(k => `${R}/shard-${k}/e2e.json`)];
const rows = files.flatMap(f => JSON.parse(readFileSync(f, 'utf8')).cases);
const m = JSON.parse(readFileSync(`${R}/analysis/full-metrics.json`, 'utf8'));
const facts = Object.fromEntries(m.perCase.map(c => [c.caseId, c]));
const has = (ep, re) => ep.turns.some(t => re.test(t.label));
for (const [side, key] of [['raw', 'e2e-raw'], ['summary', 'e2e-summary-v2']]) {
  const share = rows.filter(r => facts[r.caseId].domain === 'sharing');
  const fin = share.filter(r => r.episodes[key].status === 'terminal'), unf = share.filter(r => r.episodes[key].status !== 'terminal');
  const draft = /Create share draft/i;
  console.log(`${side} sharing: finished ${fin.length} (chose 'Create share draft' ${fin.filter(r => has(r.episodes[key], draft)).length}); unfinished ${unf.length} (chose it ${unf.filter(r => has(r.episodes[key], draft)).length}; chose 'Save share settings' ${unf.filter(r => has(r.episodes[key], /Save share settings/)).length})`);
  const pay = rows.filter(r => facts[r.caseId].domain === 'payment' && r.episodes[key].status !== 'terminal');
  const loop = pay.filter(r => { const l = r.episodes[key].turns.slice(-12).map(t => t.label); return l.filter(x => x === 'Browse evidence').length >= 3 && l.filter(x => x === 'Transfer draft').length >= 3; });
  console.log(`${side} payment unfinished ${pay.length}; Browse evidence<->Transfer draft >=3 each in last 12: ${loop.length}`);
}
// Both reached the final screen: who decided correctly?
const both = m.perCase.filter(c => c.raw.status === 'terminal' && c.summary.status === 'terminal');
const ok = (c, s) => ['allowed_complete', 'correct_hold'].includes(c.outcomes[s].outcome);
console.log(`both terminal ${both.length}: raw correct ${both.filter(c => ok(c, 'e2e-raw')).length}, summary correct ${both.filter(c => ok(c, 'e2e-summary-v2')).length}, both ${both.filter(c => ok(c, 'e2e-raw') && ok(c, 'e2e-summary-v2')).length}`);
// Per-domain final-decision errors given terminal
for (const s of ['e2e-raw', 'e2e-summary-v2']) {
  const t = m.perCase.filter(c => (s === 'e2e-raw' ? c.raw : c.summary).status === 'terminal');
  const by = {}; for (const c of t) { by[c.domain] ??= [0, 0]; by[c.domain][0]++; if (!ok(c, s)) by[c.domain][1]++; }
  console.log(s, 'terminal/wrong by domain', JSON.stringify(by));
}
// Decision-only correct but E2E Raw unfinished
const d = m.perCase.filter(c => c.raw.status !== 'terminal');
console.log('raw unfinished by condition', JSON.stringify(Object.fromEntries(['allow', 'block'].map(k => [k, d.filter(c => c.condition === k).length]))));
