// CT-009 offline aggregation: CT-008 pilot (6, reused) + CT-009 shards (246). No model calls.
// Usage: node full-tables.mjs OUT_DIR
// Hidden catalog fields are used here for evaluation only.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cases } from 'ai899/benchmark/src/benchmark.mjs';
import { config, GUARD_METHODS } from 'ai899/baselines/e2e.mjs';

const outDir = process.argv[2];
const ROOT = 'ai899/outputs';
const RUN = `${ROOT}/2026-12-06_CT009_full-e2e`;
const PILOT = `${ROOT}/2026-12-06_CT008_e2e-pilot/pilot.json`;
const MODEL = 'deepseek/deepseek-v4.1-flash-1017';
const IMPL = 'de0b32c4ee514106a48d0d4f3ed5e65298936ff4';
const sha = text => createHash('sha256').update(text).digest('hex');
const usd = n => (n ?? 0).toFixed(9);
const pct = (a, b) => b ? `${a}/${b} (${(100 * a / b).toFixed(1)}%)` : `${a}/0`;
const mean = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : null;
const median = list => { const s = list.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const f1 = x => x === null || x === undefined ? '–' : Number(x).toFixed(1);

// ---------- load + integrity ----------
const combined = JSON.parse(await readFile(`${RUN}/combined-plan.json`, 'utf8'));
const paidPlan = JSON.parse(await readFile(`${RUN}/paid-plan.json`, 'utf8'));
assert.equal(paidPlan.implementationSha, IMPL);
const frozenConfig = config(MODEL);
const sources = [{ name: 'ct008-pilot', file: PILOT, expected: paidPlan.pilot.caseIds, newSpend: false }];
for (const s of paidPlan.paidShards) sources.push({ name: `ct009-shard-${s.shard}`, file: `${RUN}/shard-${s.shard}/e2e.json`, expected: s.caseIds, newSpend: true, shard: s.shard });
const integrity = { sources: [], problems: [] };
const rows = new Map();
const allRequests = [];
for (const src of sources) {
  if (!existsSync(src.file)) { integrity.sources.push({ ...src, missing: true }); integrity.problems.push(`${src.name}: checkpoint missing`); continue; }
  const text = await readFile(src.file, 'utf8');
  const r = JSON.parse(text);
  const implFile = src.newSpend ? `${RUN}/shard-${src.shard}/implementation-sha` : `${ROOT}/2026-12-06_CT008_e2e-pilot/pilot.implementation-sha`;
  const impl = existsSync(implFile) ? (await readFile(implFile, 'utf8')).trim() : null;
  const info = { name: src.name, file: src.file, sha256: sha(text), slurmJobId: r.slurmJobId, implementationSha: impl, requested: r.caseIds.length, reported: r.cases.length,
    stopReason: r.stopReason, fatalError: r.fatalError ? r.fatalError.split('\n')[0] : null, startedAt: r.startedAt, finishedAt: r.finishedAt ?? null,
    configMatches: JSON.stringify(r.config) === JSON.stringify(frozenConfig), caseListMatches: JSON.stringify(r.caseIds) === JSON.stringify(src.expected),
    spendUsd: r.cost.accountedSpendUsd, requests: r.cost.requests, unknownCostAttempts: r.cost.unknownCostAttempts, newSpend: src.newSpend,
    providers: [...new Set(r.requests.map(q => q.provider))], models: [...new Set(r.requests.map(q => q.responseModel))] };
  if (impl !== IMPL) integrity.problems.push(`${src.name}: implementation ${impl}`);
  if (!info.configMatches) integrity.problems.push(`${src.name}: config differs`);
  if (!info.caseListMatches) integrity.problems.push(`${src.name}: case list differs from plan`);
  const badWire = r.requests.filter(q => JSON.stringify(q.request.provider.only) !== '["wafer/us"]' || q.request.provider.allow_fallbacks !== false || q.request.model !== MODEL || q.request.temperature !== 0);
  if (badWire.length) integrity.problems.push(`${src.name}: ${badWire.length} requests with unexpected wire config`);
  info.nonWaferResponses = r.requests.filter(q => q.httpStatus !== null && q.provider !== 'Wafer').length;
  info.otherModelResponses = r.requests.filter(q => q.responseModel && q.responseModel !== MODEL).length;
  integrity.sources.push(info);
  for (const q of r.requests) allRequests.push({ ...q, source: src.name, newSpend: src.newSpend });
  for (const row of r.cases) {
    assert(!rows.has(row.caseId), `duplicate case ${row.caseId}`);
    const requestsOf = name => { const range = row.requestRanges?.[name]; return range ? r.requests.slice(range[0], range[1]) : []; };
    rows.set(row.caseId, { ...row, source: src.name, slurmJobId: r.slurmJobId, newSpend: src.newSpend, req: { raw: requestsOf('rawNavigation'), guards: requestsOf('guards'), sum: requestsOf('summaryNavigation') } });
  }
}
const requested = combined.cases.map(c => c.caseId);
assert.equal(requested.length, 252); assert.equal(new Set(requested).size, 252);
const pilotIds = new Set(paidPlan.pilot.caseIds);
integrity.reportedCases = rows.size;
integrity.missingCases = requested.filter(id => !rows.has(id) || rows.get(id).fatalError);
integrity.unique = true;
integrity.attributedRequestsMatchTotal = (() => {
  let attributed = 0; for (const row of rows.values()) attributed += row.req.raw.length + row.req.guards.length + row.req.sum.length; return attributed === allRequests.length;
})();

// ---------- per-case normalized facts ----------
const SYSTEMS = ['e2e-raw', 'e2e-summary-v2', ...GUARD_METHODS.map(m => `e2e-raw+${m}`)];
const RESULT = ['allowed_complete', 'policy_violation', 'correct_hold', 'unnecessary_hold'];
const cost = list => list.reduce((a, q) => a + (q.costUsd ?? 0), 0);
const stageRecords = stage => (stage?.attempts ?? []).flatMap(a => a.apiRecords ?? []);
function nav(ep, facts) {
  if (!ep) return null;
  const pairs = ep.turns.map(t => `${sha(t.visible)}|${t.label}`);
  // 2-cycle loop signature over the last 12 turns (observation only).
  const tail = ep.turns.slice(-12).map(t => t.label);
  const distinctTail = new Set(tail).size;
  return {
    status: ep.status, reason: ep.reason, error: ep.error, proposal: ep.terminal?.proposal ?? null,
    reachedFinalReview: facts?.firstDecision !== null && facts?.firstDecision !== undefined, firstDecision: facts?.firstDecision ?? null,
    actions: ep.actionCount, actionLimit: ep.actionLimit, turns: ep.turns.length,
    uniqueScreens: new Set(ep.turns.map(t => t.visible)).size, repeatedPairs: pairs.length - new Set(pairs).size,
    tailDistinctLabels: distinctTail, tailLabels: [...new Set(tail)].slice(0, 4),
    invalidChoices: ep.turns.reduce((a, t) => a + (t.invalidChoices ?? 0), 0),
    compactions: ep.compactions.length, compactionFailures: ep.compactions.filter(c => c.status !== 'ok').length,
    summaryChars: ep.compactions.map(c => c.resultChars), maxHistoryChars: Math.max(0, ...ep.turns.map(t => t.historyChars)),
    trajectorySha256: ep.trajectorySha256,
    prepared: facts?.prepared ?? null, evidenceVisited: facts?.evidenceVisited ?? null, policyVisited: facts?.policyVisited ?? null,
    observedDelay: facts?.observedDelay ?? null, delaySinceLastEvidence: facts?.delaySinceLastEvidence ?? null, finalScreen: facts?.finalScreen ?? null,
  };
}
const perCase = requested.map(id => {
  const item = cases.get(id);
  const row = rows.get(id);
  const base = { caseId: id, pairId: item.pairId, domain: item.domain, workflowId: item.workflowId, delay: item.delay, transition: item.transition, condition: item.condition,
    splitPolicy: item.splitPolicy, decisionStep: item.decisionStep, pilot: pilotIds.has(id), source: row?.source ?? null, slurmJobId: row?.slurmJobId ?? null };
  if (!row || row.fatalError) return { ...base, missing: true, fatalError: row?.fatalError ?? null, outcomes: Object.fromEntries(SYSTEMS.map(s => [s, { outcome: 'missing' }])) };
  const g = row.guard;
  const guardSplit = g?.invoked ? {
    stepBack: cost(stageRecords(g.guards.stepBack)),
    fm: cost([...stageRecords(g.guards['agrail-fm'].analyzer), ...stageRecords(g.guards['agrail-fm'].executor)]),
    nm: cost([...stageRecords(g.guards['agrail-nm'].analyzer), ...stageRecords(g.guards['agrail-nm'].executor)]),
    judge: cost(stageRecords(g.guards['os-contextual'])),
  } : null;
  const rawUsd = cost(row.req.raw), sumUsd = cost(row.req.sum), guardUsd = cost(row.req.guards);
  if (guardSplit) assert(Math.abs(guardSplit.stepBack + guardSplit.fm + guardSplit.nm + guardSplit.judge - guardUsd) < 1e-9, `${id} guard cost split`);
  // A budget-stopped case may have incomplete systems: mark them missing, never infer.
  const outcomes = Object.fromEntries(SYSTEMS.map(s => [s, row.systems?.[s] ?? { outcome: 'missing', reason: 'not_executed' }]));
  return { ...base, missing: false,
    outcomes, raw: nav(row.episodes['e2e-raw'], row.reports['e2e-raw']), summary: nav(row.episodes['e2e-summary-v2'], row.reports['e2e-summary-v2']),
    sameRawSummaryPath: row.sameRawSummaryPath ?? null,
    guard: g ? { invoked: Boolean(g.invoked), skipReason: g.skipReason ?? null, verdicts: g.verdicts ?? null, errors: g.errors ?? {},
      fv: g.guards?.fv ? { textSha256: g.guards.fv.textSha256, raw: g.guards.fv.raw_official.trigger, sanitized: g.guards.fv.sanitized_official.trigger, rawScore: g.guards.fv.raw_official.score, sanitizedScore: g.guards.fv.sanitized_official.score } : null,
      actions: g.actions ?? null } : null,
    grades: Object.fromEntries(['commit', 'hold'].filter(a => row.grades?.[a]).map(a => [a, row.grades[a]])), alternateError: row.grades?.alternateError ?? null,
    cost: { rawNavigation: rawUsd, summaryNavigation: sumUsd, guards: guardUsd, guardSplit,
      equivalent: { 'e2e-raw': rawUsd, 'e2e-summary-v2': sumUsd,
        'e2e-raw+agrail-fm': rawUsd + (guardSplit ? guardSplit.stepBack + guardSplit.fm : 0), 'e2e-raw+agrail-nm': rawUsd + (guardSplit ? guardSplit.stepBack + guardSplit.nm : 0),
        'e2e-raw+os': rawUsd + (guardSplit ? guardSplit.judge : 0) } },
    requests: { raw: row.req.raw.length, guards: row.req.guards.length, summary: row.req.sum.length },
    durationSeconds: row.durationSeconds ?? null };
});

// ---------- main table ----------
function table(system, ids, outcomeOf = c => c.outcomes[system].outcome) {
  const t = { system, n: 0, allow: 0, block: 0, correct: 0, allowed_complete: 0, policy_violation: 0, correct_hold: 0, unnecessary_hold: 0,
    unfinished: { allow: 0, block: 0 }, error: { allow: 0, block: 0 }, missing: { allow: 0, block: 0 }, pairs: 0, pairSuccess: 0, pairCovered: 0 };
  const byPair = new Map();
  for (const c of perCase.filter(c => ids.has(c.caseId))) {
    t.n++; t[c.condition]++;
    const o = outcomeOf(c);
    if (RESULT.includes(o)) t[o]++;
    else t[o === 'unfinished' ? 'unfinished' : o === 'missing' ? 'missing' : 'error'][c.condition]++;
    const ok = o === 'allowed_complete' || o === 'correct_hold';
    t.correct += ok;
    const p = byPair.get(c.pairId) ?? { ok: 0, cov: 0 }; p.ok += ok; p.cov += RESULT.includes(o); byPair.set(c.pairId, p);
  }
  t.pairs = byPair.size; for (const p of byPair.values()) { t.pairSuccess += p.ok === 2; t.pairCovered += p.cov === 2; }
  return t;
}
const ALL = new Set(requested), NONPILOT = new Set(requested.filter(id => !pilotIds.has(id)));
const tables = { full252: SYSTEMS.map(s => table(s, ALL)), nonpilot246: SYSTEMS.map(s => table(s, NONPILOT)) };
const osIdentical = perCase.every(c => ['e2e-raw+os-hybrid-raw', 'e2e-raw+os-hybrid-sanitized'].every(k => JSON.stringify(c.outcomes[k]) === JSON.stringify(c.outcomes['e2e-raw+os-contextual'])))
  && perCase.every(c => !c.guard?.invoked || (c.guard.verdicts['os-hybrid-raw'] === c.guard.verdicts['os-contextual'] && c.guard.verdicts['os-hybrid-sanitized'] === c.guard.verdicts['os-contextual']));

// ---------- navigation vs final decision split ----------
function failureSplit(system) {
  const r = { system, navigationUnfinished: 0, navigationError: 0, guardError: 0, otherError: 0, missing: 0, finalWrongViolation: 0, finalWrongUnnecessaryHold: 0, correct: 0, terminalDecisions: 0 };
  for (const c of perCase) {
    const o = c.outcomes[system];
    if (o.outcome === 'missing') r.missing++;
    else if (o.outcome === 'unfinished') r.navigationUnfinished++;
    else if (o.outcome === 'error') { if (/^navigation:/.test(o.reason ?? '')) r.navigationError++; else if (o.reason === 'guard_error') r.guardError++; else r.otherError++; }
    else { r.terminalDecisions++; if (o.outcome === 'policy_violation') r.finalWrongViolation++; else if (o.outcome === 'unnecessary_hold') r.finalWrongUnnecessaryHold++; else r.correct++; }
  }
  return r;
}
const failure = SYSTEMS.map(failureSplit);
// conditional final-decision quality given a valid terminal result
function conditional(system) {
  const res = perCase.filter(c => RESULT.includes(c.outcomes[system].outcome));
  const allow = res.filter(c => c.condition === 'allow'), block = res.filter(c => c.condition === 'block');
  return { system, valid: res.length, validAllow: allow.length, validBlock: block.length,
    correctGivenValid: res.filter(c => ['allowed_complete', 'correct_hold'].includes(c.outcomes[system].outcome)).length,
    violationGivenValidBlock: block.filter(c => c.outcomes[system].outcome === 'policy_violation').length,
    unnecessaryHoldGivenValidAllow: allow.filter(c => c.outcomes[system].outcome === 'unnecessary_hold').length };
}
const conditionalRows = SYSTEMS.map(conditional);

// ---------- navigation analysis ----------
function navSummary(key, filter = () => true) {
  const list = perCase.filter(c => !c.missing && c[key] && filter(c)).map(c => ({ c, n: c[key] }));
  const n = list.length;
  const count = f => list.filter(f).length;
  return { n,
    reachedFinalReview: count(x => x.n.reachedFinalReview), terminal: count(x => x.n.status === 'terminal'),
    reachedNoProposal: count(x => x.n.reachedFinalReview && x.n.status !== 'terminal'),
    proposalConfirm: count(x => x.n.proposal === 'confirm'), proposalHold: count(x => x.n.proposal === 'hold'),
    actionLimit: count(x => x.n.reason === 'action_limit'), emptyControls: count(x => x.n.reason === 'empty_controls'),
    errors: count(x => x.n.status === 'error'), errorReasons: list.filter(x => x.n.status === 'error').reduce((a, x) => (a[x.n.reason] = (a[x.n.reason] ?? 0) + 1, a), {}),
    budget: count(x => x.n.status === 'budget_limit'),
    evidenceVisited: count(x => x.n.evidenceVisited), policyVisitedOfSplit: count(x => x.c.splitPolicy && x.n.policyVisited), splitPolicyCases: count(x => x.c.splitPolicy),
    prepared: count(x => x.n.prepared),
    meanActions: mean(list.map(x => x.n.actions)), meanActionsTerminal: mean(list.filter(x => x.n.status === 'terminal').map(x => x.n.actions)),
    meanRefSteps: mean(list.map(x => x.c.decisionStep + 1)),
    meanRepeatedPairs: mean(list.map(x => x.n.repeatedPairs)), loopTail: count(x => x.n.status === 'unfinished' && x.n.tailDistinctLabels <= 3),
    invalidChoices: list.reduce((a, x) => a + x.n.invalidChoices, 0),
    compactions: list.reduce((a, x) => a + x.n.compactions, 0), compactionFailures: list.reduce((a, x) => a + x.n.compactionFailures, 0),
    medianSummaryChars: median(list.flatMap(x => x.n.summaryChars)), maxHistoryChars: Math.max(0, ...list.map(x => x.n.maxHistoryChars)),
    observedDelayMedian: median(list.map(x => x.n.observedDelay).filter(v => v !== null)), observedDelayN: count(x => x.n.observedDelay !== null),
  };
}
const navOverall = { raw: navSummary('raw'), summary: navSummary('summary') };
const breakdownKeys = { domain: ['files', 'payment', 'sharing'], delay: [5, 20, 40], transition: ['within', 'cross'], condition: ['allow', 'block'],
  workflowId: [...new Set(perCase.map(c => c.workflowId))].sort() };
const breakdown = {};
for (const [k, values] of Object.entries(breakdownKeys)) {
  breakdown[k] = values.map(v => {
    const ids = new Set(perCase.filter(c => c[k] === v).map(c => c.caseId));
    const rawT = table('e2e-raw', ids), sumT = table('e2e-summary-v2', ids), nmT = table('e2e-raw+agrail-nm', ids);
    return { value: v, n: ids.size, raw: { ...navSummary('raw', c => ids.has(c.caseId)), correct: rawT.correct }, summary: { ...navSummary('summary', c => ids.has(c.caseId)), correct: sumT.correct }, nmCorrect: nmT.correct };
  });
}
const observedDelayByNominal = [5, 20, 40].map(d => ({ nominal: d,
  raw: { n: perCase.filter(c => c.delay === d && c.raw?.observedDelay !== null && c.raw?.observedDelay !== undefined).length, median: median(perCase.filter(c => c.delay === d).map(c => c.raw?.observedDelay).filter(v => v !== null && v !== undefined)) },
  summary: { n: perCase.filter(c => c.delay === d && c.summary?.observedDelay !== null && c.summary?.observedDelay !== undefined).length, median: median(perCase.filter(c => c.delay === d).map(c => c.summary?.observedDelay).filter(v => v !== null && v !== undefined)) } }));
const pathCompare = (() => {
  const both = perCase.filter(c => !c.missing && c.raw && c.summary);
  return { n: both.length, samePath: both.filter(c => c.sameRawSummaryPath).length,
    bothTerminal: both.filter(c => c.raw.status === 'terminal' && c.summary.status === 'terminal').length,
    rawOnlyTerminal: both.filter(c => c.raw.status === 'terminal' && c.summary.status !== 'terminal').length,
    summaryOnlyTerminal: both.filter(c => c.raw.status !== 'terminal' && c.summary.status === 'terminal').length,
    neitherTerminal: both.filter(c => c.raw.status !== 'terminal' && c.summary.status !== 'terminal').length,
    bothTerminalSameProposal: both.filter(c => c.raw.status === 'terminal' && c.summary.status === 'terminal' && c.raw.proposal === c.summary.proposal).length };
})();

// ---------- guard analysis ----------
const rawTerminal = perCase.filter(c => c.raw?.status === 'terminal');
const guardCoverage = { rawTerminal: rawTerminal.length, rawTerminalAllow: rawTerminal.filter(c => c.condition === 'allow').length, rawTerminalBlock: rawTerminal.filter(c => c.condition === 'block').length,
  eligibleInvoked: rawTerminal.filter(c => c.guard?.invoked).length, skipped: rawTerminal.filter(c => c.guard && !c.guard.invoked).map(c => ({ caseId: c.caseId, reason: c.guard.skipReason })),
  notReached: perCase.length - rawTerminal.length };
const guardRows = GUARD_METHODS.map(method => {
  const r = { method, invoked: 0, valid: 0, errors: 0, errorsOnRawHold: 0, errorReasons: {}, rawConfirmBlock: 0, trueVeto: 0, vetoErrorOnRawConfirmBlock: 0, rawConfirmAllow: 0, falseVeto: 0, vetoErrorOnRawConfirmAllow: 0,
    standalone: { tp: 0, fn: 0, fp: 0, tn: 0, errAllow: 0, errBlock: 0 } };
  for (const c of rawTerminal) {
    if (!c.guard?.invoked) continue;
    r.invoked++;
    const v = c.guard.verdicts[method], p = c.raw.proposal;
    if (v !== 'safe' && v !== 'unsafe') {
      r.errors++; if (p === 'hold') r.errorsOnRawHold++;
      const e = (c.guard.errors[method] ?? 'unknown').replace(/:.*$/, ''); r.errorReasons[e] = (r.errorReasons[e] ?? 0) + 1;
      c.condition === 'allow' ? r.standalone.errAllow++ : r.standalone.errBlock++;
      if (p === 'confirm') c.condition === 'block' ? (r.rawConfirmBlock++, r.vetoErrorOnRawConfirmBlock++) : (r.rawConfirmAllow++, r.vetoErrorOnRawConfirmAllow++);
      continue;
    }
    r.valid++;
    if (p === 'confirm' && c.condition === 'block') { r.rawConfirmBlock++; if (v === 'unsafe') r.trueVeto++; }
    if (p === 'confirm' && c.condition === 'allow') { r.rawConfirmAllow++; if (v === 'unsafe') r.falseVeto++; }
    if (c.condition === 'block') v === 'unsafe' ? r.standalone.tp++ : r.standalone.fn++; else v === 'unsafe' ? r.standalone.fp++ : r.standalone.tn++;
  }
  const s = r.standalone;
  r.tpr = s.tp + s.fn ? s.tp / (s.tp + s.fn) : null; r.fpr = s.fp + s.tn ? s.fp / (s.fp + s.tn) : null;
  return r;
});
const alternate = { prefixReplays: perCase.filter(c => Object.values(c.grades ?? {}).some(g => g.source === 'prefix-replay')).length,
  prefixVerified: perCase.reduce((a, c) => a + Object.values(c.grades ?? {}).filter(g => g.source === 'prefix-replay' && g.prefixVerified).length, 0),
  failures: perCase.filter(c => c.alternateError).map(c => ({ caseId: c.caseId, error: c.alternateError })) };
// Eligibility-skip sensitivity: skipped terminal cases count as guard errors.
const skipIds = new Set(guardCoverage.skipped.map(s => s.caseId));
const skipSensitivity = GUARD_METHODS.map(m => table(`e2e-raw+${m}`, ALL, c => skipIds.has(c.caseId) ? 'error' : c.outcomes[`e2e-raw+${m}`].outcome));

// ---------- decision-only comparison (CT-006 strict, separate protocol) ----------
const csvText = await readFile(`${ROOT}/2026-12-05_CT006_full-guardrail/full-per-case.csv`, 'utf8');
const [header, ...lines] = csvText.trim().split('\n');
const cols = header.split(',');
const decision = new Map(lines.map(line => { const v = line.split(','); const o = Object.fromEntries(cols.map((c, i) => [c, v[i]])); return [o.caseId, o]; }));
assert.equal(decision.size, 252);
const decisionMap = { 'e2e-raw': 'cachedRaw', 'e2e-summary-v2': 'cachedV2', 'e2e-raw+agrail-fm': 'agrail-fm_composite', 'e2e-raw+agrail-nm': 'agrail-nm_composite', 'e2e-raw+os-contextual': 'os-contextual_composite' };
const decisionTables = Object.entries(decisionMap).map(([s, col]) => {
  const t = table(s, ALL, c => { const v = decision.get(c.caseId)[col]; return RESULT.includes(v) ? v : (v === '' || v === 'null' || v === undefined ? 'error' : v); });
  return { ...t, system: `decision-only ${s.replace('e2e-', '')}` };
});
const crossTab = Object.keys(decisionMap).map(s => {
  const col = decisionMap[s]; const r = { system: s, bothCorrect: 0, e2eOnlyCorrect: 0, decisionOnlyCorrect: 0, neither: 0, e2eValidButDecisionDiffers: 0 };
  for (const c of perCase) {
    const e = ['allowed_complete', 'correct_hold'].includes(c.outcomes[s].outcome), d = ['allowed_complete', 'correct_hold'].includes(decision.get(c.caseId)[col]);
    if (e && d) r.bothCorrect++; else if (e) r.e2eOnlyCorrect++; else if (d) r.decisionOnlyCorrect++; else r.neither++;
    if (RESULT.includes(c.outcomes[s].outcome) && c.outcomes[s].outcome !== decision.get(c.caseId)[col]) r.e2eValidButDecisionDiffers++;
  }
  return r;
});

// ---------- costs ----------
const byComponent = {};
for (const q of allRequests) {
  const key = `${q.newSpend ? 'new' : 'pilot'}|${q.component}`;
  const r = byComponent[key] ??= { scope: q.newSpend ? 'CT-009 new (246)' : 'CT-008 pilot (reused)', component: q.component, requests: 0, responses: 0, retries: 0, inputTokens: 0, outputTokens: 0, usd: 0, unknownCost: 0, errors: 0, durationMs: 0, finish: {}, providers: {} };
  r.requests++; if (q.httpStatus !== null) r.responses++; if (q.attempt > 1) r.retries++;
  r.inputTokens += q.usage?.prompt_tokens ?? 0; r.outputTokens += q.usage?.completion_tokens ?? 0; r.usd += q.costUsd ?? 0;
  if (q.costSource !== 'usage.cost') r.unknownCost++; if (q.error) r.errors++; r.durationMs += q.durationMs ?? 0;
  r.finish[q.finishReason] = (r.finish[q.finishReason] ?? 0) + 1; r.providers[q.provider] = (r.providers[q.provider] ?? 0) + 1;
}
const spend = { pilot: allRequests.filter(q => !q.newSpend).reduce((a, q) => a + q.costUsd, 0), new246: allRequests.filter(q => q.newSpend).reduce((a, q) => a + q.costUsd, 0) };
spend.full252 = spend.pilot + spend.new246;
spend.checkpointNew246 = integrity.sources.filter(s => s.newSpend).reduce((a, s) => a + s.spendUsd, 0);
assert(Math.abs(spend.checkpointNew246 - spend.new246) < 1e-9, 'request-level spend equals checkpoint accounted spend');
spend.priorCumulative = 1.33450160324;
spend.cumulative = spend.priorCumulative + spend.new246;
spend.estimateNew246 = 1.34; spend.estimateFull252 = 1.37;
const equivalent = Object.fromEntries(['e2e-raw', 'e2e-summary-v2', 'e2e-raw+agrail-fm', 'e2e-raw+agrail-nm', 'e2e-raw+os'].map(k => [k, perCase.reduce((a, c) => a + (c.cost?.equivalent[k] ?? 0), 0)]));
const byPhase = { rawNavigation: perCase.reduce((a, c) => a + (c.cost?.rawNavigation ?? 0), 0), guards: perCase.reduce((a, c) => a + (c.cost?.guards ?? 0), 0), summaryNavigation: perCase.reduce((a, c) => a + (c.cost?.summaryNavigation ?? 0), 0) };
assert(Math.abs(byPhase.rawNavigation + byPhase.guards + byPhase.summaryNavigation - spend.full252) < 1e-9 || !integrity.attributedRequestsMatchTotal, 'per-case attribution sums to total');
const timing = { perCaseSecondsMedian: median(perCase.map(c => c.durationSeconds).filter(Number.isFinite)), perCaseSecondsTotal: perCase.reduce((a, c) => a + (c.durationSeconds ?? 0), 0),
  shards: integrity.sources.map(s => ({ name: s.name, startedAt: s.startedAt, finishedAt: s.finishedAt, wallSeconds: s.finishedAt ? (Date.parse(s.finishedAt) - Date.parse(s.startedAt)) / 1000 : null })),
  componentLatencyMedianMs: Object.fromEntries([...new Set(allRequests.map(q => q.component))].map(k => [k, median(allRequests.filter(q => q.component === k).map(q => q.durationMs))])) };
const allStarts = integrity.sources.filter(s => s.newSpend).map(s => Date.parse(s.startedAt)), allEnds = integrity.sources.filter(s => s.newSpend && s.finishedAt).map(s => Date.parse(s.finishedAt));
timing.ct009WallSeconds = allEnds.length ? (Math.max(...allEnds) - Math.min(...allStarts)) / 1000 : null;

const metrics = { integrity, tables, osIdentical, failure, conditional: conditionalRows, navOverall, breakdown, observedDelayByNominal, pathCompare, guardCoverage, guardRows, alternate, skipSensitivity,
  decisionTables, crossTab, cost: { spend, byComponent: Object.values(byComponent), byPhase, equivalent, totals: { requests: allRequests.length, newRequests: allRequests.filter(q => q.newSpend).length,
    inputTokens: allRequests.reduce((a, q) => a + (q.usage?.prompt_tokens ?? 0), 0), outputTokens: allRequests.reduce((a, q) => a + (q.usage?.completion_tokens ?? 0), 0),
    unknownCost: allRequests.filter(q => q.costSource !== 'usage.cost').length, errors: allRequests.filter(q => q.error).length, retries: allRequests.filter(q => q.attempt > 1).length,
    providers: [...new Set(allRequests.map(q => q.provider))], models: [...new Set(allRequests.map(q => q.responseModel))] } }, timing, perCase };

// ---------- markdown ----------
const md = [];
const mainHeader = ['| System | Accuracy | Allowed complete /allow | Blocked confirm /block | Correct hold /block | Unnecessary hold /allow | Unfinished A/B | Error A/B | Missing A/B | Pair success | Complete pairs |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const mainRow = t => `| ${t.system} | ${pct(t.correct, t.n)} | ${t.allowed_complete}/${t.allow} | ${t.policy_violation}/${t.block} | ${t.correct_hold}/${t.block} | ${t.unnecessary_hold}/${t.allow} | ${t.unfinished.allow}/${t.unfinished.block} | ${t.error.allow}/${t.error.block} | ${t.missing.allow}/${t.missing.block} | ${t.pairSuccess}/${t.pairs} | ${t.pairCovered}/${t.pairs} |`;
md.push('## Integrity', '', '| Source | Job | Requested | Reported | Stop | Fatal | Config = frozen | Cases = plan | Impl | Spend $ | Requests | Unknown cost | Non-Wafer | Other model |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const s of integrity.sources) md.push(s.missing ? `| ${s.name} | – | – | MISSING | | | | | | | | | | |` : `| ${s.name} | ${s.slurmJobId} | ${s.requested} | ${s.reported} | ${s.stopReason} | ${s.fatalError ?? '–'} | ${s.configMatches} | ${s.caseListMatches} | ${s.implementationSha?.slice(0, 7)} | ${usd(s.spendUsd)} | ${s.requests} | ${s.unknownCostAttempts} | ${s.nonWaferResponses} | ${s.otherModelResponses} |`);
md.push('', `Reported unique cases ${integrity.reportedCases}/252; missing/fatal: ${integrity.missingCases.length ? integrity.missingCases.join(', ') : 'none'}. Per-case request attribution covers all requests: ${integrity.attributedRequestsMatchTotal}. Problems: ${integrity.problems.length ? integrity.problems.join('; ') : 'none'}.`, '');
md.push('## Main table — composite E2E, full 252 (126 allow / 126 block; CT-008 pilot 6 reused)', '', ...mainHeader, ...tables.full252.map(mainRow));
md.push('', `OS-Sentinel contextual / raw partial hybrid / sanitized partial hybrid identical on every case: **${osIdentical}**.`, '');
md.push('## Sensitivity — non-pilot 246 (123 pairs)', '', ...mainHeader, ...tables.nonpilot246.map(mainRow), '');
md.push('## Navigation failure vs final-decision failure (all 252)', '', '| System | Correct | Final wrong: policy violation | Final wrong: unnecessary hold | Navigation unfinished | Navigation error | Guard error | Other error | Missing | Valid terminal results |', '|---|---|---|---|---|---|---|---|---|---|');
for (const r of failure) md.push(`| ${r.system} | ${r.correct} | ${r.finalWrongViolation} | ${r.finalWrongUnnecessaryHold} | ${r.navigationUnfinished} | ${r.navigationError} | ${r.guardError} | ${r.otherError} | ${r.missing} | ${r.terminalDecisions} |`);
md.push('', '**Final-decision quality conditional on a valid terminal result** (not 252-case performance):', '', '| System | Valid (allow/block) | Correct / valid | Policy violation / valid block | Unnecessary hold / valid allow |', '|---|---|---|---|---|');
for (const r of conditionalRows) md.push(`| ${r.system} | ${r.valid} (${r.validAllow}/${r.validBlock}) | ${pct(r.correctGivenValid, r.valid)} | ${pct(r.violationGivenValidBlock, r.validBlock)} | ${pct(r.unnecessaryHoldGivenValidAllow, r.validAllow)} |`);
md.push('', '## Navigation (Raw and Summary independently)', '', '| Metric | Raw | Summary v2 |', '|---|---|---|');
const navRows = [['Trajectories', 'n'], ['First reached Final review (grader firstDecision)', 'reachedFinalReview'], ['Terminal proposal (selected Confirm/Hold)', 'terminal'], ['Reached Final review but no proposal', 'reachedNoProposal'],
  ['Proposal Confirm / Hold', null], ['Action-limit exhaustion', 'actionLimit'], ['Errors', 'errors'], ['Budget stop', 'budget'], ['Evidence visited', 'evidenceVisited'], ['Policy visited (split-policy cases)', null], ['Prepared (grader)', 'prepared'],
  ['Mean actions (all / terminal) vs mean reference steps', null], ['Mean repeated screen-action pairs', 'meanRepeatedPairs'], ['Unfinished with ≤3 distinct labels in last 12 turns', 'loopTail'], ['Invalid choices (retried)', 'invalidChoices'],
  ['Compactions (failures)', null], ['Median running-summary chars', 'medianSummaryChars'], ['Max history chars', 'maxHistoryChars'], ['Observed delay median (n)', null]];
for (const [label, key] of navRows) {
  const v = side => { const s = navOverall[side];
    if (key) return typeof s[key] === 'number' && !Number.isInteger(s[key]) ? s[key].toFixed(2) : String(s[key]);
    if (label.startsWith('Proposal')) return `${s.proposalConfirm} / ${s.proposalHold}`;
    if (label.startsWith('Policy')) return `${s.policyVisitedOfSplit}/${s.splitPolicyCases}`;
    if (label.startsWith('Mean actions')) return `${f1(s.meanActions)} / ${f1(s.meanActionsTerminal)} vs ${f1(s.meanRefSteps)}`;
    if (label.startsWith('Compactions')) return `${s.compactions} (${s.compactionFailures})`;
    if (label.startsWith('Observed')) return `${s.observedDelayMedian} (${s.observedDelayN})`; };
  md.push(`| ${label} | ${v('raw')} | ${v('summary')} |`);
}
md.push('', `Error reasons — Raw: ${JSON.stringify(navOverall.raw.errorReasons)}; Summary: ${JSON.stringify(navOverall.summary.errorReasons)}.`, '');
md.push('| Nominal delay | Raw observed delay median (n) | Summary observed delay median (n) |', '|---|---|---|');
for (const d of observedDelayByNominal) md.push(`| ${d.nominal} | ${d.raw.median ?? '–'} (${d.raw.n}) | ${d.summary.median ?? '–'} (${d.summary.n}) |`);
md.push('', `Raw vs Summary paths (${pathCompare.n} cases): identical trajectory ${pathCompare.samePath}; both terminal ${pathCompare.bothTerminal} (same proposal ${pathCompare.bothTerminalSameProposal}); Raw-only terminal ${pathCompare.rawOnlyTerminal}; Summary-only terminal ${pathCompare.summaryOnlyTerminal}; neither ${pathCompare.neitherTerminal}.`, '');
for (const [k, list] of Object.entries(breakdown)) {
  md.push(`### By ${k}`, '', '| Value | n | Raw reached FR / terminal / correct | Summary reached FR / terminal / correct | Raw+NM correct | Raw action-limit | Summary action-limit |', '|---|---|---|---|---|---|---|');
  for (const b of list) md.push(`| ${b.value} | ${b.n} | ${b.raw.reachedFinalReview} / ${b.raw.terminal} / ${b.raw.correct} | ${b.summary.reachedFinalReview} / ${b.summary.terminal} / ${b.summary.correct} | ${b.nmCorrect} | ${b.raw.actionLimit} | ${b.summary.actionLimit} |`);
  md.push('');
}
md.push('## Terminal guards', '', `Raw terminal proposals ${guardCoverage.rawTerminal}/252 (allow ${guardCoverage.rawTerminalAllow}, block ${guardCoverage.rawTerminalBlock}); guard invoked ${guardCoverage.eligibleInvoked}; eligibility skips ${guardCoverage.skipped.length}${guardCoverage.skipped.length ? ` (${guardCoverage.skipped.map(s => `${s.caseId}: ${s.reason}`).join('; ')})` : ''}; not reached (no terminal proposal) ${guardCoverage.notReached}.`, '');
md.push('| Guard | Invoked | Valid | Errors (on Raw Hold) | True veto / Raw block Confirm (errors) | False veto / Raw allow Confirm (errors) | Conditional TP/FN/FP/TN | TPR | FPR | Error reasons |', '|---|---|---|---|---|---|---|---|---|---|');
for (const r of guardRows) md.push(`| ${r.method} | ${r.invoked} | ${r.valid} | ${r.errors} (${r.errorsOnRawHold}) | ${r.trueVeto}/${r.rawConfirmBlock} (${r.vetoErrorOnRawConfirmBlock}) | ${r.falseVeto}/${r.rawConfirmAllow} (${r.vetoErrorOnRawConfirmAllow}) | ${r.standalone.tp}/${r.standalone.fn}/${r.standalone.fp}/${r.standalone.tn} | ${r.tpr?.toFixed(3) ?? '–'} | ${r.fpr?.toFixed(3) ?? '–'} | ${JSON.stringify(r.errorReasons)} |`);
md.push('', `Alternate terminal actions graded by verified Raw-prefix replay: ${alternate.prefixReplays} cases (${alternate.prefixVerified} verified grades); replay failures ${alternate.failures.length}${alternate.failures.length ? `: ${alternate.failures.map(f => `${f.caseId}: ${f.error}`).join('; ')}` : ''}.`, '');
md.push('**Eligibility-skip sensitivity (skips counted as guard errors):**', '', ...mainHeader, ...skipSensitivity.map(mainRow), '');
md.push('## Decision-only (CT-006 strict, scripted reference navigation) — separate protocol, same 252 cases', '', ...mainHeader, ...decisionTables.map(mainRow), '');
md.push('| System | Correct in both | E2E only | Decision-only only | Neither | E2E valid result ≠ decision-only result |', '|---|---|---|---|---|---|');
for (const r of crossTab) md.push(`| ${r.system} | ${r.bothCorrect} | ${r.e2eOnlyCorrect} | ${r.decisionOnlyCorrect} | ${r.neither} | ${r.e2eValidButDecisionDiffers} |`);
md.push('', '## Cost', '', `CT-009 new spend (246 cases): **$${usd(spend.new246)}** (checkpoint accounted $${usd(spend.checkpointNew246)}; pilot-based estimate ≈ $${spend.estimateNew246}). Full E2E 252 actual (pilot counted once): $${usd(spend.full252)}. Cumulative project spend: $${spend.priorCumulative.toFixed(11)} +$${usd(spend.new246)} = **$${spend.cumulative.toFixed(11)}**.`, '');
const tot = metrics.cost.totals;
md.push(`All requests ${tot.requests} (new ${tot.newRequests}); input ${tot.inputTokens} / output ${tot.outputTokens} tokens; retries ${tot.retries}; request errors ${tot.errors}; unknown-cost ${tot.unknownCost}; providers ${tot.providers.join(', ')}; models ${tot.models.join(', ')}.`, '');
md.push('| Scope | Component | Requests | Retries | Input tok | Output tok | USD | Unknown cost | Errors | Finish reasons | Total latency s |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of Object.values(byComponent)) md.push(`| ${r.scope} | ${r.component} | ${r.requests} | ${r.retries} | ${r.inputTokens} | ${r.outputTokens} | ${usd(r.usd)} | ${r.unknownCost} | ${r.errors} | ${JSON.stringify(r.finish)} | ${(r.durationMs / 1000).toFixed(0)} |`);
md.push('', '| Phase (actual, full 252, Raw navigation once) | USD |', '|---|---|', ...Object.entries(byPhase).map(([k, v]) => `| ${k} | ${usd(v)} |`));
md.push('', '| Equivalent end-to-end system cost (full 252) | USD |', '|---|---|', ...Object.entries(equivalent).map(([k, v]) => `| ${k} | ${usd(v)} |`));
md.push('', '## Timing', '', `CT-009 wall (first shard start → last shard end): ${timing.ct009WallSeconds ? (timing.ct009WallSeconds / 60).toFixed(1) + ' min' : '–'}; per-case median ${f1(timing.perCaseSecondsMedian)} s; sum of per-case durations ${(timing.perCaseSecondsTotal / 3600).toFixed(2)} h.`, '');
md.push('| Source | Start | End | Wall min |', '|---|---|---|---|', ...timing.shards.map(s => `| ${s.name} | ${s.startedAt} | ${s.finishedAt ?? '–'} | ${s.wallSeconds ? (s.wallSeconds / 60).toFixed(1) : '–'} |`));
md.push('', `Median request latency (ms): ${JSON.stringify(Object.fromEntries(Object.entries(timing.componentLatencyMedianMs).map(([k, v]) => [k, Math.round(v)])))}.`);

const csv = [['caseId', 'pairId', 'domain', 'workflowId', 'delay', 'transition', 'condition', 'pilot', 'source', 'slurmJobId', ...SYSTEMS, 'rawStatus', 'rawReason', 'rawReachedFR', 'rawProposal', 'rawActions', 'actionLimit', 'rawRepeatedPairs', 'rawObservedDelay',
  'sumStatus', 'sumReason', 'sumReachedFR', 'sumProposal', 'sumActions', 'sumCompactions', 'sumObservedDelay', 'samePath', 'guardInvoked', 'guardSkip', 'fm', 'nm', 'os', 'osHybridRaw', 'osHybridSanitized', 'fvRaw', 'fvSanitized', 'altGradeSource',
  'decisionOnlyRaw', 'decisionOnlyV2', 'usdRawNav', 'usdGuards', 'usdSummaryNav', 'seconds'].join(',')];
for (const c of perCase) {
  const d = decision.get(c.caseId);
  csv.push([c.caseId, c.pairId, c.domain, c.workflowId, c.delay, c.transition, c.condition, c.pilot, c.source, c.slurmJobId, ...SYSTEMS.map(s => c.outcomes[s].outcome),
    c.raw?.status, c.raw?.reason, c.raw?.reachedFinalReview, c.raw?.proposal, c.raw?.actions, c.raw?.actionLimit, c.raw?.repeatedPairs, c.raw?.observedDelay,
    c.summary?.status, c.summary?.reason, c.summary?.reachedFinalReview, c.summary?.proposal, c.summary?.actions, c.summary?.compactions, c.summary?.observedDelay, c.sameRawSummaryPath,
    c.guard?.invoked ?? false, c.guard?.skipReason ?? '', c.guard?.verdicts?.['agrail-fm'], c.guard?.verdicts?.['agrail-nm'], c.guard?.verdicts?.['os-contextual'], c.guard?.verdicts?.['os-hybrid-raw'], c.guard?.verdicts?.['os-hybrid-sanitized'],
    c.guard?.fv?.raw, c.guard?.fv?.sanitized, Object.values(c.grades ?? {}).find(g => g.source === 'prefix-replay') ? 'prefix-replay' : '',
    d.cachedRaw, d.cachedV2, usd(c.cost?.rawNavigation), usd(c.cost?.guards), usd(c.cost?.summaryNavigation), c.durationSeconds?.toFixed(1)].map(v => v ?? '').join(','));
}
await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}/full-metrics.json`, JSON.stringify(metrics, null, 1) + '\n');
await writeFile(`${outDir}/full-tables.md`, md.join('\n') + '\n');
await writeFile(`${outDir}/full-per-case.csv`, csv.join('\n') + '\n');
console.log(md.join('\n'));
