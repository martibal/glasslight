import {test,expect} from 'vitest';
import {defaults} from '../src/storage/progress';
import {ITEMS,owns,buy,equip,equipped,newlyEarned,markSeen,collectionOf,howText} from '../src/progression/collection';
import {cityOf} from '../src/progression/city';
import {recordDaily,selectedFlame} from '../src/progression/daily';
import {de} from '../src/levels/campaign.js';
const L=de as any;
const item=(id:string)=>ITEMS.find(i=>i.id===id)!;

test('every kind has a free default and items have unique ids',()=>{
  for(const k of ['frame','glass','flame'])expect(ITEMS.some(i=>i.kind===k&&'free' in i.how)).toBe(true);
  expect(new Set(ITEMS.map(i=>i.id)).size).toBe(ITEMS.length);
  for(const i of ITEMS)if(!('free' in i.how))expect(howText(i).length).toBeGreaterThan(3);
});
test('restoring buildings earns frames and glass',()=>{
  const p=defaults();expect(owns(p,L,item('frame-copper'))).toBe(false);
  cityOf(p).tiers.inn=2;cityOf(p).tiers.glassworks=3;
  expect(owns(p,L,item('frame-copper'))).toBe(true);expect(owns(p,L,item('glass-stained'))).toBe(true);expect(owns(p,L,item('glass-opal'))).toBe(false);
});
test('finishing a chapter and lighting master lanterns earn items',()=>{
  const p=defaults();for(const l of L.filter((l:any)=>l.ch===0))p.done[l.id]={clear:true,noHint:true};
  expect(owns(p,L,item('frame-verdigris'))).toBe(true);
  for(let d=1;d<=5;d++)p.done['daily-2026-12-0'+d]={clear:true,noHint:true};
  expect(owns(p,L,item('glass-night'))).toBe(true);expect(owns(p,L,item('frame-obsidian'))).toBe(false);
});
test('buying spends shards once; equipping requires owning',()=>{
  const p=defaults();expect(equip(p,L,'glass-pastel')).toBe(false);
  expect(buy(p,L,'glass-pastel')).toBe(false);
  cityOf(p).wallet.shards=200;expect(buy(p,L,'glass-pastel')).toBe(true);expect(cityOf(p).wallet.shards).toBe(50);
  expect(buy(p,L,'glass-pastel')).toBe(false);
  expect(equip(p,L,'glass-pastel')).toBe(true);expect(equipped(p,L,'glass').id).toBe('glass-pastel');
});
test('flames follow the streak and the chosen flame lights the lanterns',()=>{
  const p=defaults();for(const d of ['2026-12-01','2026-12-02','2026-12-03'])recordDaily(p,d);
  expect(owns(p,L,item('flame-rose'))).toBe(true);
  equip(p,L,'flame-rose');expect(selectedFlame(p).id).toBe('rose');
});
test('newly earned items are announced once, then marked seen',()=>{
  const p=defaults();cityOf(p).tiers.belltower=2;
  expect(newlyEarned(p,L).map(i=>i.id)).toEqual(['frame-brass']);
  markSeen(p,L);expect(newlyEarned(p,L)).toEqual([]);
});
test('damaged collection data is cleaned',()=>{
  const p:any=defaults();p.collection={bought:['glass-pastel','nope',3],equipped:{frame:'frame-gold',glass:'x'},seen:'bad'};
  const c=collectionOf(p);expect(c.bought).toEqual(['glass-pastel']);expect(c.equipped).toEqual({frame:'frame-gold'});
  expect(equipped(p,L,'frame').id).toBe('frame-chapter'); // gold not earned yet
});
