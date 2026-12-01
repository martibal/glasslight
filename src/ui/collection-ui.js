// The Collection tab: frames, glass and flames for your lanterns.
import {ITEMS, owns, howText, buy, equip, equipped, newlyEarned, markSeen} from '../progression/collection.ts';
import {cityOf} from '../progression/city.ts';
import {ICON} from './city-ui.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const SECTIONS = [
  {kind: 'frame', title: 'Frames', sub: 'The metal of posts, rings and cap'},
  {kind: 'glass', title: 'Glass', sub: 'How the panes catch the light'},
  {kind: 'flame', title: 'Flames', sub: 'Earned with the master lantern streak'},
];
const GLASS_LOOK = {
  classic: 'linear-gradient(135deg,#d24a4a 0 50%,#3f8fd0 50%)',
  frosted: 'linear-gradient(135deg,#e7b3b3 0 50%,#b7d2e8 50%)',
  pastel: 'linear-gradient(135deg,#f6c3d2 0 50%,#c3dcf6 50%)',
  stained: 'linear-gradient(135deg,#ff2d55 0 50%,#1f7aff 50%)',
  amber: 'linear-gradient(135deg,#e8862e 0 50%,#c9a24a 50%)',
  opal: 'linear-gradient(135deg,#f3c6ff,#c6f2ff,#fff2c6)',
  night: 'linear-gradient(135deg,#4a4f9a 0 50%,#26305f 50%)',
  aurora: 'linear-gradient(135deg,#3ee0a0,#7a5cff,#3ec6ff)',
  rime: 'linear-gradient(135deg,#cfe3f6 0 50%,#9fc4e8 50%)',
  harvest: 'linear-gradient(135deg,#ff9a3a 0 50%,#e8c25a 50%)',
};

function swatch(item) {
  if (item.kind === 'frame') return item.color ? `<i class="sw metal" style="--c:${item.color}"></i>` : '<i class="sw metal chapter"></i>';
  if (item.kind === 'glass') return `<i class="sw glass" style="background:${GLASS_LOOK[item.finish] || GLASS_LOOK.classic}"></i>`;
  return `<i class="sw flame" style="--h:${Math.round(item.hue * 360)};--s:${Math.round(item.sat * 100)}%"></i>`;
}

export function collectionHTML(progress, levels) {
  const shards = cityOf(progress).wallet.shards;
  return `<div class="coll-wallet">${ICON.shard}<b>${shards}</b><span>shards to spend</span></div>` + SECTIONS.map(sec => {
    const eq = equipped(progress, levels, sec.kind);
    const items = ITEMS.filter(i => i.kind === sec.kind);
    const have = items.filter(i => owns(progress, levels, i)).length;
    return `<section class="coll"><header><h3>${sec.title}</h3><span>${have} / ${items.length}</span><p>${sec.sub}</p></header><div class="coll-grid">${items.map(i => {
      const own = owns(progress, levels, i), price = 'price' in i.how ? i.how.price : 0, on = eq.id === i.id;
      return `<button class="item ${own ? 'own' : 'locked'}${on ? ' on' : ''}" data-item="${i.id}" ${!own && !price ? 'disabled' : ''}>${swatch(i)}<b>${esc(i.name)}</b><small>${on ? 'In use' : own ? 'Use' : price ? `${ICON.shard}${price}` : esc(howText(i))}</small></button>`;
    }).join('')}</div></section>`;
  }).join('');
}

/** Handles taps in the collection: equip what you own, buy what has a price. */
export function wireCollection(container, {getProgress, levels, save, toast, sound, rerender}) {
  container.onclick = e => {
    const b = e.target.closest('[data-item]');
    if (!b || b.disabled) return;
    const p = getProgress(), id = b.dataset.item, item = ITEMS.find(i => i.id === id);
    if (owns(p, levels, item)) {
      equip(p, levels, id); save(); sound.ye(880, 0.2, 0.05); rerender();
      return;
    }
    if (b.classList.contains('armed')) {
      if (buy(p, levels, id)) { equip(p, levels, id); save(); sound.Ye(sound.xe[7], 0.06); toast(`${item.name} is yours`); rerender(); }
      else { sound.ye(220, 0.15, 0.04); toast('Not enough shards yet'); b.classList.remove('armed'); }
      return;
    }
    b.classList.add('armed'); b.querySelector('small').textContent = 'Tap to buy';
    sound.ye(600, 0.08, 0.03);
    setTimeout(() => b.classList.remove('armed'), 2500);
  };
}

export {newlyEarned, markSeen};
