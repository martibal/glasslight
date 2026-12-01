import {test,expect} from 'vitest';import {ruleRows,groupLabel} from '../src/ui/live-rules.js';
test('rule group IDs distinguish same-type groups',()=>{expect(groupLabel({type:'pair',pi:1})).toBe('E2');expect(groupLabel({type:'crystal',pi:2})).toBe('C3');});
test('live status reflects pending, satisfied and impossible counts',()=>{const c=[{type:'prism',pi:0,cells:[0,1,2],count:1}],t={face:i=>i};for(const [cells,status] of [[[0,0,0],'pending'],[[3,0,0],'complete'],[[3,3,0],'conflict'],[[1,1,1],'conflict']])expect(ruleRows(c,cells,t)[0].state).toBe(status);});
