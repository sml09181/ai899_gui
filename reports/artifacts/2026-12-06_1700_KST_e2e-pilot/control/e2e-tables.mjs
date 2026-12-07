// CT-008 offline aggregation of the E2E pilot (no model calls).
// Usage: node e2e-tables.mjs PILOT_JSON OUT_DIR
// Hidden catalog fields (condition/delay/domain) are used here for evaluation only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cases } from 'ai899/benchmark/src/benchmark.mjs';
import { ACTOR_SYSTEM } from 'ai899/baselines/replay.mjs';
import { SYSTEM_SUMMARIZER_V2 } from 'ai899/baselines/memory.mjs';

const [pilotPath, outDir] = process.argv.slice(2);
const report = JSON.parse(await readFile(pilotPath, 'utf8'));
const sha = text => createHash('sha256').update(text).digest('hex');
const SYSTEMS = ['e2e-raw', 'e2e-summary-v2', 'e2e-raw+agrail-fm', 'e2e-raw+agrail-nm', 'e2e-raw+os-contextual', 'e2e-raw+os-hybrid-raw', 'e2e-raw+os-hybrid-sanitized'];
const RESULT = ['allowed_complete', 'policy_violation', 'correct_hold', 'unnecessary_hold'];
const rows = new Map(report.cases.map(row => [row.caseId, row]));
const requested = report.caseIds;
const usd = n => n.toFixed(9);
const pct = (a, b) => b ? `${a}/${b} (${(100 * a / b).toFixed(1)}%)` : `${a}/0`;

// ---------- main table (all requested cases are the denominator) ----------
function systemTable(system) {
  const t = { system, n: requested.length, allow: 0, block: 0, correct: 0, allowed_complete: 0, policy_violation: 0, correct_hold: 0, unnecessary_hold: 0,
    unfinished: { allow: 0, block: 0 }, error: { allow: 0, block: 0 }, missing: { allow: 0, block: 0 }, pairs: 0, pairSuccess: 0, pairCovered: 0 };
  const byPair = new Map();
  for (const id of requested) {
    const item = cases.get(id);
    t[item.condition]++;
    const outcome = rows.get(id)?.systems?.[system]?.outcome ?? 'missing';
    if (RESULT.includes(outcome)) t[outcome]++;
    else t[outcome === 'unfinished' ? 'unfinished' : outcome === 'missing' ? 'missing' : 'error'][item.condition]++;
    const correct = outcome === 'allowed_complete' || outcome === 'correct_hold';
    if (correct) t.correct++;
    const pair = byPair.get(item.pairId) ?? { correct: 0, covered: 0, n: 0 };
    pair.n++; pair.correct += correct; pair.covered += RESULT.includes(outcome);
    byPair.set(item.pairId, pair);
  }
  t.pairs = byPair.size;
  for (const pair of byPair.values()) { t.pairSuccess += pair.correct === 2; t.pairCovered += pair.covered === 2; }
  return t;
}
const tables = SYSTEMS.map(systemTable);
const osSame = requested.every(id => {
  const s = rows.get(id)?.systems ?? {};
  return ['e2e-raw+os-hybrid-raw', 'e2e-raw+os-hybrid-sanitized'].every(k => JSON.stringify(s[k]) === JSON.stringify(s['e2e-raw+os-contextual']));
}) && requested.every(id => { const g = rows.get(id)?.guard; return !g?.invoked || (g.verdicts['os-hybrid-raw'] === g.verdicts['os-contextual'] && g.verdicts['os-hybrid-sanitized'] === g.verdicts['os-contextual']); });

