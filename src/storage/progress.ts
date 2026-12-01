import {readSave, type SaveSource, writeSave, clearSaves, SAVE_KEY_V2, SAVE_BACKUP_KEY, LEGACY_SAVE_KEY, type Store, type ResettableStore} from './save';

export {SAVE_KEY_V2, SAVE_BACKUP_KEY, LEGACY_SAVE_KEY};
export type {Store};
export interface Progress {unlocked:number;done:Record<string,{clear?:boolean;noHint?:boolean}>;saves:Record<string,number[]>;hints:number;sound:boolean;music:boolean;intro:boolean;seenHow:boolean;seen:Record<string,boolean>;daily:Record<string,number>;openCh:number|null;city?:unknown;/** Campaign data version, see migrations.ts */cv?:number}
export function defaults():Progress{return {unlocked:1,done:{},saves:{},hints:3,sound:true,music:true,intro:false,seenHow:false,seen:{},daily:{},openCh:null};}
export interface LoadResult {progress:Progress;source:SaveSource;/** A newer app version owns the save: show a notice, do not play, never write. */locked:boolean}
export function loadProgressResult(store?:Store):LoadResult{const progress=defaults();try{const {data,source}=readSave(store??localStorage);if(data)Object.assign(progress,data);return {progress,source,locked:source==='newer-version'};}catch{return {progress,source:'defaults',locked:false};}}
export function loadProgress(store?:Store):Progress{const result=defaults();try{const {data}=readSave(store??localStorage);if(data)Object.assign(result,data);}catch{}return result;}
export function saveProgress(progress:Progress,store?:Store):boolean{try{return writeSave(store??localStorage,progress as unknown as Record<string,unknown>);}catch{return false;}}
export function resetProgress(store?:ResettableStore):boolean{try{return clearSaves(store??localStorage);}catch{return false;}}
