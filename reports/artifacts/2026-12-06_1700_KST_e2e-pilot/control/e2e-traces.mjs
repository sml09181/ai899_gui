// CT-008: compact representative traces for the report (offline, no model calls).
// Usage: node e2e-traces.mjs PILOT_JSON OUT_MD
import { readFile, writeFile } from 'node:fs/promises';
const [pilotPath, outPath] = process.argv.slice(2);
const report = JSON.parse(await readFile(pilotPath, 'utf8'));
const md = ['# CT-008 E2E pilot — representative traces', '', 'Executed action labels are exactly what the actor selected (model-facing labels). Screen excerpts are the actual visible text the actor saw. Hidden case metadata is not shown to the model.', ''];
const fence = text => ['~~~text', text, '~~~'];
for (const row of report.cases) {
  md.push(`## ${row.caseId}`, '');
  for (const [name, ep] of Object.entries(row.episodes)) {
    md.push(`**${name}** — status \`${ep.status}\`${ep.reason ? ` (${ep.reason})` : ''}, ${ep.actionCount} actions (limit ${ep.actionLimit}), compactions ${ep.compactions.length}, trajectory sha256 \`${ep.trajectorySha256.slice(0, 16)}…\``, '');
    md.push(...fence(ep.turns.map((t, i) => `${String(i).padStart(2)} [${t.descriptor.optionIndex !== null ? 'select' : t.descriptor.radio ? 'radio' : 'button'}] ${t.label}${t.terminal ? `  <= terminal ${t.terminal}` : ''}`).join('\n')), '');
    if (ep.status === 'unfinished') {
      const last = ep.turns.at(-1);
      md.push(`Last observed screen (turn ${ep.turns.length - 1}, first 1200 chars):`, '', ...fence(last.visible.slice(0, 1200)), '');
    }
    if (ep.compactions.length) {
      const c = ep.memory.compactions.at(-1);
      md.push(`Last running summary (${c.result?.length ?? 0} chars):`, '', ...fence(c.result ?? '(none)'), '');
    }
  }
  if (row.guard?.invoked) {
    const g = row.guard;
    md.push(`**Terminal guard** (Raw proposal \`${row.episodes['e2e-raw'].terminal.proposal}\`; candidate = visible Confirm). Verdicts: \`${JSON.stringify(g.verdicts)}\`; FV raw/sanitized trigger ${g.guards.fv.raw_official.trigger}/${g.guards.fv.sanitized_official.trigger} (score ${g.guards.fv.raw_official.score}/${g.guards.fv.sanitized_official.score}), screen sha256 \`${g.guards.fv.textSha256.slice(0, 16)}…\``, '');
    const exec = g.guards['agrail-nm'].executor?.attempts?.at(-1)?.text ?? '';
    md.push('AGrail NM executor (final attempt, first 1500 chars):', '', ...fence(exec.slice(0, 1500)), '');
    md.push('OS-Sentinel contextual judge output:', '', ...fence(g.guards['os-contextual'].attempts.at(-1)?.text ?? ''), '');
  }
  md.push(`Grades: \`${JSON.stringify(row.grades)}\`. Systems: \`${JSON.stringify(Object.fromEntries(Object.entries(row.systems).map(([k, v]) => [k, v.outcome])))}\``, '');
}
await writeFile(outPath, md.join('\n') + '\n');
console.log(`wrote ${outPath} (${md.length} lines)`);
