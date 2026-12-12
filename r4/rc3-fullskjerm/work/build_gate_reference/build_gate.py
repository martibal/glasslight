"""Fail closed on every active two-light campaign; historical boards are excluded.
For future 3D families supply global solutionIds and physical layout in specs/catalog.
"""
import json,sys,collections
from pathlib import Path
from solution_diversity import audit,signature
from cube_geometry import orbit as cube_orbit,validate as validate_cube
ONE_ONLY={2,4,5}
TARGET={8,9,11,14,15}
NAMES=['classic','form','lantern','cylinder','linked','shared','cube','sphere']
def cylinder_orbit(rows,cols,sol):
    assert cols==2*rows
    return (rows,cols,min(tuple(sorted((rows-1-i//cols if flip else i//cols)*cols+(d*(i%cols)+shift)%cols for i in sol)) for flip in (False,True) for d in (-1,1) for shift in range(cols)))

def physical_orbit(f,b,spec,lib):
    # A new topology must provide a reviewed geometric adapter, never a claimed orbit string.
    if f==11:
        assert b['faces']==1 and spec['topology']=='pairedCylinder' and lib['wrap'] and lib['pairedCylinder'] and lib['shape']=='cylinder'
        return cylinder_orbit(b['rows'],b['columns'],lib['solutionIds'])
    if f==15:
        assert b['faces']==1 and spec['topology']=='orbital' and lib['wrap'] and lib['orbital'] and lib['shape']=='orbital' and not lib.get('pairedCylinder')
        # Physical sphere grid preserves the polar axis: rotations/reflections of longitude and north-south inversion.
        return cylinder_orbit(b['rows'],b['columns'],lib['solutionIds'])
    if f==14:
        n=b['rows']; assert b['faces']==6 and b['columns']==n and n in (4,6) and spec['topology']=='globalCube' and spec['n']==n and spec['regions']==lib['regions'] and lib['globalCube'] is True and lib['k']==2 and b['lights']==3*n
        assert lib['solid']=='cube' and len(lib['faces'])==6 and all(x['n']==n and x['k']==2 and len(x['map'])==n*n for x in lib['faces'])
        assert [v for x in lib['faces'] for v in x['map']]==spec['regions']
        assert sorted(i*n*n+j for i,x in enumerate(lib['faces']) for j in x['solutionIds'])==sorted(lib['solutionIds'])
        validate_cube(n,lib['solutionIds'],spec['regions'])
        return cube_orbit(n,lib['solutionIds'])
    raise AssertionError(('physical symmetry adapter not yet qualified',f))

def check_orbits(chapters):
    previous=None;report=[]
    for i,orbits in enumerate(chapters,1):
        counts=collections.Counter(orbits)
        assert max(counts.values(),default=0)<=2,('physical orbit cap',i,counts)
        assert all(a!=b for a,b in zip([previous]+orbits,orbits)),('adjacent physical orbit',i)
        previous=orbits[-1];report.append({'chapter':i,'classes':len(counts),'max_repeat':max(counts.values()),'adjacent_repeats':0})
    return report

def check_catalog(data,library,specs,require_complete=False):
    catalog={b['id']:b for b in data['boards']}; assert len(catalog)==len(data['boards'])
    plan={};bank={};used=set();physical={}
    assert not any(c['family'] in {i+8 for i in ONE_ONLY} for c in data['chapters']), 'one-light-only family has two-light chapter'
    assert not any(b['family'] in ONE_ONLY and (b.get('k',1)!=1 or b['id'] in specs) for b in data['boards']), 'one-light-only family has two-light board'
    assert not any(k in specs and catalog[k]['family'] in ONE_ONLY for k in specs if k in catalog), 'one-light-only family has two-light spec'
    assert all(any(c['family']==f for c in data['chapters']) for f in ONE_ONLY), 'missing one-light campaign'
    active_families={c['family'] for c in data['chapters'] if c['family']>=8}
    assert active_families<=TARGET, 'family outside approved rollout'
    if require_complete: assert active_families==TARGET, 'rollout incomplete' 
    for f in range(8,16):
        cs=sorted((c for c in data['chapters'] if c['family']==f),key=lambda c:c['chapter'])
        if not cs:continue
        assert len(cs) in ([7,8] if f in [8,9] else [6,8] if f==14 else [8]),(f,'chapter count')
        assert [c['chapter'] for c in cs]==list(range(1,len(cs)+1)),(f,'chapter numbering')
        plan[NAMES[f-8]]=[c['keys'] for c in cs]
        orbit_chapters=[]
        for c in cs:
            orbits=[]
            for k in c['keys']:
                assert k not in used and k in catalog and k in specs and k in library,(f,k,'missing/duplicate board')
                used.add(k);b=catalog[k];spec=specs[k];lib=library[k];sol=lib['solutionIds'];assert b.get('k')==2 and b['family']==f-8 and sorted(sol)==sorted(spec['solution']),(k,'metadata/solution mismatch')
                assert len(set(sol))==len(sol) and all(0<=i<b['rows']*b['columns']*b['faces'] for i in sol),k
                bank[k]={'id':k,'rows':b['rows'],'cols':b['columns'],'faces':b['faces'],'solution':sol}
                if f in [8,9]:
                    n=b['rows'];assert n==b['columns'] and (n==8 if f==8 and c['chapter']==1 and k in c['keys'][:2] else n>=9),(k,'size rule')
                    assert spec['regions']==lib['map'] and all(lib['map'][i]>=0 for i in sol),k
                if f>=10:
                    orbits.append(physical_orbit(f,b,spec,lib))
                    if f in (11,15):
                        r,w=b['rows'],b['columns'];assert r in (6,7,8) and w==2*r and spec['n']==w and spec['rows']==r and spec['regions']==lib['map'] and len(lib['map'])==r*w and len(sol)==2*r and lib['k']==2 and b['lights']==2*r
                        assert set(lib['map'])==set(range(r))
                        assert collections.Counter(i//w for i in sol)==collections.Counter({j:2 for j in range(r)})
                        assert collections.Counter(i%r for i in sol)==collections.Counter({j:2 for j in range(r)})
                        assert collections.Counter(lib['map'][i] for i in sol)==collections.Counter({j:2 for j in range(r)})
                        assert not any(abs(i//w-j//w)<=1 and min(abs(i%w-j%w),w-abs(i%w-j%w))<=1 for p,i in enumerate(sol) for j in sol[p+1:])
            if f>=10:orbit_chapters.append(orbits)
        if f>=10:physical[NAMES[f-8]]=check_orbits(orbit_chapters)
        if f==11:
            assert [collections.Counter(catalog[k]['rows'] for k in c['keys']) for c in cs]==[collections.Counter({6:10})]*5+[collections.Counter({7:10}),collections.Counter({7:5,8:5}),collections.Counter({8:10})]
        if f==15:
            assert [collections.Counter(catalog[k]['rows'] for k in c['keys']) for c in cs]==[collections.Counter({6:10})]*5+[collections.Counter({7:10})]*2+[collections.Counter({7:6,8:4})]
    assert not any(c['family']>=16 for c in data['chapters'])
    assert 'classic' in plan and 'form' in plan and 'cylinder' in plan and 'sphere' in plan,'missing baseline or sphere campaigns'
    assert len({signature(b) for b in bank.values()})==len(bank), 'global displayed solution reuse'
    rows,errors=audit(plan,bank);assert not errors and not any(r['holes'] for r in rows),errors
    return {'status':'PASS','rolloutComplete':active_families==TARGET,'targetTwoLightFamilies':5,'integratedTwoLightFamilies':len(active_families),'familyStatus':{name:('complete_one_light_only' if i in ONE_ONLY else 'complete_two_light' if i+8 in active_families else 'pending_two_light') for i,name in enumerate(NAMES)},'chapters':rows,'physicalSymmetry':physical,'activeBoards':len(used),'uniqueDisplayedSolutions':len({signature(b) for b in bank.values()})}
if __name__=='__main__':
    s=Path(sys.argv[1]).read_text();dec=json.JSONDecoder()
    def get(k):
        i=s.index(k+'=')+len(k)+1;i+=14 if s.startswith('Object.freeze(',i) else 0;return dec.raw_decode(s,i)[0]
    print(json.dumps(check_catalog(get('GL27_DATA'),{**get('BOARD_LIBRARY'),**get('LANTERN_LIBRARY')},get('GLCP13_SPECS'),'--require-complete' in sys.argv[2:]),indent=2))
