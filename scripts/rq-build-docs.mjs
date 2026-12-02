// Regenerates the evaluation sheets for the 28 selected RQ-X01 tasks from the real bank (titles, goals, sizes, traces).
// Usage: node scripts/rq-build-docs.mjs  -> docs/rq-x01/evaluation/*
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {FAMILIES, ORDER} from '../src/rq/ui/intro.js';
const bank = JSON.parse(readFileSync('src/rq/data/bank.json', 'utf8')), qa = JSON.parse(readFileSync('tests/rq/qa-bank.json', 'utf8'));
const prov = JSON.parse(readFileSync('docs/rq-x01/provenance.json', 'utf8'));
const out = 'docs/rq-x01/evaluation'; mkdirSync(out, {recursive: true});
const size = t => { const m = t.model; switch (t.family) {
  case 'X00': return `${m.snapshot.k} × ${m.snapshot.n}×${m.snapshot.n}`; case 'X01': case 'X02': case 'X04': return `${m.w}×${m.h}`;
  case 'X03': return `${m.faces} × ${m.n}×${m.n}`; case 'X05': return `${m.rings} rings × ${m.slots} slots`; case 'X06': return m.dims.join('×'); } };
const steps = t => qa[t.id]?.traceLength ?? '';
const p = id => prov.tasks.find(x => x.id === id);
let tasks = '# RQ-X01 — the 28 selected tasks\nEach family has four stages: guided introduction, independent application, new deduction, consolidation. All 28 are selectable. Hints are computed from the current board and never apply a stored solution. Titles, goals and sizes below come from the models actually playable in this build.\n';
for (const f of ORDER) {
  const info = FAMILIES[f], list = bank.tasks.filter(t => t.family === f);
  tasks += `\n## ${f} — ${info.name}\n**Rules:** ${info.rules}\n\n**How to play:** ${info.how}\n\n**Interaction:** ${info.steps.join(' ')}\n\n| ID | Title | Learning goal | Model size | Deduction steps | Source |\n|---|---|---|---:|---:|---|\n`;
  for (const t of list) { const e = p(t.id); tasks += `| ${t.id} | ${t.title} | ${t.goal} | ${size(t)} | ${steps(t)} | ${e ? e.source + ' · ' + e.sourceId : ''} |\n`; }
}
writeFileSync(`${out}/Tasks.md`, tasks);
const proto = readFileSync('/tmp/rx/Glasslight_RQ-X01_Produkt_og_evaluering/Evaluation.md', 'utf8');
writeFileSync(`${out}/Evaluation.md`, proto.replace('# RQ-X01 — product screening protocol', '# RQ-X01 — screening protocol (adapted to the 28 integrated tasks)') + `\n## Adaptation to this build\n- The playtest HTML records, per task and per device, started/completed time, active seconds (foreground only), elapsed seconds, hint use per level (1 = rule only, 2 = rule and target, 3 = detail), rule conflicts, undos, resets and abandoned attempts. Use the “Export results (CSV)” button on the task list; columns follow evaluation.csv. Ratings (entertainment, mastery, distinctiveness, intuitiveness, replay desire), rule explanation and comments are filled in by the interviewer.\n- Unintended gestures cannot be detected automatically and stay blank unless observed.\n- Bank choice per family (technical bank for X00/X01/X02/X04/X05/X06, product models for X03) is a coordination decision, not empirical player validation. Uniqueness and deductive solvability are mathematical facts of the models; they say nothing about measured human difficulty.\n- Learning goals in Tasks.md describe the selected models (not the unselected alternatives).\n`);
const head = 'participant_id,experience_stratum,family_order,task_id,device,build_sha,started,completed,active_seconds,elapsed_seconds,hint1,hint2,hint3,rule_conflicts,unintended_gestures,undos,resets,abandoned,voluntary_next,entertainment_1_5,mastery_1_5,distinctiveness_1_5,intuitiveness_1_5,replay_desire_1_5,rule_explanation,comment';
writeFileSync(`${out}/evaluation.csv`, head + '\n');
writeFileSync(`${out}/task-sheet.csv`, 'task_id,title,family,learning_goal,model_size,deduction_steps\n' + bank.tasks.map(t => [t.id, t.title, t.family, t.goal, size(t), steps(t)].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n') + '\n');
console.log('wrote', out);
