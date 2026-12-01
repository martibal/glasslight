// UI for the Living City: wallet, building panel, workshop lanterns and reward animations.
import {cityOf, BUILDINGS, buildingById, nextCost, canRestore, restore, workshopUnlocked, MAX_TIER} from '../progression/city.ts';
import {generatePuzzle, hashSeed} from '../engine/index.js';
import {ITEMS} from '../progression/collection.ts';

export const ICON = {
  shard: '<svg viewBox="0 0 24 24" class="i-shard"><path d="M12 2l5 6-2.5 13h-5L7 8z"/><path d="M7 8h10M12 2v19" opacity=".45"/></svg>',
  blueprint: '<svg viewBox="0 0 24 24" class="i-bp"><path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 12h8M8 15h5"/></svg>',
};

export function walletHTML(progress) {
  const w = cityOf(progress).wallet;
  return `<span class="coin shard" title="Glass shards">${ICON.shard}<b id="wShards">${w.shards}</b></span><span class="coin bp" title="Blueprints">${ICON.blueprint}<b id="wBlue">${w.blueprints}</b></span>`;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);

/**
 * deps: {getProgress, save, at, toast, sound:{ye,Ye,xe,ur}, harbour:()=>Harbour, openLevel(level), onCityChange()}
 */
export function createCityUI(deps) {
  const {getProgress, save, at, toast, sound} = deps;
  const forged = new Map();

  function costHTML(cost, w) {
    const part = (have, need, icon, label) => need ? `<span class="cost ${have >= need ? 'ok' : 'short'}">${icon}<b>${need}</b><small>${label}</small></span>` : '';
    return part(w.shards, cost.shards, ICON.shard, 'shards') + part(w.blueprints, cost.blueprints, ICON.blueprint, cost.blueprints === 1 ? 'blueprint' : 'blueprints');
  }

  function workshopHTML(progress) {
    const list = workshopUnlocked(progress);
    if (!list.length) return '';
    return `<div class="ws-head">Workshop lanterns</div><div class="ws-list">${list.map(r => {
      const done = progress.done[r.id];
      return `<button class="ws ${done ? 'lit' : ''}" data-ws="${r.id}"><b>${esc(r.name)}</b><small>${done ? (done.clear && done.noHint ? 'Flawless' : 'Lit') : r.series === 3 ? 'Master challenge' : r.k + ' faces'}</small></button>`;
    }).join('')}</div>`;
  }

  function openBuilding(id) {
    const progress = getProgress(), city = cityOf(progress), b = buildingById(id), t = city.tiers[id];
    const cost = nextCost(progress, id), next = t < MAX_TIER ? b.tiers[t] : null, ready = canRestore(progress, id);
    const steps = b.tiers.map((tier, i) => `<i class="${i < t ? 'on' : ''}${i === t - 1 ? ' cur' : ''}" title="${esc(tier.name)}"></i>`).join('');
    const short = cost ? [cost.shards > city.wallet.shards ? `${cost.shards - city.wallet.shards} more shards` : '', cost.blueprints > city.wallet.blueprints ? `${cost.blueprints - city.wallet.blueprints} more blueprint${cost.blueprints - city.wallet.blueprints > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ') : '';
    const unlocked = b.tiers.slice(1, t).map(x => `<li>${esc(x.unlock)}</li>`).join('');
    at('bsheetBody').innerHTML = `
      <div class="bc-tier"><span>Tier ${t} of ${MAX_TIER}</span><span class="bc-steps">${steps}</span></div>
      <h3>${esc(b.tiers[t - 1].name)}</h3>
      <p class="bc-story">${esc(b.tiers[t - 1].story)}</p>
      ${unlocked ? `<ul class="bc-have">${unlocked}</ul>` : ''}
      ${next ? `<div class="bc-next"><div class="bc-label">Next · ${esc(next.name)}</div><p>${esc(next.story)}</p><div class="bc-unlock">${ICON.shard.replace('i-shard', 'i-star')}<span>${esc(next.unlock)}</span></div>
        <div class="bc-costs">${costHTML(cost, city.wallet)}</div>
        <button class="btn" id="bRestore" ${ready ? '' : 'disabled'}>${ready ? 'Restore' : 'Need ' + short}</button>
        ${ready ? '' : '<p class="bc-hint">Light lanterns to earn shards. Flawless lanterns and finished districts give blueprints.</p>'}</div>`
        : '<div class="bc-next done"><div class="bc-label">Fully restored</div><p>A landmark of the harbour.</p></div>'}
      ${id === 'glassworks' ? workshopHTML(progress) : ''}`;
    at('bsheetTitle').textContent = b.name;
    at('bsheet').hidden = false;
    at('bsheet').dataset.open = id;
    const btn = at('bRestore');
    if (btn) btn.onclick = () => doRestore(id);
    at('bsheetBody').querySelectorAll('[data-ws]').forEach(el => (el.onclick = () => openWorkshop(el.dataset.ws, el)));
  }

  function doRestore(id) {
    const progress = getProgress(), tier = restore(progress, id);
    if (!tier) return;
    save();
    const b = buildingById(id);
    at('bsheet').hidden = true;
    deps.harbour()?.restoreBuilding(id, tier);
    // a rising fanfare timed with the transformation
    [0, 4, 7, 12].forEach((n, i) => setTimeout(() => sound.Ye(sound.xe[n % sound.xe.length] * (n >= 12 ? 2 : 1), 0.06), 700 + i * 140));
    setTimeout(() => sound.Ye(sound.xe[7] * 2, 0.07), 1500);
    sound.ur([20, 40, 20, 60]);
    setTimeout(() => banner(b, tier), 1900);
    deps.onCityChange?.();
  }

  /** A short celebratory card over the harbour after a restoration. */
  function banner(b, tier) {
    document.querySelector('.restored')?.remove();
    const el = document.createElement('div');
    el.className = 'restored';
    el.setAttribute('role', 'status');
    el.innerHTML = `<div class="eyebrow">${esc(b.name)} restored</div><h3>${esc(b.tiers[tier - 1].name)}</h3><p>${ICON.shard.replace('i-shard', 'i-star')}<span>${esc(b.tiers[tier - 1].unlock)}</span></p>${ITEMS.filter(i => i.how.building === b.id && i.how.tier === tier).map(i => `<p class="coll-new">New for your lanterns: <b>${esc(i.name)}</b></p>`).join('')}`;
    el.onclick = () => el.remove();
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 4200);
    setTimeout(() => el.remove(), 4800);
  }

  function forge(id) {
    if (forged.has(id)) return forged.get(id);
    const r = workshopUnlocked(getProgress()).find(x => x.id === id);
    if (!r) return null;
    for (let n = 0; n < 40; n++) {
      const a = generatePuzzle(r.k, r.n, hashSeed(r.seed + '|' + n), {wrap: true, minL: 3, maxL: 5, crystals: r.crystals, pairs: r.pairs, prisms: r.prisms, stars: r.stars});
      if (a) {
        const level = {id: r.id, name: r.name, workshop: true, ch: -1, k: a.k, n: a.n, wrap: true, reg: a.reg, sol: a.sol,
          cons: a.cons.map(c => c.type === 'crystal' ? {type: 'crystal', at: c.at, count: c.count} : {type: c.type, cells: c.cells, count: c.count})};
        forged.set(id, level);
        return level;
      }
    }
    return null;
  }
  function openWorkshop(id, el) {
    const small = el?.querySelector('small');
    if (small) small.textContent = 'Forging…';
    setTimeout(() => {
      const level = forge(id);
      at('bsheet').hidden = true;
      if (level) deps.openLevel(level);
      else toast('The kiln is cold. Try again.');
    }, 40);
  }

  /** Reward block for the win card. */
  function rewardHTML(reward) {
    if (!reward || (!reward.shards && !reward.blueprints)) return '';
    const lines = reward.lines.map((l, i) => `<li style="animation-delay:${0.9 + i * 0.22}s"><span>${esc(l.label)}</span><b>${l.shards ? '+' + l.shards + ' ' + ICON.shard : ''}${l.blueprints ? ' +' + l.blueprints + ' ' + ICON.blueprint : ''}</b></li>`).join('');
    const w = cityOf(getProgress()).wallet;
    return `<div class="reward"><ul>${lines}</ul><div class="reward-wallet"><span class="coin shard">${ICON.shard}<b data-to="${w.shards}" data-from="${w.shards - reward.shards}">${w.shards - reward.shards}</b></span>${reward.blueprints || w.blueprints ? `<span class="coin bp">${ICON.blueprint}<b data-to="${w.blueprints}" data-from="${w.blueprints - reward.blueprints}">${w.blueprints - reward.blueprints}</b></span>` : ''}</div></div>`;
  }

  /** Shards fly from the stars into the wallet and the counter ticks up. */
  function playReward(card, reward, reduced) {
    const box = card?.querySelector('.reward');
    if (!box || !reward) return;
    const targets = box.querySelectorAll('.reward-wallet b');
    const finish = () => targets.forEach(b => (b.textContent = b.dataset.to));
    if (reduced) return finish();
    const from = card.querySelector('.stars')?.getBoundingClientRect() || card.getBoundingClientRect();
    const to = box.querySelector('.reward-wallet .shard')?.getBoundingClientRect();
    if (!to) return finish();
    const count = Math.min(14, Math.max(4, Math.round(reward.shards / 4)));
    const start = 1100 + reward.lines.length * 220;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const s = document.createElement('div');
        s.className = 'fly-shard';
        s.innerHTML = ICON.shard;
        const x0 = from.left + from.width * (0.2 + Math.random() * 0.6), y0 = from.top + from.height * 0.5;
        s.style.left = x0 + 'px'; s.style.top = y0 + 'px';
        s.style.setProperty('--dx', to.left + 10 - x0 + 'px');
        s.style.setProperty('--dy', to.top + 8 - y0 + 'px');
        s.style.setProperty('--arc', (Math.random() * 80 - 40) + 'px');
        document.body.appendChild(s);
        setTimeout(() => {
          s.remove();
          const b = targets[0], fromV = +b.dataset.from, toV = +b.dataset.to;
          b.textContent = Math.round(fromV + (toV - fromV) * (i + 1) / count);
          b.parentElement.classList.remove('bump'); void b.parentElement.offsetWidth; b.parentElement.classList.add('bump');
          sound.ye(1046 + i * 40, 0.12, 0.025);
        }, 620);
      }, start + i * 70);
    }
    setTimeout(() => {
      finish();
      if (reward.blueprints) { sound.Ye(sound.xe[9], 0.07); targets[1]?.parentElement.classList.add('bump'); }
    }, start + count * 70 + 700);
  }

  /** After returning to the harbour: nudge the player towards a restoration they can afford. */
  let nudged = new Set();
  function afterReturn() {
    const p = getProgress();
    const ready = BUILDINGS.filter(b => canRestore(p, b.id) && !nudged.has(b.id + cityOf(p).tiers[b.id]));
    if (ready.length) {
      ready.forEach(b => nudged.add(b.id + cityOf(p).tiers[b.id]));
      setTimeout(() => toast(`You can restore ${ready[0].name}`), 900);
    }
  }

  at('bsheetClose').onclick = () => (at('bsheet').hidden = true);
  at('bsheet').onclick = e => { if (e.target === at('bsheet')) at('bsheet').hidden = true; };
  return {openBuilding, rewardHTML, playReward, afterReturn, forge};
}
