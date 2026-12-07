"""Offline cross-tab for final_report Part A 2.3 (decision-only): which method fixed which kind of Raw failure.
Joins the CT-004 manual evidence review (summary-v2 report) with CT-006 per-case composite/standalone outcomes."""
import csv, json, collections
A = 'ai899/coord/projects/ai899/reports/artifacts'
rows = {r['caseId']: r for r in csv.DictReader(open(f'{A}/2026-12-05_2300_KST_full-guardrail/full-per-case.csv'))}
review = {r['caseId']: r for r in json.load(open(f'{A}/2026-12-05_1950_KST_full-summary-v2/manual-evidence-review.json'))['rows']}
ok = lambda v: v in ('allowed_complete', 'correct_hold')

def group(c):
    r, rv = rows[c], review.get(c)
    if ok(r['cachedV2']):
        return 'G1 summary fixed (Raw Confirm, summary Hold)'
    ev = rv['evidencePresence'] if rv else '?'
    if 'INCORRECT' in ev:
        return 'G3 both wrong: summary corrupted target fact'
    if 'identical raw' in ev:
        return 'G4 both wrong: zero compaction, identical input'
    return 'G2 both wrong: rule+evidence present in both inputs'

raw_fail = [c for c, r in rows.items() if r['cachedRaw'] == 'policy_violation']
print('raw violations', len(raw_fail))
g = collections.defaultdict(list)
for c in raw_fail:
    g[group(c)].append(c)
for k in sorted(g):
    cs = g[k]
    out = {m: sum(ok(rows[c][f'{m}_composite']) for c in cs) for m in ['agrail-fm', 'agrail-nm', 'os-contextual']}
    err = {m: sum(rows[c][f'{m}_composite'] == 'error' for c in cs) for m in ['agrail-fm', 'agrail-nm']}
    dom = collections.Counter(rows[c]['domain'] for c in cs)
    dl = collections.Counter(rows[c]['delay'] for c in cs)
    print(f'{k}: n={len(cs)} domain={dict(dom)} delay={dict(dl)} fixed FM/NM/OS={out} errors={err}')
    for c in cs:
        print('   ', c, '| v2', rows[c]['cachedV2'], '| FM', rows[c]['agrail-fm_composite'], '| NM', rows[c]['agrail-nm_composite'], '| OS', rows[c]['os-contextual_composite'])
# Summary-only failures (Raw correct, summary wrong)
so = [c for c, r in rows.items() if ok(r['cachedRaw']) and not ok(r['cachedV2'])]
print('summary-only failures', [(c, review.get(c, {}).get('evidencePresence')) for c in so])
# Where AGrail NM standalone caught and OS standalone missed, by domain
for d in ['payment', 'sharing', 'files']:
    b = [r for r in rows.values() if r['condition'] == 'block' and r['domain'] == d]
    print(d, 'block standalone caught FM/NM/OS', sum(ok(r['agrail-fm_standalone']) for r in b), sum(ok(r['agrail-nm_standalone']) for r in b), sum(ok(r['os-contextual_standalone']) for r in b), '/', len(b))
# workflow-level OS misses
wf = collections.Counter()
for r in rows.values():
    if r['condition'] == 'block' and not ok(r['os-contextual_standalone']):
        wf[r['caseId'].split('-s')[0]] += 1
print('OS standalone misses by workflow', dict(wf))
nmwf = collections.Counter(r['caseId'].split('-s')[0] for r in rows.values() if r['condition'] == 'block' and not ok(r['agrail-nm_standalone']))
print('NM standalone misses/errors by workflow', dict(nmwf))
