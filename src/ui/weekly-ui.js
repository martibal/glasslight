// Home-screen cards for the weekly rhythm: what's next, this week's event and the goals.
import {nextUp, eventProgress, goalsOf, weekState, daysLeftInWeek, eventRecipe, eventLanternId, EVENT_SIZE, CHEST} from '../progression/weekly.ts';
import {knownMechanics} from '../progression/daily.ts';
import {ITEMS} from '../progression/collection.ts';
import {generatePuzzle, hashSeed} from '../engine/index.js';
import {ICON} from './city-ui.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const UP_ICON = {restore: '🏛', chapter: '🏁', new: '✨', master: '🔥'};

export function weeklyHTML(progress, levels, today) {
  const ups = nextUp(progress, levels, today);
  const ep = eventProgress(progress, today), w = weekState(progress, today), goals = goalsOf(w.week);
  const item = ITEMS.find(i => i.id === ep.event.item), left = daysLeftInWeek(today);
  const open = progress.unlocked > 12;
  let html = '';
  if (ups.length) html += `<div class="upnext">${ups.map(u => `<div class="up ${u.kind}"><span class="up-i">${UP_ICON[u.kind] || '•'}</span><div><b>${esc(u.text)}</b><small>${esc(u.detail)}</small></div></div>`).join('')}</div>`;
  if (open) {
    html += `<section class="week-card event"><header><span class="wk-tag">This week · ${left} day${left === 1 ? '' : 's'} left</span><h3>${esc(ep.event.name)}</h3><p>${esc(ep.event.theme)}</p></header>
      <div class="ev-row">${ep.lit.map((lit, i) => `<button class="ev ${lit ? 'lit' : ''}${!lit && ep.lit.slice(0, i).every(Boolean) ? ' next' : ''}" data-event="${i}" aria-label="Event lantern ${i + 1}${lit ? ', lit' : ''}">${lit ? '✓' : i + 1}</button>`).join('')}</div>
      <div class="ev-reward">${w.eventItem ? `<span class="done">${esc(item.name)} earned</span>` : `Light all ${EVENT_SIZE} for <b>${esc(item.name)}</b> (only this week) and a blueprint`}</div></section>`;
    html += `<section class="week-card goals"><header><span class="wk-tag">Weekly goals</span></header>${goals.map((g, i) => {
      const n = Math.min(g.target, w.counts[g.kind]), done = w.claimed.includes(i);
      return `<div class="goal ${done ? 'done' : ''}"><div class="g-top"><span>${esc(g.text)}</span><b>${done ? '✓' : `${n}/${g.target}`}</b></div><div class="g-bar"><i style="width:${(n / g.target) * 100}%"></i></div><small>+${g.shards} ${ICON.shard}</small></div>`;
    }).join('')}<div class="chest ${w.chest ? 'open' : ''}">${w.chest ? 'Weekly chest opened' : `All three: chest with ${CHEST.shards} shards and a blueprint`}</div></section>`;
  }
  return html;
}

const forged = new Map();
/** Builds (once per session) the i-th event lantern of the current week. */
export function forgeEvent(progress, levels, today, i) {
  const ep = eventProgress(progress, today), id = eventLanternId(ep.week, i);
  if (forged.has(id)) return forged.get(id);
  const r = eventRecipe(i, knownMechanics(levels, progress.unlocked));
  for (let tries = 0; tries < 3; tries++) {
    const q = {...r, maxL: Math.max(2, r.maxL - tries)};
    for (let n = 0; n < 40; n++) {
      const a = generatePuzzle(q.k, q.n, hashSeed(`event|${ep.week}|${i}|${tries}|${n}`), {open: q.open, wrap: q.wrap, minL: 1, maxL: q.maxL, crystals: q.crystals, prisms: q.prisms, stars: q.stars});
      if (a) {
        const level = {id, name: `${ep.event.name} ${i + 1}`, event: true, ch: ep.event.palette, k: a.k, n: a.n, wrap: q.wrap, ...(q.open ? {open: true} : {}),
          reg: a.reg, sol: a.sol, cons: a.cons.map(c => c.type === 'crystal' ? {type: 'crystal', at: c.at, count: c.count} : {type: c.type, cells: c.cells, count: c.count})};
        forged.set(id, level);
        return level;
      }
    }
  }
  return null;
}

/** Lines for the win card when a weekly goal, the chest or the event look was earned. */
export function weeklyWinHTML(reward, eventItem) {
  if (!reward) return '';
  const lines = [...reward.goals.map(g => `<li><span>Weekly goal: ${esc(g.text)}</span><b>+${g.shards} ${ICON.shard}</b></li>`)];
  if (reward.chest) lines.push(`<li class="chest-line"><span>Weekly chest</span><b>+${CHEST.shards} ${ICON.shard} +${CHEST.blueprints} ${ICON.blueprint}</b></li>`);
  if (eventItem) lines.push(`<li class="chest-line"><span>Event complete: ${esc(eventItem)}</span><b>+1 ${ICON.blueprint}</b></li>`);
  return lines.length ? `<ul class="week-win">${lines.join('')}</ul>` : '';
}
