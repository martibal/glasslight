// RQ-X01 entry: chooser of all 28 tasks, per-family introductions, HUD wiring, win card, isolated storage, CSV export.
import bank from '../data/bank.json';
import {createStore} from '../store';
import {createEngine} from '../logic/engine';
import {createStage} from './stage.js';
import {FAMILIES, ORDER} from './intro.js';
import './rq.css';

const BUILD = import.meta.env.VITE_BUILD_SHA || 'dev';
const CSV_HEAD = 'participant_id,experience_stratum,family_order,task_id,device,build_sha,started,completed,active_seconds,elapsed_seconds,hint1,hint2,hint3,rule_conflicts,unintended_gestures,undos,resets,abandoned,voluntary_next,entertainment_1_5,mastery_1_5,distinctiveness_1_5,intuitiveness_1_5,replay_desire_1_5,rule_explanation,comment';
const esc = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

export function startRq(ctx) {
  const {at, toast, snd, openX00, leaveX00, storage, reduced} = ctx;
  const store = createStore(storage), tasks = bank.tasks, byId = Object.fromEntries(tasks.map(t => [t.id, t]));
  const stage = createStage({...ctx});
  let cur = null, engine = null, clock = null, root = null, winEl = at('win'), familyFilter = 'all';
  const orig = {};
  for (const id of ['bBack', 'bHelp', 'bReset', 'bUndo', 'hint']) orig[id] = at(id).onclick;

  // ---------------------------------------------------------------- time (foreground only)
  const timer = {t0: 0, last: 0, active: 0};
  const tickClock = () => { if (!cur) return; const now = performance.now(); if (!document.hidden) timer.active += (now - timer.last) / 1000; timer.last = now; };
  addEventListener('visibilitychange', () => { tickClock(); if (!document.hidden) timer.last = performance.now(); persist(); });
  addEventListener('pagehide', () => { tickClock(); persist(); });

  function persist() {
    if (!cur) return;
    tickClock();
    const r = store.rec(cur.id);
    if (cur.family !== 'X00' && engine) r.state = engine.snapshot().state, r.solved = r.solved || engine.solved;
    store.data.current = cur.id; store.save();
  }
  function commitSession(abandoned = false) {
    if (!cur) return;
    tickClock();
    const r = store.rec(cur.id), f = cur.family === 'X00' ? ctx.x00flow() : stage.flow();
    r.active += timer.active; r.elapsed += (performance.now() - timer.t0) / 1000;
    r.hints = r.hints.map((n, i) => n + f.hints[i]); r.conflicts += f.conflicts; r.undos += f.undos; r.resets += f.resets; r.actions += f.actions;
    if (abandoned && !r.solved) r.abandoned++;
    timer.active = 0; timer.t0 = performance.now(); timer.last = timer.t0;
    store.save();
  }

  // ---------------------------------------------------------------- chooser
  const doneCount = () => tasks.filter(t => store.data.tasks[t.id]?.solved).length;
  function home() {
    if (cur) { commitSession(true); persist(); }
    stage.close(); leaveX00(); cur = null; engine = null; winEl.hidden = true;
    document.body.classList.remove('rq-playing'); at('liveRules').classList.remove('rq-on'); restoreHud();
    render(); root.hidden = false; ctx.backdrop.setChapter(2, 'chapter', true);
    for (const e of document.querySelectorAll('.rq-rings,.rq-slice,.rq-slicectl')) e.remove();
  }
  function render() {
    const d = store.data, fams = ORDER.filter(f => familyFilter === 'all' || f === familyFilter);
    root.querySelector('.rq-count').textContent = `${doneCount()} of ${tasks.length} lit`;
    root.querySelector('.rq-list').innerHTML = fams.map(f => {
      const info = FAMILIES[f], list = tasks.filter(t => t.family === f);
      return `<section class="rq-fam" aria-labelledby="rq-${f}"><header><h2 id="rq-${f}">${f} · ${info.name}</h2><p>${info.blurb}</p><button type="button" class="rq-how" data-intro="${f}">How it works</button></header><div class="rq-cards">${list.map(t => {
        const r = d.tasks[t.id], done = r?.solved, prog = !done && (r?.state || d.x00saves[t.model?.campaignId]) ? 'In progress' : '';
        return `<button type="button" class="rq-card${done ? ' done' : ''}" data-task="${t.id}" aria-label="${t.id} ${t.title}${done ? ', lit' : prog ? ', in progress' : ''}"><i class="rq-lamp" aria-hidden="true"></i><span><small>${t.id}</small><b>${t.title}</b><em>${t.goal}</em></span><span class="rq-state">${done ? '✓ Lit' : prog || 'Open'}</span></button>`;
      }).join('')}</div></section>`;
    }).join('');
  }
  function shell() {
    root = document.createElement('div'); root.id = 'rqHome'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Glasslight RQ-X01 task list');
    root.innerHTML = `<div class="rq-wrap"><header class="rq-top"><div><small>GLASSLIGHT · PLAYTEST BUILD RQ-X01</small><h1>Choose a lantern</h1><p class="rq-count"></p></div></header>
      <nav class="rq-filter" aria-label="Family"><button data-f="all" aria-pressed="true">All 28</button>${ORDER.map(f => `<button data-f="${f}" aria-pressed="false">${f}</button>`).join('')}</nav>
      <div class="rq-list"></div>
      <footer class="rq-foot"><label>Tester id <input id="rqPid" maxlength="40" autocomplete="off" placeholder="optional"></label><div><button type="button" id="rqCsv">Export results (CSV)</button><button type="button" id="rqJson">Export session (JSON)</button><button type="button" id="rqWipe">Clear RQ data</button></div><small>Build ${BUILD} · stored only on this device in glasslight-rq-x01-v1 · no network use</small></footer></div>`;
    document.body.append(root);
    root.querySelector('#rqPid').value = store.data.participant;
    root.querySelector('#rqPid').oninput = e => { store.data.participant = e.target.value.slice(0, 40); store.save(); };
    root.querySelector('.rq-filter').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; familyFilter = b.dataset.f; root.querySelectorAll('.rq-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render(); snd.ye(520, .08, .02); };
    root.querySelector('.rq-list').onclick = e => {
      const h = e.target.closest('[data-intro]'); if (h) { intro(h.dataset.intro, null); return; }
      const c = e.target.closest('[data-task]'); if (c) { snd.wn(); open(c.dataset.task, true); }
    };
    root.querySelector('#rqCsv').onclick = () => download('glasslight-rq-x01-results.csv', 'text/csv', csv());
    root.querySelector('#rqJson').onclick = () => download('glasslight-rq-x01-session.json', 'application/json', JSON.stringify({build: BUILD, exported: new Date().toISOString(), data: store.data}, null, 1));
    let armed = 0; root.querySelector('#rqWipe').onclick = e => { if (!armed) { armed = 1; e.target.textContent = 'Tap again to clear'; setTimeout(() => { armed = 0; e.target.textContent = 'Clear RQ data'; }, 3000); return; } armed = 0; store.wipe(); ctx.resetX00(); e.target.textContent = 'Clear RQ data'; render(); toast('RQ data cleared'); };
  }
  function csv() {
    const dev = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'touch ' + innerWidth + 'x' + innerHeight : 'desktop ' + innerWidth + 'x' + innerHeight;
    const rows = tasks.filter(t => store.data.tasks[t.id]).map(t => { const r = store.data.tasks[t.id]; return [store.data.participant, '', '', t.id, dev, BUILD, r.started ?? '', r.completed ?? '', Math.round(r.active), Math.round(r.elapsed), ...r.hints, r.conflicts, '', r.undos, r.resets, r.abandoned, '', '', '', '', '', '', '', ''].map(esc).join(','); });
    return [CSV_HEAD, ...rows].join('\n') + '\n';
  }
  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], {type})), a = document.createElement('a');
    a.href = url; a.download = name; document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 500);
  }

  // ---------------------------------------------------------------- intro card
  function intro(f, then) {
    const info = FAMILIES[f];
    winEl.innerHTML = `<div class="card rq-intro"><div class="eyebrow">${f} · ${info.name}</div><h2>${info.blurb}</h2><p>${info.how}</p><ol>${info.steps.map(s => `<li>${s}</li>`).join('')}</ol><p class="rq-rule"><b>Rules.</b> ${info.rules}</p><button class="btn" id="rqGo">${then ? 'Start' : 'Got it'}</button></div>`;
    winEl.hidden = false; at('rqGo').focus?.();
    at('rqGo').onclick = () => { winEl.hidden = true; snd.ye(660, .08, .03); then?.(); };
  }

  // ---------------------------------------------------------------- opening a task
  function open(id, withIntro) {
    const t = byId[id]; if (!t) return;
    if (cur) { commitSession(true); persist(); }
    stage.close(); leaveX00(); winEl.hidden = true; root.hidden = true; cur = t;
    document.body.classList.add('rq-playing'); at('game').hidden = false; at('shelf').hidden = true; at('intro').hidden = true;
    const r = store.rec(id); r.attempts++; r.started ??= new Date().toISOString(); timer.t0 = timer.last = performance.now(); timer.active = 0;
    const seen = store.data.family.split(',').includes(t.family);
    const begin = () => {
      if (t.family === 'X00') { restoreHud(); at('liveRules').classList.remove('rq-on'); openX00(t, r); }
      else { engine = createEngine(t); if (r.state && !r.solved) engine.restore({state: r.state, solved: false}); else if (r.solved) engine.reset(); wireHud(); showRules(t); stage.open(t, engine, {onChange: () => persist(), onSolved: () => win()}); stage.resize(); }
      persist(); ctx.resize();
    };
    if (withIntro && !seen) { store.data.family += (store.data.family ? ',' : '') + t.family; store.save(); begin(); intro(t.family, null); } else begin();
    snd.ye(392, .6, .05);
  }
  function showRules(t) {
    const info = FAMILIES[t.family], L = at('liveRules'); L.classList.add('rq-on');
    let box = at('rqRules'); if (!box) { box = document.createElement('div'); box.id = 'rqRules'; at('ruleDetails').append(box); }
    box.innerHTML = `<p><strong>${info.name}:</strong> ${info.rules}</p><p><small>${t.goal}</small></p>`;
    at('ruleSummary').textContent = `${info.name} — ${t.goal}`; at('ruleNotice').hidden = true; at('ruleDetails').hidden = true; at('ruleToggle').textContent = 'Rules ▾'; at('ruleToggle').setAttribute('aria-expanded', 'false');
    at('title').textContent = t.title;
  }
  // ---------------------------------------------------------------- HUD
  function wireHud() {
    at('bBack').onclick = () => home();
    at('bHelp').onclick = () => { snd.wn(); intro(cur.family, null); };
    at('bUndo').onclick = () => { if (stage.undo()) { persist(); refresh(); } };
    at('bReset').onclick = () => { if (!engine) return; stage.reset(); persist(); refresh(); };
    at('hint').onclick = () => { snd.wn(); stage.hint(); persist(); refresh(); };
  }
  function restoreHud() { for (const id of ['bBack', 'bHelp', 'bReset', 'bUndo', 'hint']) at(id).onclick = orig[id]; at('hint').querySelectorAll('.pips i').forEach(i => i.classList.add('on')); }
  function refresh() { stage.repaint(); }

  // ---------------------------------------------------------------- finishing
  function nextTask(id) { const i = tasks.findIndex(t => t.id === id); return tasks[i + 1] ?? null; }
  function win() {
    commitSession(false);
    const r = store.rec(cur.id); r.solved = true; r.completed = new Date().toISOString(); r.state = undefined; store.save();
    const f = stage.flow(), id = cur.id;
    setTimeout(() => winCard(id, {conflicts: f.conflicts, hints: f.hints.reduce((a, b) => a + b, 0), time: Math.round(timer.active)}), reduced ? 300 : 2200);
  }
  function winCard(id, s) {
    const t = byId[id], n = nextTask(id);
    winEl.innerHTML = `<div class="card"><div class="eyebrow">${id} · Lantern lit</div><h2>${t.title}</h2><div class="stars">${[['Lit', 1], ['No conflicts', !s.conflicts], ['No hints', !s.hints]].map(([l, o], i) => `<div class="st ${o ? 'on' : ''}" style="animation-delay:${.2 + i * .25}s"><svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6.4 6.9.6-5.2 4.6 1.6 6.8L12 17.3l-6.1 3.6 1.6-6.8-5.2-4.6 6.9-.6z"/></svg>${l}</div>`).join('')}</div>${n ? `<button class="btn" id="rqNext">Next · ${n.title}</button>` : ''}<button class="btn ${n ? 'ghost' : ''}" id="rqList">Task list</button><button class="btn ghost" id="rqAgain">Play it again</button><button class="btn ghost" id="rqStay">Admire it</button></div>`;
    winEl.hidden = false;
    at('rqList').onclick = () => home();
    at('rqStay').onclick = () => { winEl.hidden = true; };
    at('rqAgain').onclick = () => { winEl.hidden = true; open(id, false); };
    if (n) at('rqNext').onclick = () => { winEl.hidden = true; open(n.id, true); };
  }
  // X00 callbacks from main.js
  const x00 = {
    persist(Dt) { const m = {}; for (const [k, v] of Object.entries(Dt.saves ?? {})) if (Array.isArray(v) && v.some(x => x === 1 || x === 2)) m[k] = v; store.data.x00saves = m; store.save(); },
    solved() { if (!cur) return; commitSession(false); const r = store.rec(cur.id); r.solved = true; r.completed = new Date().toISOString(); store.save(); const f = ctx.x00flow(); winCard(cur.id, {conflicts: f.conflicts, hints: f.hints.reduce((a, b) => a + b, 0)}); },
    restore(Dt) { for (const [k, v] of Object.entries(store.data.x00saves)) Dt.saves[k] = v; },
  };
  shell(); x00.restore(ctx.progress()); render();
  addEventListener('resize', () => stage.resize());
  return {home, open, stage, store, x00, tick: (dt, t) => stage.tick(dt, t), tasks, csv, current: () => cur, engine: () => engine};
}
