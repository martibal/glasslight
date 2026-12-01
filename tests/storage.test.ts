import {test,expect,describe} from 'vitest';
import {readFileSync} from 'node:fs';
import {defaults,loadProgress,loadProgressResult,saveProgress,resetProgress,SAVE_KEY_V2,SAVE_BACKUP_KEY,LEGACY_SAVE_KEY} from '../src/storage/progress';
import {readSave,writeSave,encodeSave,inspectSave,checksum,SAVE_VERSION} from '../src/storage/save';
import {migrateCampaign,CAMPAIGN_VERSION} from '../src/storage/migrations';

class MemStore {
  m=new Map<string,string>();
  /** When set, setItem throws once that many further writes have happened (simulates quota/interruption). */
  failAfter=Infinity;
  getItem(k:string){return this.m.has(k)?this.m.get(k)!:null;}
  setItem(k:string,v:string){if(this.failAfter--<=0)throw new Error('quota');this.m.set(k,v);}
  removeItem(k:string){this.m.delete(k);}
}
const fixture=(n:string)=>readFileSync(new URL(`./fixtures/saves/${n}`,import.meta.url),'utf8');

describe('save v2',()=>{
  test('round trip',()=>{const s=new MemStore();const p=defaults();p.unlocked=7;p.saves.ember=[3,0,1];expect(saveProgress(p,s)).toBe(true);expect(loadProgress(s)).toEqual(p);expect(s.getItem(LEGACY_SAVE_KEY)).toBeNull();});
  test('invalid JSON gives defaults',()=>expect(loadProgress({getItem:()=>'{',setItem:()=>{}})).toEqual(defaults()));
  test('envelope has version and valid checksum',()=>{const e=JSON.parse(encodeSave({a:1},5));expect(e).toMatchObject({v:SAVE_VERSION,savedAt:5});expect(e.check).toBe(checksum(e.data));});
  test('second write keeps the previous save as backup',()=>{const s=new MemStore();writeSave(s,{n:1});writeSave(s,{n:2});expect(readSave(s).data).toEqual({n:2});s.setItem(SAVE_KEY_V2,'garbage');const r=readSave(s);expect(r).toMatchObject({source:'backup',data:{n:1}});expect(readSave(s).source).toBe('v2');});
  test('corrupt or truncated live save restores from backup, tampered checksum too',()=>{const s=new MemStore();writeSave(s,{n:1});writeSave(s,{n:2});const live=s.getItem(SAVE_KEY_V2)!;s.setItem(SAVE_KEY_V2,live.slice(0,live.length-9));expect(readSave(s).data).toEqual({n:1});const e=JSON.parse(live);e.data=e.data.replace('2','9');s.setItem(SAVE_KEY_V2,JSON.stringify(e));expect(readSave(s).data).toEqual({n:1});});
  test('both v2 copies lost: falls back to the untouched v1 save',()=>{const s=new MemStore();s.setItem(LEGACY_SAVE_KEY,fixture('v1-early.json'));s.setItem(SAVE_KEY_V2,'x');s.setItem(SAVE_BACKUP_KEY,'y');expect(readSave(s)).toMatchObject({source:'v1-migrated',data:{unlocked:3}});});
  test('a newer save is never read or overwritten',()=>{const s=new MemStore();const newer=JSON.stringify({v:99,savedAt:1,check:'',data:'{}'});s.setItem(SAVE_KEY_V2,newer);expect(readSave(s).source).toBe('newer-version');expect(writeSave(s,{n:1})).toBe(false);expect(s.getItem(SAVE_KEY_V2)).toBe(newer);expect(loadProgress(s)).toEqual(defaults());});
  test('reset removes every copy',()=>{const s=new MemStore();s.setItem(LEGACY_SAVE_KEY,'{}');saveProgress(defaults(),s);saveProgress(defaults(),s);resetProgress(s);expect([...s.m.keys()]).toEqual([]);});
  test('failed write reports false and keeps the old save',()=>{const s=new MemStore();writeSave(s,{n:1});s.failAfter=0;expect(writeSave(s,{n:2})).toBe(false);s.failAfter=Infinity;expect(readSave(s).data).toEqual({n:1});});
});

