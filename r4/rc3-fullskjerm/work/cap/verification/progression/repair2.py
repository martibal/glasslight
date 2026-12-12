import json,math,statistics as st,functools,collections,pathlib
P=pathlib.Path(__file__).parent;D=json.loads((P/'data.json').read_text()); B={b['id']:b for b in D['boards']};V=json.loads((P/'variants.json').read_text())
def area(k): b=B[k];return b['faces']*b['rows']*b['columns']
def evaluate(f,rows):
 sizes=sorted({area(k) for c in D["chapters"] if c["family"]==f for k in c["keys"]}); S=lambda k:sizes.index(area(k)); Q=lambda k:B[k]['qualityScore']+25*math.log2(area(k)/sizes[0]);C=len(rows); allkeys=[k for r in rows for k in r]; mintech={s:min((B[k]['highestTechnique'] for k in allkeys if S(k)==s),default=99) for s in range(len(sizes))};early=2;late=math.floor(.7*C); seen=set();seen_v=set(); issues=[];med=[];mq=[];starts=[];mx=[];small_ex=0
 def add(rule,c,p=None,k=None,detail=''):issues.append(dict(rule=rule,chapter=c+1,position=None if p is None else p+1,board=k,detail=detail))
 for c,r in enumerate(rows):
  ss=list(map(S,r));qq=list(map(Q,r));tt=[B[k]['highestTechnique'] for k in r]; vv=[V[k] for k in r];med.append(st.median(map(area,r)));mq.append(st.median(qq));starts.append(qq[0]);mx.append(ss.count(len(sizes)-1))
  if c and med[-1]<med[-2]:add('R1_median_fall',c,detail=f'{med[-2]} -> {med[-1]}')
  if c and starts[-1]<=starts[-2]+1e-8:add('A4_start',c,0,r[0],f'{starts[-2]:.6f} -> {starts[-1]:.6f}')
  if c>=early:
   eligible=[i for i,s in enumerate(ss) if s<=1 and i in (3,7)]; keep=set(eligible[:2]);
   for i,s in enumerate(ss):
    if s<=1 and i not in keep:add('R2_small',c,i,r[i],f'S{s+1}, {sum(z<=1 for z in ss)} small boards');small_ex+=1
  if c>=late:
   elig=[i for i,s in enumerate(ss) if s==0 and i in (3,7)];keep=set(elig[:1]);
   for i,s in enumerate(ss):
    if s==0 and i not in keep:add('R3_smallest',c,i,r[i])
  if c<C//2 and sum(t>=6 for t in tt)>2:add('A4_T6_limit',c,detail=str(sum(t>=6 for t in tt)))
  for i,k in enumerate(r):
   s=ss[i];t=tt[i];v=vv[i]
   if c==0 and t>(4 if i==len(r)-1 else 3) or c==1 and t>5:add('A4_tech_cap',c,i,k,f'T{t}')
   if c<2 and s>1:add('A4_start_size',c,i,k)
   if s not in seen:
    if s>1 and s-1 not in seen:add('A4_size_intro_order',c,i,k)
    if t>mintech[s]:add('A4_size_intro_tech',c,i,k,f'T{t}, min T{mintech[s]}')
    seen.add(s)
   if i in (3,7):
    if qq[i]>=qq[i-1]-1e-8:add('A4_rest',c,i,k,f'{qq[i-1]:.3f} -> {qq[i]:.3f}')
   elif i:
    prev=i-2 if i in (4,8) else i-1
    if qq[i]<=.90*qq[prev]:add('A4_score_drop',c,i,k,f'{qq[prev]:.3f} -> {qq[i]:.3f}')
    if i not in (4,8) and s>ss[i-1]+1:add('A4_size_step',c,i,k)
   if f in (3,6) and v not in seen_v:
    if v in ('cylinderPairs','cubeShared','cubeLoops'):
     minc={'cylinderPairs':1,'cubeShared':2,'cubeLoops':5}[v]
     if c<minc:add('A4_variant_early',c,i,k,v)
     if t>3:add('A4_variant_tech',c,i,k,v)
     offset=sum(map(len,rows[:c]))+i
     if any(V[x]!=v for x in allkeys[offset:offset+3]) or len(allkeys[offset:offset+3])<3:add('A4_variant_run',c,i,k,v)
    elif c!=0 or i!=0:add('A4_first_variant',c,i,k,v)
    seen_v.add(v)
 first=next(i for i,n in enumerate(mx) if n)
 if first<math.floor(.3*C):add('A4_largest_early',first)
 if first>C-3 or len(mx[first:first+3])<3 or any(n==0 for n in mx[first:first+3]) or mx[first]>2 or mx[first+1]>4 or any(a>b for a,b in zip(mx[first:first+3],mx[first+1:first+3])):add('R4_largest_phase',first,detail=str(mx[first:first+3]))
 if med[-1]<max(med) or mq[-1]<max(mq)-1e-8:add('R5_final',C-1,detail=f'{med[-1]}/{max(med)}; {mq[-1]}/{max(mq)}')
 first5=next((k for k in allkeys if B[k]['highestTechnique']>=5),None)
 if first5 and S(first5)>1:add('A4_first_T5',0,k=first5)
 return issues,med,mq,mx,small_ex

