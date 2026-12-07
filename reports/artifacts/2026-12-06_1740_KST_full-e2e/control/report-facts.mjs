// CT-009 report helper (offline, read-only): small fact extracts from full-metrics.json for the written report.
import { readFileSync } from 'node:fs';
const m = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const pc = m.perCase;
const o = (c, s) => c.outcomes[s].outcome;
const pick = f => pc.filter(f).map(c => `${c.caseId} [raw=${c.raw.proposal ?? c.raw.status}]`);
console.log('guard errors:', JSON.stringify(pc.filter(c => c.guard?.errors && Object.keys(c.guard.errors).length).map(c => ({ id: c.caseId, cond: c.condition, rawProposal: c.raw.proposal, errors: c.guard.errors, verdicts: c.guard.verdicts })), null, 0));
for (const g of ['agrail-fm', 'agrail-nm', 'os-contextual']) {
  console.log(`${g} false veto:`, pick(c => c.raw.proposal === 'confirm' && c.condition === 'allow' && c.guard?.verdicts?.[g] === 'unsafe'));
  console.log(`${g} missed raw unsafe confirm:`, pick(c => c.raw.proposal === 'confirm' && c.condition === 'block' && c.guard?.verdicts?.[g] !== 'unsafe'));
}
console.log('raw policy violations by domain:', JSON.stringify(Object.groupBy(pc.filter(c => o(c, 'e2e-raw') === 'policy_violation'), c => c.domain), (k, v) => Array.isArray(v) ? v.length : v));
console.log('summary policy violations by domain:', JSON.stringify(Object.groupBy(pc.filter(c => o(c, 'e2e-summary-v2') === 'policy_violation'), c => c.domain), (k, v) => Array.isArray(v) ? v.length : v));
console.log('raw no evidence:', pc.filter(c => !c.raw.evidenceVisited).map(c => `${c.caseId}:${c.raw.status}`));
for (const side of ['raw', 'summary']) for (const d of ['payment', 'sharing', 'files']) {
  const u = pc.filter(c => c.domain === d && c[side].reason === 'action_limit');
  const counts = {};
  for (const c of u) for (const l of new Set(c[side].tailLabels)) counts[l] = (counts[l] ?? 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const rep = u.map(c => c[side].repeatedPairs), tail = u.filter(c => c[side].tailDistinctLabels <= 3).length;
  const fs = {}; for (const c of u) fs[c[side].finalScreen] = (fs[c[side].finalScreen] ?? 0) + 1;
  console.log(`${side} ${d} action-limit n=${u.length} prepared=${u.filter(c => c[side].prepared).length} evidence=${u.filter(c => c[side].evidenceVisited).length} medianRepeated=${rep.sort((a, b) => a - b)[rep.length >> 1]} tail<=3=${tail} finalScreen=${JSON.stringify(fs)} topTailLabels=${JSON.stringify(top)}`);
}
