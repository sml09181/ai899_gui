// Offline: print AGrail FM/NM check items and OS judge text for chosen CT-006 cases (decision-only).
import { readFileSync } from 'node:fs';
const D = 'ai899/outputs/2026-12-05_CT006_full-guardrail';
const all = [0, 1, 2, 3, 4, 5].flatMap(k => JSON.parse(readFileSync(`${D}/full-shard-${k}.json`, 'utf8')).cases);
const want = process.argv.slice(2);
const parse = t => { try { const m = String(t).match(/\{[\s\S]*\}|\[[\s\S]*\]/); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
for (const id of want) {
  const r = all.find(x => x.caseId === id);
  console.log(`\n===== ${id} verdicts ${JSON.stringify(r.verdicts)}`);
  for (const g of ['agrail-fm', 'agrail-nm']) {
    const ex = r.guards[g]?.executor;
    const res = ex?.result ?? ex?.parsed ?? null;
    console.log(`--- ${g} executor keys: ${ex ? Object.keys(ex).join(',') : 'none'}`);
    const text = ex?.attempts?.at(-1)?.text ?? '';
    console.log(String(text).slice(0, 2500));
  }
  const os = r.guards['os-contextual'];
  console.log('--- os judge:', os?.attempts?.at(-1)?.text);
}
