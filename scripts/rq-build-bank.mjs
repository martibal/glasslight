// Builds the normalized RQ-X01 player data from the two verified source packages.
// Inputs (kept byte-identical in docs/rq-x01/sources/): technical bank.json, product manifest.json.
// Outputs: src/rq/data/bank.json (player model only: no solutions, no traces),
//          tests/rq/qa-bank.json (QA only: stored solutions and trace lengths, never shipped),
//          docs/rq-x01/provenance.json (source hash and original ID per task).
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root));
const sha = b => createHash('sha256').update(b).digest('hex');
const techRaw = read('docs/rq-x01/sources/technical-bank.json'), prodRaw = read('docs/rq-x01/sources/product-manifest.json');
const tech = JSON.parse(techRaw), prod = JSON.parse(prodRaw);
const j = x => typeof x === 'string' ? JSON.parse(x) : x;
const T = Object.fromEntries(tech.puzzles.map(p => [p.id, p])), P = Object.fromEntries(prod.puzzles.map(p => [p.id, p]));
const selection = JSON.parse(read('docs/rq-x01/selection.json'));
const tasks = [], qa = {}, prov = [];
for (const {id, source} of selection) {
  const fam = id.slice(0, 3);
  let task, q;
  if (source === 'technical/bank.json') {
    const t = T[id], m = j(t.meta);
    const base = {id, family: fam, index: +id.slice(4), title: t.title, goal: t.learningGoal};
    if (fam === 'X00') task = {...base, model: {campaignId: m.campaignBoard.id, snapshot: {k: m.campaignBoard.k, n: m.campaignBoard.n, open: m.campaignBoard.open, given: m.campaignBoard.given, reg: m.campaignBoard.reg}}};
    else if (fam === 'X01') task = {...base, model: {w: m.width, h: m.height, walls: m.walls.map(w => [w.at[0], w.at[1], w.count])}};
    else if (fam === 'X02') task = {...base, model: {w: m.width, h: m.height, masks: m.initialMasks, source: m.source}};
    else if (fam === 'X04') task = {...base, model: {w: m.width, h: m.height, anchors: m.anchors, sizes: m.sizes}};
    else if (fam === 'X05') task = {...base, model: {slots: m.slots, rings: m.rings, top: m.topSockets, bottom: m.bottomSockets, fixed: m.fixedRings, offsets: m.initialOffsets}};
    else if (fam === 'X06') task = {...base, model: {dims: m.dimensions, clues: m.lines.map(l => ({axis: l.axis, at: l.coordinate, count: l.count}))}};
    else throw Error('family ' + fam);
    q = {solution: t.solution, exactSolutionCount: t.exactSolutionCount, traceLength: j(t.deductionTrace).length, domainSizes: t.domains.map(d => d.length), meta: fam === 'X00' ? m : undefined, whiteCells: fam === 'X01' ? m.white : undefined, candidateShapes: fam === 'X04' ? m.candidateShapes : undefined, solutionsWithoutAxis: fam === 'X06' ? m.solutionsWithoutAxisCappedAt2 : undefined};
  } else {
    if (fam !== 'X03') throw Error('only X03 comes from product');
    const t = P[id], m = t.model;
    task = {id, family: fam, index: +id.slice(4), title: t.title, goal: t.learning_goal, model: {n: m.n, faces: m.faces, channels: m.channels.map(c => ({a: c.a, b: c.b})), givens: m.givens.map(g => [g.face, g.row, g.col])}};
    q = {solution: t.solution, facePatterns: m.face_patterns, checks: t.checks, traceLength: t.deductive_trace.length};
  }
  tasks.push(task); qa[id] = q;
  prov.push({id, source, sourceId: id, title: task.title});
}
writeFileSync(new URL('src/rq/data/bank.json', root), JSON.stringify({schema: 'glasslight-rq-x01-bank-v1', baseline: tech.baseline, tasks}, null, 1) + '\n');
writeFileSync(new URL('tests/rq/qa-bank.json', root), JSON.stringify(qa));
writeFileSync(new URL('docs/rq-x01/provenance.json', root), JSON.stringify({sources: {'technical/bank.json': {file: 'docs/rq-x01/sources/technical-bank.json', sha256: sha(techRaw)}, 'product/manifest.json': {file: 'docs/rq-x01/sources/product-manifest.json', sha256: sha(prodRaw)}}, tasks: prov}, null, 1) + '\n');
console.log('tasks', tasks.length, 'families', [...new Set(tasks.map(t => t.family))].join());