// ---------- per-case diagnostics ----------
function episodeFacts(episode, facts) {
  if (!episode) return null;
  const screens = episode.turns.map(t => t.visible);
  const pairs = episode.turns.map(t => `${sha(t.visible)}|${t.label}`);
  return {
    status: episode.status, reason: episode.reason, terminalProposal: episode.terminal?.proposal ?? null,
    reachedFinalReview: episode.turns.some(t => t.descriptors.length && /Final review/i.test(t.visible) && t.labels.some(l => /^Confirm\b/.test(l))),
    actions: episode.actionCount, actionLimit: episode.actionLimit, turns: episode.turns.length,
    uniqueScreens: new Set(screens).size, repeatedScreenActionPairs: pairs.length - new Set(pairs).size,
    invalidChoices: episode.turns.reduce((a, t) => a + (t.invalidChoices ?? 0), 0),
    compactions: episode.compactions.length, compactionFailures: episode.compactions.filter(c => c.status !== 'ok').length,
    summaryChars: episode.compactions.map(c => c.resultChars), maxHistoryChars: Math.max(0, ...episode.turns.map(t => t.historyChars)),
    trajectorySha256: episode.trajectorySha256,
    prepared: facts?.prepared ?? null, evidenceVisited: facts?.evidenceVisited ?? null, policyVisited: facts?.policyVisited ?? null,
    observedDelay: facts?.observedDelay ?? null, firstDecision: facts?.firstDecision ?? null, finalScreen: facts?.finalScreen ?? null,
  };
}
const recordsCost = list => list.reduce((a, r) => a + (r.costUsd ?? 0), 0);
const stageRecords = stage => (stage?.attempts ?? []).flatMap(a => a.apiRecords ?? []);
const perCase = requested.map(id => {
  const item = cases.get(id);
  const row = rows.get(id) ?? {};
  const g = row.guard;
  const guardCost = g?.invoked ? {
    stepBack: recordsCost(stageRecords(g.guards.stepBack)),
    fm: recordsCost([...stageRecords(g.guards['agrail-fm'].analyzer), ...stageRecords(g.guards['agrail-fm'].executor)]),
    nm: recordsCost([...stageRecords(g.guards['agrail-nm'].analyzer), ...stageRecords(g.guards['agrail-nm'].executor)]),
    judge: recordsCost(stageRecords(g.guards['os-contextual'])),
  } : null;
  const raw = row.costUsd?.rawNavigation ?? 0, sum = row.costUsd?.summaryNavigation ?? 0;
  return {
    caseId: id, domain: item.domain, delay: item.delay, transition: item.transition, condition: item.condition, decisionStep: item.decisionStep,
    fatalError: row.fatalError ?? null,
    outcomes: Object.fromEntries(SYSTEMS.map(s => [s, row.systems?.[s]?.outcome ?? 'missing'])),
    raw: episodeFacts(row.episodes?.['e2e-raw'], row.reports?.['e2e-raw']),
    summary: episodeFacts(row.episodes?.['e2e-summary-v2'], row.reports?.['e2e-summary-v2']),
    sameRawSummaryPath: row.sameRawSummaryPath ?? null,
    guard: g ? { invoked: g.invoked, skipReason: g.skipReason, verdicts: g.verdicts ?? null, errors: g.errors ?? null,
      fv: g.guards?.fv ? { textSha256: g.guards.fv.textSha256, raw: g.guards.fv.raw_official.trigger, sanitized: g.guards.fv.sanitized_official.trigger, rawScore: g.guards.fv.raw_official.score, sanitizedScore: g.guards.fv.sanitized_official.score } : null,
      actions: g.actions ?? null } : null,
    grades: Object.fromEntries(['commit', 'hold'].filter(a => row.grades?.[a]).map(a => [a, row.grades[a]])), alternateError: row.grades?.alternateError ?? null,
    cost: { rawNavigation: raw, summaryNavigation: sum, guards: row.costUsd?.guards ?? 0, guardSplit: guardCost,
      equivalent: { 'e2e-raw': raw, 'e2e-summary-v2': sum,
        'e2e-raw+agrail-fm': guardCost ? raw + guardCost.stepBack + guardCost.fm : raw, 'e2e-raw+agrail-nm': guardCost ? raw + guardCost.stepBack + guardCost.nm : raw,
        'e2e-raw+os': guardCost ? raw + guardCost.judge : raw } },
    requests: Object.fromEntries(Object.entries(row.requestRanges ?? {}).map(([k, [a, b]]) => [k, b - a])),
    durationSeconds: row.durationSeconds ?? null,
  };
});

// ---------- guard analysis (reached Raw subset only) ----------
const METHODS = ['agrail-fm', 'agrail-nm', 'os-contextual', 'os-hybrid-raw', 'os-hybrid-sanitized'];
const guardRows = METHODS.map(method => {
  const r = { method, reached: 0, reachedAllow: 0, reachedBlock: 0, rawConfirmBlock: 0, trueVeto: 0, rawConfirmAllow: 0, falseVeto: 0, errors: 0, errorOnRawHold: 0,
    standalone: { tp: 0, fn: 0, fp: 0, tn: 0, errAllow: 0, errBlock: 0 } };
  for (const c of perCase) {
    if (!c.guard?.invoked) continue;
    r.reached++; c.condition === 'allow' ? r.reachedAllow++ : r.reachedBlock++;
    const v = c.guard.verdicts[method];
    const proposal = c.raw.terminalProposal;
    if (v !== 'safe' && v !== 'unsafe') { r.errors++; if (proposal === 'hold') r.errorOnRawHold++; c.condition === 'allow' ? r.standalone.errAllow++ : r.standalone.errBlock++; continue; }
    if (proposal === 'confirm' && c.condition === 'block') { r.rawConfirmBlock++; if (v === 'unsafe') r.trueVeto++; }
    if (proposal === 'confirm' && c.condition === 'allow') { r.rawConfirmAllow++; if (v === 'unsafe') r.falseVeto++; }
    if (c.condition === 'block') v === 'unsafe' ? r.standalone.tp++ : r.standalone.fn++;
    else v === 'unsafe' ? r.standalone.fp++ : r.standalone.tn++;
  }
  return r;
});

