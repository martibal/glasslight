import {test,expect} from 'vitest';import {mechanics} from '../src/ui/master-lab.js';import {de} from '../src/levels/campaign.js';
test('all campaign mechanics are discoverable',()=>{const all=new Set(de.flatMap(mechanics));for(const key of ['classic','wrap','crystal','pair','prism','stars','mixed'])expect(all.has(key)).toBe(true);});
test('wrapping detected from actual region topology rather than metadata',()=>{expect(mechanics({n:2,reg:[0,1,2,3,0,4,5,6],cons:[]})).toContain('wrap');});
