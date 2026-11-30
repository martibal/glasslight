export class SessionTimers {
 private pending=new Set<ReturnType<typeof setTimeout>>();
 schedule(action:()=>void,delay:number){const id=setTimeout(()=>{this.pending.delete(id);action();},delay);this.pending.add(id);return id;}
 cancelAll(){for(const id of this.pending)clearTimeout(id);this.pending.clear();}
}