describe('guarantees: backup content and version conflicts',()=>{
  const newer=JSON.stringify({v:99,savedAt:1,check:'',data:'{"unlocked":250}'});
  test('the backup is the previous valid state only, not all history',()=>{const s=new MemStore();writeSave(s,{n:1});writeSave(s,{n:2});writeSave(s,{n:3});s.setItem(SAVE_KEY_V2,'broken');expect(readSave(s).data).toEqual({n:2});});
  test('backup is not refreshed from a damaged live save',()=>{const s=new MemStore();writeSave(s,{n:1});writeSave(s,{n:2});s.setItem(SAVE_KEY_V2,'broken');writeSave(s,{n:3});expect(inspectSave(s.getItem(SAVE_BACKUP_KEY))).toMatchObject({status:'valid'});expect(JSON.parse(JSON.parse(s.getItem(SAVE_BACKUP_KEY)!).data)).toEqual({n:1});});
  test('newer live save: reported as locked, not as defaults, even with a v1 save present',()=>{const s=new MemStore();s.setItem(LEGACY_SAVE_KEY,fixture('v1-early.json'));s.setItem(SAVE_KEY_V2,newer);const r=loadProgressResult(s);expect(r.locked).toBe(true);expect(r.source).toBe('newer-version');expect(r.progress.unlocked).toBe(defaults().unlocked);});
  test('newer backup with a damaged live save is also locked and is never overwritten',()=>{const s=new MemStore();s.setItem(SAVE_KEY_V2,'broken');s.setItem(SAVE_BACKUP_KEY,newer);s.setItem(LEGACY_SAVE_KEY,fixture('v1-early.json'));expect(readSave(s).source).toBe('newer-version');expect(writeSave(s,{n:1})).toBe(false);expect(saveProgress(defaults(),s)).toBe(false);expect(s.getItem(SAVE_BACKUP_KEY)).toBe(newer);expect(s.getItem(SAVE_KEY_V2)).toBe('broken');});
  test('newer backup next to a valid live save blocks writes and keeps the backup',()=>{const s=new MemStore();writeSave(s,{n:1});s.setItem(SAVE_BACKUP_KEY,newer);expect(readSave(s).source).toBe('newer-version');expect(writeSave(s,{n:2})).toBe(false);expect(s.getItem(SAVE_BACKUP_KEY)).toBe(newer);expect(JSON.parse(JSON.parse(s.getItem(SAVE_KEY_V2)!).data)).toEqual({n:1});});
  test('restart is refused while a newer save exists and removes nothing',()=>{for(const slot of [SAVE_KEY_V2,SAVE_BACKUP_KEY]){const s=new MemStore();s.setItem(slot,newer);s.setItem(LEGACY_SAVE_KEY,'{}');expect(resetProgress(s)).toBe(false);expect([...s.m.keys()].sort()).toEqual([slot,LEGACY_SAVE_KEY].sort());}});
  test('restart works normally without a newer save',()=>{const s=new MemStore();saveProgress(defaults(),s);expect(resetProgress(s)).toBe(true);expect(s.m.size).toBe(0);});
  test('a legitimate v2 save after a damaged slot is not mistaken for newer',()=>{const s=new MemStore();s.setItem(SAVE_BACKUP_KEY,'x');writeSave(s,{n:1});expect(readSave(s).source).toBe('v2');});
});

describe('v1 -> v2 migration',()=>{
  for(const name of ['v1-early.json','v1-cv3-city.json']){
    test(`${name}: lossless, leaves v1 untouched, idempotent`,()=>{
      const s=new MemStore();const raw=fixture(name);s.setItem(LEGACY_SAVE_KEY,raw);
      const first=readSave(s);expect(first.source).toBe('v1-migrated');expect(first.data).toEqual(JSON.parse(raw));
      expect(s.getItem(LEGACY_SAVE_KEY)).toBe(raw);
      const live=s.getItem(SAVE_KEY_V2);const second=readSave(s);
      expect(second.source).toBe('v2');expect(second.data).toEqual(first.data);expect(s.getItem(SAVE_KEY_V2)).toBe(live);
      const p=loadProgress(s) as any;if(name.includes('city'))expect(p.unknownFutureField).toEqual({keep:'me'});
    });
  }
  test('interrupted at every write: nothing is lost and the next start completes it',()=>{
    for(let allow=0;allow<3;allow++){
      const s=new MemStore();const raw=fixture('v1-cv3-city.json');s.setItem(LEGACY_SAVE_KEY,raw);s.failAfter=allow;
      const a=readSave(s);expect(a.data).toEqual(JSON.parse(raw));
      s.failAfter=Infinity;const b=readSave(s);expect(b.data).toEqual(JSON.parse(raw));expect(s.getItem(LEGACY_SAVE_KEY)).toBe(raw);
    }
  });
  test('interrupted while saving after migration: previous state survives',()=>{
    const s=new MemStore();s.setItem(LEGACY_SAVE_KEY,fixture('v1-early.json'));const p=loadProgress(s);
    for(let allow=0;allow<2;allow++){const t=new MemStore();t.m=new Map(s.m);t.failAfter=allow;p.unlocked=9;saveProgress(p,t);t.failAfter=Infinity;const r=loadProgress(t);expect([3,9]).toContain(r.unlocked);}
  });
});

describe('campaign migration',()=>{
  const ids=['a','b','c','d'];
  test('older saves restart the path at the first lantern not done',()=>{const p={...defaults(),unlocked:99,done:{a:{clear:true},c:{clear:true}}};expect(migrateCampaign(p,ids)).toBe(true);expect(p.unlocked).toBe(3);expect(p.cv).toBe(CAMPAIGN_VERSION);});
  test('is idempotent and never touches current saves',()=>{const p={...defaults(),done:{a:{clear:true}}};migrateCampaign(p,ids);const snap=JSON.stringify(p);expect(migrateCampaign(p,ids)).toBe(false);expect(JSON.stringify(p)).toBe(snap);});
  test('fresh save starts at 1',()=>{const p=defaults();migrateCampaign(p,ids);expect(p.unlocked).toBe(1);});
});
