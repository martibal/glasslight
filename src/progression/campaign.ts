import type {Progress} from '../storage/progress';
import {hintsPerNewLantern} from './city';
export interface CampaignLevel {id:string;ch:number;daily?:boolean;date?:string}
export function chapterCounts(levels:CampaignLevel[],progress:Progress,chapters:number):number[]{
 return Array.from({length:chapters},(_,chapter)=>levels.filter(l=>l.ch===chapter&&progress.done[l.id]).length);
}
export function continueIndex(levels:CampaignLevel[],progress:Progress):number{
 const limit=Math.min(Math.max(1,progress.unlocked),levels.length);
 for(let i=0;i<limit;i++)if(!progress.done[levels[i].id])return i;
 return limit-1;
}
export function currentChapter(levels:CampaignLevel[],progress:Progress):number{return levels[Math.min(Math.max(1,progress.unlocked),levels.length)-1].ch;}
export function recordCompletion(progress:Progress,levels:CampaignLevel[],level:CampaignLevel,cells:number[],conflictCount:number,hintCount:number){
 const previous=progress.done[level.id],first=!previous,index=levels.findIndex(l=>l.id===level.id);
 const next=index>=0&&progress.unlocked<index+2&&index+1<levels.length?index+1:null;
 progress.done[level.id]={clear:conflictCount===0||!!previous?.clear,noHint:hintCount===0||!!previous?.noHint};
 progress.saves[level.id]=cells.slice();
 if(index>=0)progress.unlocked=Math.min(levels.length,Math.max(progress.unlocked,index+2));
 if(level.daily&&level.date)progress.daily[level.date]=1;
 if(first)progress.hints=Math.min(3,progress.hints+hintsPerNewLantern(progress));
 return {clear:conflictCount===0&&hintCount===0,next,first};
}