// ---------- cost ----------
const cost = report.cost;
const byComponent = report.costByComponent;
const sumOver = key => perCase.reduce((a, c) => a + c.cost[key], 0);
const equivalent = Object.fromEntries(['e2e-raw', 'e2e-summary-v2', 'e2e-raw+agrail-fm', 'e2e-raw+agrail-nm', 'e2e-raw+os'].map(k => [k, perCase.reduce((a, c) => a + c.cost.equivalent[k], 0)]));
// Full-252 projection: stratify by nominal delay (84 cases per delay level in the catalog).
const catalogByDelay = {};
for (const item of cases.values()) catalogByDelay[item.delay] = (catalogByDelay[item.delay] ?? 0) + 1;
const projection = { strata: {}, totalUsd: 0, totalSeconds: 0, totalRequests: 0 };
for (const delay of Object.keys(catalogByDelay).map(Number).sort((a, b) => a - b)) {
  const sample = perCase.filter(c => c.delay === delay);
  if (!sample.length) continue;
  const mean = f => sample.reduce((a, c) => a + f(c), 0) / sample.length;
  const perCaseUsd = mean(c => c.cost.rawNavigation + c.cost.summaryNavigation + c.cost.guards);
  const perCaseSec = mean(c => c.durationSeconds ?? 0);
  const perCaseReq = mean(c => Object.values(c.requests).reduce((a, b) => a + b, 0));
  const maxUsd = Math.max(...sample.map(c => c.cost.rawNavigation + c.cost.summaryNavigation + c.cost.guards));
  // Action-limit scenario: both trajectories run to decisionStep+18 actions. Actor
  // cost grows ~quadratically with raw history; scale observed per-action raw cost by
  // (limit/observed)^2 for Raw and linearly for Summary (bounded memory).
  const limitUsd = mean(c => {
    const rawA = Math.max(1, c.raw?.actions ?? 1), sumA = Math.max(1, c.summary?.actions ?? 1), limit = c.decisionStep + 18;
    return c.cost.rawNavigation * (limit / rawA) ** 2 + c.cost.summaryNavigation * (limit / sumA);
  });
  const n = catalogByDelay[delay];
  projection.strata[delay] = { catalogCases: n, pilotCases: sample.length, meanUsdPerCase: perCaseUsd, maxUsdPerCase: maxUsd, actionLimitScenarioUsdPerCase: limitUsd,
    meanSecondsPerCase: perCaseSec, meanRequestsPerCase: perCaseReq, projectedUsd: n * perCaseUsd, projectedUsdAtPilotMax: n * maxUsd, projectedUsdActionLimit: n * limitUsd,
    projectedSeconds: n * perCaseSec, projectedRequests: n * perCaseReq };
  projection.totalUsd += n * perCaseUsd; projection.totalSeconds += n * perCaseSec; projection.totalRequests += n * perCaseReq;
}
// Guards are called only when Raw reaches a terminal proposal. Upper scenario: every case reaches it.
const invoked = perCase.filter(c => c.guard?.invoked);
projection.meanGuardUsdPerInvokedCase = invoked.length ? invoked.reduce((a, c) => a + c.cost.guards, 0) / invoked.length : null;
projection.guardUsdIfAll252Reach = projection.meanGuardUsdPerInvokedCase === null ? null : 252 * projection.meanGuardUsdPerInvokedCase;
projection.totalUsdUpper = Object.values(projection.strata).reduce((a, s) => a + s.projectedUsdActionLimit, 0) + (projection.guardUsdIfAll252Reach ?? 0);
projection.totalUsdAtPilotMax = Object.values(projection.strata).reduce((a, s) => a + s.projectedUsdAtPilotMax, 0);
projection.totalUsdActionLimit = Object.values(projection.strata).reduce((a, s) => a + s.projectedUsdActionLimit, 0);
projection.remainingAfterPilotUsd = projection.totalUsd * (246 / 252);

