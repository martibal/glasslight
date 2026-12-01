// The campaign path: every board as a stop on a winding trail, grouped by chapter.
// Short boards and a visible trail make progress feel quick and constant.

const CHAPTERS = [
  {name: 'The Quay', theme: 'Window panes and the first lanterns'},
  {name: 'Crystal Lane', theme: 'Crystals and bigger panes'},
  {name: 'Moon Steps', theme: 'Sides that touch, wrapping glass, pairs'},
  {name: 'Prism Row', theme: 'Prisms'},
  {name: 'Star Hill', theme: 'Constellations'},
  {name: 'The Lighthouse', theme: 'Everything together'},
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

/** A tiny glyph for the board's shape: a pane, a framed lantern or a joined lantern. */
function shapeIcon(level) {
  if (level.k === 1) return '<svg viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12" rx="1.5"/></svg>';
  if (level.open) return '<svg viewBox="0 0 20 20"><path d="M4 5h4v10H4zM12 5h4v10h-4z"/></svg>';
  return '<svg viewBox="0 0 20 20"><path d="M10 2l6 4v8l-6 4-6-4V6z"/></svg>';
}
const MECH = {crystal: 'Crystals', pair: 'Pairs', prism: 'Prisms', stars: 'Stars'};

/** What is new on this board compared with every board before it (shown as a badge). */
function novelty(levels, i) {
  const l = levels[i], seen = new Set(), shapes = new Set();
  for (let j = 0; j < i; j++) {
    for (const c of levels[j].cons || []) seen.add(c.type);
    shapes.add(levels[j].k === 1 ? 'pane' : levels[j].open ? 'framed' : 'joined');
    if (levels[j].wrap) seen.add('wrap');
  }
  const shape = l.k === 1 ? 'pane' : l.open ? 'framed' : 'joined';
  if (i > 0 && !shapes.has(shape)) return shape === 'framed' ? 'Lanterns' : 'Joined sides';
  if (l.wrap && !seen.has('wrap')) return 'Wrapping glass';
  for (const c of l.cons || []) if (!seen.has(c.type)) return MECH[c.type];
  return '';
}

/**
 * @param {{levels:any[], progress:any, current:number}} o
 */
export function pathHTML({levels, progress, current}) {
  let html = '';
  const stars = d => d ? (1 + (d.clear ? 1 : 0) + (d.noHint ? 1 : 0)) : 0;
  CHAPTERS.forEach((chapter, ch) => {
    const list = levels.map((l, i) => ({l, i})).filter(x => x.l.ch === ch);
    if (!list.length) return;
    const lit = list.filter(x => progress.done[x.l.id]).length;
    const open = list[0].i < progress.unlocked;
    html += `<section class="chapter ${open ? '' : 'locked'}" data-ch="${ch}"><header><span class="ch-num">Chapter ${ch + 1}</span><h3>${chapter.name}</h3><p>${chapter.theme}</p><div class="ch-meter"><i style="width:${(lit / list.length) * 100}%"></i></div><span class="ch-count">${lit} / ${list.length}</span></header><div class="trail">`;
    list.forEach(({l, i}, j) => {
      const d = progress.done[l.id], unlocked = i < progress.unlocked, cur = i === current;
      const isNew = unlocked ? novelty(levels, i) : '';
      const side = Math.round(Math.sin(j * 0.75) * 70);
      html += `<button class="stop ${d ? 'lit' : unlocked ? 'open' : 'locked'}${cur ? ' current' : ''}" data-play="${i}" style="--x:${side}px" aria-label="${esc(l.name)}, board ${i + 1}${d ? ', lit' : unlocked ? '' : ', locked'}" ${unlocked ? '' : 'disabled'}>
        <span class="disc">${d ? '' : cur ? shapeIcon(l) : i + 1}${d ? `<b>${i + 1}</b>` : ''}</span>
        ${d ? `<span class="pips">${'★'.repeat(stars(d))}${'☆'.repeat(3 - stars(d))}</span>` : ''}
        ${cur ? `<span class="label"><b>${esc(l.name)}</b><small>${l.k === 1 ? `${l.n}×${l.n} pane` : `${l.k} sides · ${l.n}×${l.n}`}</small></span>` : ''}
        ${isNew && !d ? `<span class="new">New · ${isNew}</span>` : ''}
      </button>`;
    });
    html += '</div></section>';
  });
  return html;
}

/** Scrolls the trail so the current stop is in view. */
export function scrollToCurrent(container, smooth = false) {
  const el = container.querySelector('.stop.current');
  if (el) el.scrollIntoView({block: 'center', behavior: smooth ? 'smooth' : 'auto'});
}
