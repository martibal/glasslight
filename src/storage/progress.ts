export const SAVE_KEY='glasslys-lanterns-v1';
export interface Progress {unlocked:number;done:Record<string,{clear?:boolean;noHint?:boolean}>;saves:Record<string,number[]>;hints:number;sound:boolean;music:boolean;intro:boolean;seenHow:boolean;seen:Record<string,boolean>;daily:Record<string,number>;openCh:number|null;city?:unknown}
export type Store=Pick<Storage,'getItem'|'setItem'>;
export function defaults():Progress{return {unlocked:1,done:{},saves:{},hints:3,sound:true,music:true,intro:false,seenHow:false,seen:{},daily:{},openCh:null};}
export function loadProgress(store?:Store):Progress{const result=defaults();try{const saved=JSON.parse((store??localStorage).getItem(SAVE_KEY)??'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))Object.assign(result,saved);}catch{}return result;}
export function saveProgress(progress:Progress,store?:Store):boolean{try{(store??localStorage).setItem(SAVE_KEY,JSON.stringify(progress));return true;}catch{return false;}}