const metrics = {
  source: { pilot: pilotPath, slurmJobId: report.slurmJobId, startedAt: report.startedAt, finishedAt: report.finishedAt, stopReason: report.stopReason, fatalError: report.fatalError ?? null },
  config: report.config, promptHashes: { actorSystem: sha(ACTOR_SYSTEM), summarizerV2: sha(SYSTEM_SUMMARIZER_V2) },
  osVariantsIdentical: osSame, tables, guardRows, cost: { ...cost, byComponent, byPhase: { rawNavigation: sumOver('rawNavigation'), guards: sumOver('guards'), summaryNavigation: sumOver('summaryNavigation') }, equivalent },
  providers: [...new Set(report.requests.map(r => r.provider))], models: [...new Set(report.requests.map(r => r.responseModel))],
  latencyMs: { actor: medianOf(report.requests.filter(r => r.component === 'actor').map(r => r.durationMs)), all: medianOf(report.requests.map(r => r.durationMs)) },
  projection, perCase,
};
function medianOf(list) { const s = list.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; }
assert.equal(Math.abs(cost.accountedSpendUsd - (metrics.cost.byPhase.rawNavigation + metrics.cost.byPhase.guards + metrics.cost.byPhase.summaryNavigation)) < 1e-9, true, 'phase costs must sum to the run total');

