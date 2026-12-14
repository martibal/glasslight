"""Build Economy V3 from the immutable, checksum-verified Optical V2 snapshot."""
import argparse, hashlib, json, re, subprocess, tempfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent
CFG=json.loads((ROOT/'economy-v3.json').read_text())
def transform(s):
    def change(old,new,count=None):
        nonlocal s
        n=s.count(old)
        if not n or (count is not None and n!=count):
            raise ValueError(f'Patch anchor mismatch ({n}): {old[:100]}')
        s=s.replace(old,new)
    # Immutable configuration shared by runtime and build verification.
    change('const PRODUCTION=true;', 'const GL_ECONOMY_V3=Object.freeze('+json.dumps(CFG,separators=(',',':'))+');const PRODUCTION=true;',1)
    change('const price=config.chapterPrice*2;', 'const price=config.price;',1)
    change('"chapterPrice":160,"price":320','"chapterPrice":160,"price":'+str(CFG['twoUnlock']),1)
    change('t.amount===-price);','[-price,-320].includes(t.amount));',1)
    change('t.amount!==-price||','![-price,-320].includes(t.amount)||',1)
    change('price:320,family:','price:GL_ECONOMY_V3.twoUnlock,family:',1)
    change('E().balance<320','E().balance<GL_ECONOMY_V3.twoUnlock')
    change('320 lumen','200 lumen')
    # All archive UI, spend paths, and historical validation.
    change('t.amount===-40','[-40,-GL_ECONOMY_V3.archive].includes(t.amount)')
    change('40 lumen og gir ingen rekkebonus','15 lumen og gir ingen rekkebonus')
    change('40 lumen. Arkiv','15 lumen. Arkiv')
    change('40 lumen. Archive','15 lumen. Archive')
    change('[t.archive,40]','[t.archive,GL_ECONOMY_V3.archive]',1)
    change("n:40})}),40,'archive:'+date,()=>G13.spend(e,40,'archive'", "n:GL_ECONOMY_V3.archive})}),GL_ECONOMY_V3.archive,'archive:'+date,()=>G13.spend(e,GL_ECONOMY_V3.archive,'archive'",1)
    change("t('Lås opp','Unlock'),40,mode+':'+date,()=>G13.spend(e,40,mode", "t('Lås opp','Unlock'),GL_ECONOMY_V3.archive,mode+':'+date,()=>G13.spend(e,GL_ECONOMY_V3.archive,mode",1)
    # Restore only the approved board-finale sound override; unrelated lab prices remain untouched.
    change('FACE58,FINALE60,EXTINGUISH62','FACE58,EXTINGUISH62',1)
    change('Object.assign(GL27_DATA.prices,Object.fromEntries(FINALE60.filter(a=>a.price>0).map(a=>[a.id,a.price])));','Object.assign(GL27_DATA.prices,Object.fromEntries(FINALE60.filter(a=>a.price>0).map(a=>[a.id,a.price])),GL_ECONOMY_V3.prices);',1)
    change("t.amount===-FINALEMAP60.get(id).price","[-1,-FINALEMAP60.get(id).price].includes(t.amount)",1)
    # Use existing global rank ledger; no historical rank top-ups or replay rewards.
    old="const reward=(k,r,mode='normal')=>Math.round(base(k)*[0,1,1.5,2][r]*(['daily','daily2','archive2'].includes(mode)?1.5:mode==='master'?2:1));"
    new="""const reward=(k,r,mode='normal')=>{
      const b=B.get(k);if(!b||!r)return 0;
      const cfg=GL_ECONOMY_V3,x=at.get(k),chapter=x?.c.chapter;
      if(mode==='daily2')return Math.round(cfg.dailyTwoGold*[0,.5,.75,1][r]);
      if(b.k===2){const factor=cfg.geometry[String(b.family)];if(factor!==undefined){
        const gold=Math.round(b.lights*cfg.perLight*factor);
        return Math.round(gold*[0,.5,.75,1][r]*(mode==='archive2'?1.5:mode==='master'?2:1));
      }}
      const multiplier=mode==='daily'?1.5:mode==='master'?2:1;
      let amount=Math.round(base(k)*[0,1,1.5,2][r]*multiplier);
      if(mode==='normal'&&x&&x.c.family<8){
        if(chapter<=3&&base(k)*2<10)amount=Math.max(amount,cfg.earlyFloor[r]);
        else if(chapter>=4&&chapter<=7)amount=Math.round(amount*cfg.midMultiplier);
      }
      return amount;
    };"""
    change(old,new,1)
    # One-time ledger grants with stable IDs; migration is based on existing completed boards.
    change("const milestones=(e)=>{const ms=[];", """const milestones=(e)=>{const ms=[];const count=Object.keys(e.ranks).filter(k=>B.has(k)&&e.ranks[k]>0).length;
      if(count>=5)ms.push(['economy-v3:five',GL_ECONOMY_V3.milestones.five,'5 brett fullført']);
      if(count>=10)ms.push(['economy-v3:ten',GL_ECONOMY_V3.milestones.ten,'10 brett fullført']);""",1)
    # Intro grant on explicit Try action (not simply displaying/dismissing the introduction).
    change("go.onclick=()=>{gl11CloseIntro();if(alreadyGame)return;if(k)gl27Enter(k);};", """go.onclick=()=>{gl11CloseIntro();glEconomyV3Grant(save35.g13,true);write35();if(alreadyGame)return;if(k)gl27Enter(k);};""",1)
    # Existing saves receive only new V3 grants, not retrospective board reward adjustments.
    change("function gl27E(){return save35.g13??(save35.g13=G13.fresh(gl27Date()));}", """function glEconomyV3Grant(e,intro=false){if(!e)return;
      const count=Object.keys(e.ranks).filter(k=>G13.B.has(k)&&e.ranks[k]>0).length;
      const grants=[['intro',GL_ECONOMY_V3.milestones.intro,intro||count>0],['five',GL_ECONOMY_V3.milestones.five,count>=5],['ten',GL_ECONOMY_V3.milestones.ten,count>=10]];
      for(const [key,amount,eligible] of grants){const id='economy-v3:'+key;if(eligible){if(!e.tx.some(t=>t.id===id))G13.book(e,id,amount,'milestone','Economy V3 '+key);e.milestones[id]=true;}}
    }
    function gl27E(){return save35.g13??(save35.g13=G13.fresh(gl27Date()));}""",1)
    change("for(const [k] of milestones(e))e.milestones[k]=true;","for(const [k] of milestones(e))if(!k.startsWith('economy-v3:'))e.milestones[k]=true;",1)
    change("if(!gl27Reading&&save35.g13)gl27SyncOwned();","if(!gl27Reading&&save35.g13){glEconomyV3Grant(save35.g13);gl27SyncOwned();}",1)
    return s
def build(base,out):
    raw=base.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=CFG['baselineSHA256']:raise ValueError('Unexpected base HTML')
    result=transform(raw.decode('utf-8')).encode('utf-8')
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_bytes(result)
    print('Economy V3 SHA256:',hashlib.sha256(result).hexdigest())
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('base',type=Path);p.add_argument('output',type=Path);a=p.parse_args();build(a.base,a.output)
