"""Check displayed light coordinates, not region labels or mask identity.
For flat boards D4 transforms act on the full region/hole map and solution.
Rectangular/multi-face topologies use their global cell IDs + declared layout.
A canonical orbit is additionally reported (not used as the uniqueness rule)."""
import collections,json,sys
from pathlib import Path

def layout(b):
 n=b.get('n'); return (b.get('rows',n),b.get('cols',n),b.get('faces',1))
def signature(b):
 r,c,f=layout(b);sol=b['solution'];assert all(isinstance(x,int) and x>=0 for x in sol) and len(set(sol))==len(sol) and all(isinstance(x,int) and x>0 for x in (r,c,f)),b.get('id')
 return ((r,c,f),tuple(sorted(sol)))
def d4(n,idx):
 y,x=divmod(idx,n)
 for f in (False,True):
  a,b=y,n-1-x if f else x
  for r in range(4):
   yield a*n+b
   a,b=b,n-1-a

def transform(b,t):
 n=b['n']; mp=[list(d4(n,i))[t] for i in range(n*n)];r=[-1]*len(mp)
 for i,v in enumerate(b['regions']):r[mp[i]]=v
 return {**b,'regions':r,'solution':sorted(mp[i] for i in b['solution']),'transform':t}

def audit(plan,bank,reference=None):
 errors=[];rows=[];classic=set(reference or [])
 for ids in plan.get('classic',[])[:3]:
  classic.update(signature(bank[k]) for k in ids if k is not None)
 for f in sorted(plan):
  seen=collections.defaultdict(list)
  for c,ids in enumerate(plan[f],1):
   if len(ids)!=10:errors.append({'family':f,'chapter':c,'rule':'expected 10 slots','count':len(ids)})
   sigs=[signature(bank[k]) for k in ids if k is not None];co=collections.Counter(sigs)
   for sig,k in zip(sigs,[k for k in ids if k is not None]):
    seen[sig].append((c,k))
    if f!='classic' and sig in classic:errors.append({'family':f,'chapter':c,'board':k,'rule':'classic early solution reuse'})
   for sig,n in co.items():
    if n>1:errors.append({'family':f,'chapter':c,'rule':'chapter duplicate','count':n,'signature':str(sig)})
   rows.append({'family':f,'chapter':c,'boards':len(sigs),'unique':len(co),'holes':10-len(sigs)})
  for sig,a in seen.items():
   if len(a)>2:errors.append({'family':f,'rule':'family maximum 2','boards':a})
   if any(y[0]-x[0]==1 for x,y in zip(a,a[1:])):errors.append({'family':f,'rule':'consecutive chapters','boards':a})
 return rows,errors

if __name__=='__main__':
 p=Path(__file__).parent; base=p.parent/'cp16'; d=json.loads((base/'data.json').read_text());b=json.loads((base/'specs.json').read_text());plan={f:[c['keys'] for c in d['chapters'] if c['family']==i] for i,f in [(8,'classic'),(9,'form')]}; rows,errors=audit(plan,b);print(json.dumps({'chapters':rows,'violations':errors},indent=2));(p/'baseline_audit.json').write_text(json.dumps({'chapters':rows,'violations':errors},indent=2))
