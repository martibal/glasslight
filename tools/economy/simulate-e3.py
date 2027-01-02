import json, random, statistics as st
random.seed(1)
# --- proposal (E3) ---
BOARD={'bronse':4,'solv':7,'gull':10}; PERFECT=3
DAILY={'bronse':15,'solv':22,'gull':30}
DAYGOAL=15            # tre brett i dag
FIRST_BOARD=30        # forste losning noensinne
MILESTONES={3:50,7:150,14:250,30:500,50:500,100:1000}
WEEKLY_GOAL=50; WEEKLY_ALL=75
COMEBACK=50           # etter 3+ dager borte
FREEZE_PER_WEEK=1
# --- players, from Wordle (YouGov: 57% hver dag, 25% de fleste dager, 18% sjeldnere) ---
SEG={'Daglig':dict(p_play=0.93,boards=(5,10),share=.57),
     'De fleste dager':dict(p_play=0.65,boards=(4,8),share=.25),
     'Av og til':dict(p_play=0.22,boards=(3,6),share=.18)}
MIX=[('gull',.6),('solv',.3),('bronse',.1)]
def medal():
  r=random.random();a=0
  for m,p in MIX:
    a+=p
    if r<a:return m
def run(seg,days=180):
  s=SEG[seg];bal=0;streak=0;best=0;freezes=0;absent=0;hist=[];first=True;weekgoals=0;milestones_hit=set();week_days=0;week_boards=0;week_gold=0
  for d in range(days):
    play = d==0 or random.random()<s['p_play']
    if d%7==0 and d>0:
      g=(week_boards>=15)+(week_days>=4)+(week_gold>=5)
      bal+=g*WEEKLY_GOAL+(WEEKLY_ALL if g==3 else 0);week_days=week_boards=week_gold=0
    if play:
      if absent>=3:bal+=COMEBACK
      absent=0;week_days+=1
      n=random.randint(*s['boards'])
      for i in range(n):
        m=medal();v=BOARD[m]+(PERFECT if m=='gull' and random.random()<.3 else 0)
        if first:v+=FIRST_BOARD;first=False
        bal+=v;week_boards+=1;week_gold+=m=='gull'
      bal+=DAILY[medal()]
      if n>=3:bal+=DAYGOAL
      streak+=1;best=max(best,streak)
      if streak in MILESTONES and streak not in milestones_hit:bal+=MILESTONES[streak];milestones_hit.add(streak)
      if streak%7==0:freezes=min(2,freezes+FREEZE_PER_WEEK)
    else:
      absent+=1
      if freezes>0:freezes-=1
      else:streak=0
    hist.append(bal)
  return hist
res={}
for seg in SEG:
  runs=[run(seg) for _ in range(400)]
  res[seg]={d:round(st.median(r[d-1] for r in runs)) for d in (1,3,7,14,30,60,90,180)}
print(json.dumps(res,indent=1,ensure_ascii=False))
# first session: daily player day 1 lumen after k boards (median)
fs=[]
for k in (1,2,3,5):
  v=FIRST_BOARD+sum(BOARD['gull']*.6+BOARD['solv']*.3+BOARD['bronse']*.1 for _ in range(k));fs.append((k,round(v)))
print('first session after k boards',fs)
json.dump(res,open('res.json','w'))
