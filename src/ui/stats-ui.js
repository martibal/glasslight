// A hidden stats screen for testing and soft launch: open with ?stats, or tap the
// GLASSLYS title five times. Shows the funnel, play days and the boards that need tuning.
import {FUNNEL, hardest, exportMetrics} from '../progression/metrics.ts';

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

export function statsHTML(m, levels) {
  const reached = FUNNEL.filter(f => m.milestones[f.id]).length;
  const rows = FUNNEL.map(f => `<tr class="${m.milestones[f.id] ? 'yes' : ''}"><td>${m.milestones[f.id] ? '●' : '○'}</td><td>${esc(f.label)}</td><td>${esc(m.milestones[f.id] || '')}</td></tr>`).join('');
  const hard = hardest(m, levels);
  const lit = Object.values(m.boards).filter(b => b.completes).length;
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  const eg = Object.values(m.engage || {});
  const sum = k => eg.reduce((a, e) => a + e[k], 0);
  const fa = sum('firstActionCount') ? (sum('firstActionSum') / sum('firstActionCount')).toFixed(1) + ' s' : 'n/a';
  const engage = `${sum('abandons')} left unsolved · ${sum('interruptions')} interruptions · first action after ${fa} on average`;
  return `<div class="card stats"><div class="eyebrow">Play metrics · on this device</div><h2>Funnel</h2>
    <p class="st-sum">${reached} of ${FUNNEL.length} steps · ${m.days.length} day${m.days.length === 1 ? '' : 's'} played · ${m.sessions} sessions · ${lit} boards lit${m.firstDay ? ` · since ${esc(m.firstDay)}` : ''}</p>
    <p class="st-sum">${engage}</p>
    <table class="funnel">${rows}</table>
    <h3>Boards to look at</h3>
    ${hard.length ? `<table class="hard"><tr><th>#</th><th>Board</th><th>Done</th><th>Time</th><th>Hints</th></tr>${hard.map(h => `<tr><td>${h.index}</td><td>${esc(h.name)}</td><td>${Math.round(h.rate * 100)}%</td><td>${fmt(h.avg)}</td><td>${h.hints.toFixed(1)}</td></tr>`).join('')}</table>` : '<p class="st-sum">No boards played yet.</p>'}
    <button class="btn ghost" id="stExport">Copy metrics as JSON</button><button class="btn" id="stClose">Close</button></div>`;
}

export function openStats({at, metrics, levels, toast}) {
  const w = at('win');
  w.innerHTML = statsHTML(metrics(), levels);
  w.hidden = false;
  at('stClose').onclick = () => (w.hidden = true);
  at('stExport').onclick = async () => {
    try { await navigator.clipboard.writeText(exportMetrics(metrics())); toast('Metrics copied'); }
    catch { toast('Could not copy'); }
  };
}
