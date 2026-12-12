import itertools as it
from functools import lru_cache
@lru_cache(None)
def geom(n):
 pts=[];faces=[]
 for f,r,c in it.product(range(6),range(n),range(n)):
  x=2*c-n+1;y=n-1-2*r
  pts.append([(x,y,n),(n,y,-x),(-x,y,-n),(-n,y,x),(x,n,-y),(x,-n,y)][f]);faces.append((f,r,c))
 groups=[tuple(i for i,p in enumerate(pts) if p[ax]==v) for ax in range(3) for v in range(1-n,n,2)]
 adj=[[] for p in pts];edges=[[] for p in pts]
 for i,j in it.combinations(range(len(pts)),2):
  f,r,c=faces[i];g,s,t=faces[j];a,b=pts[i],pts[j];dist=sum(abs(x-y) for x,y in zip(a,b))
  if f==g: contact=max(abs(r-s),abs(c-t))<=1;edge=abs(r-s)+abs(c-t)==1
  else:contact=dist<=4 and all(not(abs(x)==n or abs(y)==n) or abs(x-y)==1 for x,y in zip(a,b));edge=contact and dist==2
  if contact:adj[i].append(j);adj[j].append(i)
  if edge:edges[i].append(j);edges[j].append(i)
 lookup={p:i for i,p in enumerate(pts)};perms=[tuple(lookup[tuple(sign[k]*p[ax[k]] for k in range(3))] for p in pts) for ax in it.permutations(range(3)) for sign in it.product([-1,1],repeat=3)]
 assert len(set(perms))==48
 for pm in perms:
  assert {frozenset(pm[i] for i in g) for g in groups}==set(map(frozenset,groups))
  assert all({pm[j] for j in adj[i]}==set(adj[pm[i]]) for i in range(len(pts)))
 return pts,groups,adj,edges,perms

def orbit(n,sol):return (n,min(tuple(sorted(p[i] for i in sol)) for p in geom(n)[4]))
def validate(n,sol,regions=None):
 pts,groups,adj,edges,perms=geom(n);s=set(sol)
 assert len(s)==3*n and s<=set(range(len(pts))) and all(len(s.intersection(g))==2 for g in groups) and all(not s.intersection(adj[i]) for i in s)
 if regions is not None:
  assert len(regions)==len(pts) and set(regions)==set(range(3*n//2))
  for r in set(regions):
   cells={i for i,v in enumerate(regions) if v==r};assert len(s&cells)==2
   seen={next(iter(cells))};todo=list(seen)
   while todo:
    for j in edges[todo.pop()]:
     if j in cells and j not in seen:seen.add(j);todo.append(j)
   assert seen==cells
 return True
if __name__=='__main__':
 import json
 for n in (4,6):
  p,g,a,e,pm=geom(n);open(f'cube_geom_{n}.json','w').write(json.dumps(dict(n=n,groups=g,adjacency=a,edges=e,perms=pm)))
  print(n,len(p),len(g),len(pm))
