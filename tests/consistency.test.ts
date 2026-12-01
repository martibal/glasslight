import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {de} from '../src/levels/campaign.js';

const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('README version matches package.json',()=>{
  const {version}=JSON.parse(read('package.json'));
  expect(read('README.md').split('\n')[0]).toContain(version);
});
test('README states the real campaign size',()=>{
  expect(read('README.md')).toContain(`${de.length} boards`);
});
test('campaign has unique board ids and six chapters of equal size',()=>{
  expect(new Set(de.map((l:any)=>l.id)).size).toBe(de.length);
  const counts=new Map<number,number>();for(const l of de as any[])counts.set(l.ch,(counts.get(l.ch)??0)+1);
  expect([...counts.keys()].sort()).toEqual([0,1,2,3,4,5]);
  expect(new Set(counts.values()).size).toBe(1);
});