def reorder(f,rows):
 sizes=sorted(set(area(k) for r in rows for k in r));C=len(rows);early=2;late=math.floor(.7*C);S=lambda k:sizes.index(area(k));Q=lambda k:B[k]['qualityScore']+25*math.log2(area(k)/sizes[0]);allkeys=[k for r in rows for k in r];mintech={s:min(B[k]['highestTechnique'] for k in allkeys if S(k)==s) for s in range(len(sizes))};seen=set();seen_v=set();prev_start=-1;out=[]
 for c,r in enumerate(rows):
  n=len(r);ss=list(map(S,r));qq=list(map(Q,r));tt=[B[k]['highestTechnique'] for k in r];vv=[V[k] for k in r];target=min(2,sum(s<=1 for s in ss)) if c>=early else 0;newvar={v for v in vv if v not in seen_v and v in ('cylinderPairs','cubeShared','cubeLoops')};newtiers=set(ss)-seen;mask_t={s:sum(1<<i for i,x in enumerate(ss) if x==s) for s in newtiers};mask_v={v:sum(1<<i for i,x in enumerate(vv) if x==v) for v in newvar};full=(1<<n)-1
  @functools.lru_cache(None)
  def rec(mask,last,core,allow,run,left):
   p=mask.bit_count()
   if p==n:return () if allow>=target and not left else None
   if c>=early and allow+sum(j in (3,7) for j in range(p,n))<target:return None
   rest=p in (3,7)
   order=sorted(range(n),key=lambda i:(qq[i] if p==0 else abs(p-i),qq[i]))
   for i in order:
    if mask>>i&1:continue
    s,t,v,q=ss[i],tt[i],vv[i],qq[i]
    if p==0 and q<=prev_start+1e-8:continue
    if c==0 and t>(4 if p==n-1 else 3) and not(f==0 and p==n-1):continue
    if c==1 and t>5:continue
    if c>=late and s==0 and (not rest or any(ss[j]==0 and mask>>j&1 for j in range(n))):continue
    if c>=2 and s<=1 and not rest:continue
    if s in newtiers and not(mask&mask_t[s]):
     if t!=mintech[s]:continue
     if s>1 and s-1 not in seen and not(mask&mask_t.get(s-1,0)):continue
    if f==3 and c==0 and v!='cylinderColumns':continue
    if f==6 and (c<2 and v!='cubeEdges' or c<5 and v=='cubeLoops'):continue
    if left and v!=run:continue
    rr,ll=run,max(0,left-1)
    if v in newvar and not(mask&mask_v[v]):
     if t>3 or n-p<3:continue
     rr,ll=v,2
    if p:
     if rest and q>=qq[last]-1e-8:continue
     if not rest and q<=.90*qq[core]:continue
     if p not in (3,4,7,8) and s>ss[last]+1:continue
    nxt=rec(mask|1<<i,i,core if rest else i,allow+int(s<=1 and p in (3,7)),rr,ll)
    if nxt is not None:return (i,)+nxt
   return None
  z=rec(0,-1,-1,0,'',0)
  if z is None:return None,c+1
  row=[r[i] for i in z];out.append(row);prev_start=Q(row[0]);seen.update(ss);seen_v.update(vv)
 return out,None

def load(f,suffix):
 cs=[c for c in D['chapters'] if c['family']==f];k=json.loads((P/f'family{f}_keys.json').read_text());a=[k[int(x)] for x in (P/f'family{f}{suffix}.out').read_text().split()];n=0;rows=[]
 for c in cs:rows.append(a[n:n+len(c['keys'])]);n+=len(c['keys'])
 return rows
if __name__=='__main__':
 out={}
 for f in range(8):
  keys=json.loads((P/f'family{f}_keys.json').read_text()); best=None
  for suffix in ('','_v5','_v4','_v3','_v2','_v1'):
   rows=load(f,suffix); r,err=reorder(f,rows)
   for name,z in ((suffix,rows),(suffix+'+order',r)):
    if z is None:continue
    issues,med,mq,mx,sm=evaluate(f,z);a4=sum(x['rule'].startswith('A4') for x in issues);new=sum(x['rule'].startswith('R') and x['rule']!='R2_small' for x in issues);known=int(f==0 and any(x['rule']=='A4_tech_cap' and x['chapter']==1 and x['position']==10 for x in issues));bound=[0,0,0,34,50,48,19,28][f]
    # Preserve all new non-capacity rules, then minimize unproven violations; prefer a high final median, followed by late max-size introduction.
    rank=(new, max(0,sm-bound)+(a4-known),max(0,sm-bound),a4-known,-med[-1],-next(i for i,m in enumerate(mx) if m),-mq[-1]);
    if best is None or rank<best[0]:best=(rank,name,z,issues,med,mq,mx,sm)
   print('trial',f,suffix,'reorder fail',err,flush=True)
  rank,name,z,issues,med,mq,mx,sm=best;out[str(f)]=z;print('SELECT',f,name,rank,collections.Counter(x['rule'] for x in issues),flush=True)
 (P/'selected.json').write_text(json.dumps(out,ensure_ascii=False))