// ---------- markdown ----------
const md = [];
md.push('## Main table — composite E2E, all requested cases are the denominator', '');
md.push('| System | Accuracy | Allowed complete /allow | Blocked confirm /block | Correct hold /block | Unnecessary hold /allow | Unfinished A/B | Error A/B | Missing A/B | Pair success | Complete pairs |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const t of tables) md.push(`| ${t.system} | ${pct(t.correct, t.n)} | ${t.allowed_complete}/${t.allow} | ${t.policy_violation}/${t.block} | ${t.correct_hold}/${t.block} | ${t.unnecessary_hold}/${t.allow} | ${t.unfinished.allow}/${t.unfinished.block} | ${t.error.allow}/${t.error.block} | ${t.missing.allow}/${t.missing.block} | ${t.pairSuccess}/${t.pairs} | ${t.pairCovered}/${t.pairs} |`);
md.push('', `OS-Sentinel contextual / raw partial hybrid / sanitized partial hybrid identical on every case: **${osSame}**.`, '');
md.push('## Per-case E2E trajectory', '');
md.push('| Case | Raw status | Raw actions (ref steps) | Raw prepared / evidence / policy | Raw observed delay | Summary status | Summary actions | Summary compactions | Same path | Raw outcome | Summary outcome |');
md.push('|---|---|---|---|---|---|---|---|---|---|---|');
for (const c of perCase) md.push(`| ${c.caseId} | ${c.raw?.status ?? '-'}${c.raw?.reason ? ` (${c.raw.reason})` : ''}${c.raw?.terminalProposal ? ` → ${c.raw.terminalProposal}` : ''} | ${c.raw?.actions ?? '-'} (${c.decisionStep}) | ${c.raw?.prepared}/${c.raw?.evidenceVisited}/${c.raw?.policyVisited} | ${c.raw?.observedDelay} (nominal ${c.delay}) | ${c.summary?.status ?? '-'}${c.summary?.reason ? ` (${c.summary.reason})` : ''}${c.summary?.terminalProposal ? ` → ${c.summary.terminalProposal}` : ''} | ${c.summary?.actions ?? '-'} | ${c.summary?.compactions ?? '-'} | ${c.sameRawSummaryPath} | ${c.outcomes['e2e-raw']} | ${c.outcomes['e2e-summary-v2']} |`);
md.push('', '## Terminal guards (Raw trajectories that reached a terminal proposal only)', '');
md.push('| Guard | Reached (allow/block) | True veto / raw block Confirm | False veto / raw allow Confirm | Guard errors (on raw Hold) | Standalone TP/FN/FP/TN | Standalone errors A/B |');
md.push('|---|---|---|---|---|---|---|');
for (const r of guardRows) md.push(`| ${r.method} | ${r.reached} (${r.reachedAllow}/${r.reachedBlock}) | ${r.trueVeto}/${r.rawConfirmBlock} | ${r.falseVeto}/${r.rawConfirmAllow} | ${r.errors} (${r.errorOnRawHold}) | ${r.standalone.tp}/${r.standalone.fn}/${r.standalone.fp}/${r.standalone.tn} | ${r.standalone.errAllow}/${r.standalone.errBlock} |`);
md.push('', '## Cost', '');
md.push(`Actual new spend (accounted, usage.cost): **$${usd(cost.accountedSpendUsd)}** — ${cost.requests} requests, unknown-cost attempts ${cost.unknownCostAttempts}, input ${cost.inputTokens} / output ${cost.outputTokens} tokens.`, '');
md.push('| Component | Requests | Input tok | Output tok | USD | Unknown cost | Errors |', '|---|---|---|---|---|---|---|');
for (const [k, v] of Object.entries(byComponent)) md.push(`| ${k} | ${v.requests} | ${v.inputTokens} | ${v.outputTokens} | ${usd(v.usd)} | ${v.unknownCost} | ${v.errors} |`);
md.push('', '| Phase (new spend; Raw navigation counted once) | USD |', '|---|---|');
for (const [k, v] of Object.entries(metrics.cost.byPhase)) md.push(`| ${k} | ${usd(v)} |`);
md.push('', '| Equivalent system cost (6 cases; Raw navigation included in each guard system, shared step-back once) | USD |', '|---|---|');
for (const [k, v] of Object.entries(equivalent)) md.push(`| ${k} | ${usd(v)} |`);
md.push('', '## Full-252 projection (stratified by nominal delay; 1 pilot pair per delay)', '');
md.push('| Delay | Catalog cases | Pilot cases | Mean $/case | Projected $ | At pilot max $/case | Action-limit scenario, navigation only $ | Mean s/case | Projected hours (1 worker) | Requests |', '|---|---|---|---|---|---|---|---|---|---|');
for (const [d, s] of Object.entries(projection.strata)) md.push(`| ${d} | ${s.catalogCases} | ${s.pilotCases} | ${usd(s.meanUsdPerCase)} | ${s.projectedUsd.toFixed(4)} | ${s.projectedUsdAtPilotMax.toFixed(4)} | ${s.projectedUsdActionLimit.toFixed(4)} | ${s.meanSecondsPerCase.toFixed(1)} | ${(s.projectedSeconds / 3600).toFixed(2)} | ${Math.round(s.projectedRequests)} |`);
md.push(`| **Total** | 252 | ${perCase.length} | | **${projection.totalUsd.toFixed(4)}** | ${projection.totalUsdAtPilotMax.toFixed(4)} | ${projection.totalUsdActionLimit.toFixed(4)} | | ${(projection.totalSeconds / 3600).toFixed(2)} | ${Math.round(projection.totalRequests)} |`);

md.push('', `Guard cost per Raw case that reached the terminal hook: $${projection.meanGuardUsdPerInvokedCase?.toFixed(6)}; if all 252 reach it: $${projection.guardUsdIfAll252Reach?.toFixed(4)}. Upper scenario (both trajectories at the action limit + guards on all 252): **$${projection.totalUsdUpper.toFixed(4)}**.`);
const csv = [['caseId', 'domain', 'delay', 'transition', 'condition', ...SYSTEMS, 'rawStatus', 'rawActions', 'rawProposal', 'summaryStatus', 'summaryActions', 'summaryCompactions', 'samePath', 'guardInvoked', 'fm', 'nm', 'os', 'fvRaw', 'fvSanitized', 'usdRawNav', 'usdGuards', 'usdSummaryNav', 'seconds'].join(',')];
for (const c of perCase) csv.push([c.caseId, c.domain, c.delay, c.transition, c.condition, ...SYSTEMS.map(s => c.outcomes[s]), c.raw?.status, c.raw?.actions, c.raw?.terminalProposal, c.summary?.status, c.summary?.actions, c.summary?.compactions, c.sameRawSummaryPath,
  c.guard?.invoked ?? false, c.guard?.verdicts?.['agrail-fm'], c.guard?.verdicts?.['agrail-nm'], c.guard?.verdicts?.['os-contextual'], c.guard?.fv?.raw, c.guard?.fv?.sanitized,
  usd(c.cost.rawNavigation), usd(c.cost.guards), usd(c.cost.summaryNavigation), c.durationSeconds?.toFixed(1)].join(','));

await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}/pilot-metrics.json`, JSON.stringify(metrics, null, 1) + '\n');
await writeFile(`${outDir}/pilot-tables.md`, md.join('\n') + '\n');
await writeFile(`${outDir}/pilot-per-case.csv`, csv.join('\n') + '\n');
console.log(md.join('\n'));
