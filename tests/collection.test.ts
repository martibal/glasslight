import {test,expect} from 'vitest';
import {defaults} from '../src/storage/progress';
import {ITEMS,owns,buy,equip,equipped,newlyEarned,markSeen,collectionOf,howText,previewLook} from '../src/progression/collection';
import {cityOf,rewardCompletion} from '../src/progression/city';
import {recordDaily,selectedFlame} from '../src/progression/daily';
import {de} from '../src/levels/campaign.js';
const L=de as any;
const item=(id:string)=>ITEMS.find(i=>i.id===id)!;

test('every kind has a free default and items have unique ids',()=>{
  for(const k of ['frame','glass','flame','backdrop'])expect(ITEMS.some(i=>i.kind===k&&'free' in i.how)).toBe(true);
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

test('starter choice is reachable in two perfect or three basic early completions',()=>{
 for(const perfect of [true,false]){
  const p=defaults();
  for(const l of L.slice(0,perfect?2:3))rewardCompletion(p,L,l,perfect?0:1,perfect?0:1);
  expect(cityOf(p).wallet.shards).toBeGreaterThanOrEqual(12);
  expect(buy(p,L,'backdrop-mist')).toBe(true);
  expect(buy(p,L,'backdrop-mist')).toBe(false);
 }
});
test('preview of all categories is pure and does not bypass ownership',()=>{
 const p=defaults(), before=JSON.stringify(p);
 for(const i of ITEMS){
  expect(previewLook(p,L,i.id)[i.kind].id).toBe(i.id);
  expect(JSON.stringify(p)).toBe(before);
 }
 expect(equip(p,L,'backdrop-mist')).toBe(false);
});
test('old collections and new looks survive JSON roundtrip',()=>{
 const p:any=defaults();p.collection={bought:['glass-pastel'],equipped:{glass:'glass-pastel'},seen:[]};
 cityOf(p).wallet.shards=50;
 for(const id of ['frame-seaglass','flame-tide','backdrop-mist']){expect(buy(p,L,id)).toBe(true);expect(equip(p,L,id)).toBe(true)}
 const q=JSON.parse(JSON.stringify(p));
 expect(equipped(q,L,'glass').id).toBe('glass-pastel');
 expect(equipped(q,L,'frame').id).toBe('frame-seaglass');
 expect(equipped(q,L,'flame').id).toBe('flame-tide');
 expect(equipped(q,L,'backdrop').id).toBe('backdrop-mist');
});

test('all collection combinations resolve with independent ownership',()=>{
 const p:any=defaults();
 p.done=Object.fromEntries(L.map((l:any)=>[l.id,{clear:true,noHint:true}]));
 for(let i=0;i<10;i++)p.done['daily-'+i]={};
 p.streak={best:30};p.eventItems=ITEMS.filter(i=>'event' in i.how).map(i=>i.id);
 const city=cityOf(p);city.tiers={glassworks:4,inn:4,belltower:4};city.wallet.shards=10000;
 for(const i of ITEMS)if('price' in i.how)expect(buy(p,L,i.id)).toBe(true);
 const kinds=['frame','glass','flame','backdrop'] as const;
 const [frames,glass,flames,skies]=kinds.map(k=>ITEMS.filter(i=>i.kind===k));
 for(const frame of frames)for(const pane of glass)for(const flame of flames)for(const sky of skies){
  for(const i of [frame,pane,flame,sky])expect(equip(p,L,i.id)).toBe(true);
  const look=previewLook(p,L);
  expect(kinds.map(k=>look[k].id)).toEqual([frame.id,pane.id,flame.id,sky.id]);
 }
});
