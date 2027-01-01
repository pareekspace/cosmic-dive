"""Science check, step 3. compare.py PROJECT PLAN OUT RESULT.json — run with the SPICE venv."""
import json,sys,math,collections,re
import numpy as np, spiceypy as sp
R,plan,out,save=sys.argv[1:5];P=json.load(open(plan));O=json.load(open(out));bad=[];n=0
man=json.load(open(R+'/public/ephemeris/manifest.json'));B={b['id']:b for b in man['bodies']}
def need(ok,msg):
    global n;n+=1
    if not ok:bad.append(msg)
# Position limits (mm) and where they were approved. Velocity (mm/s) exists only for some.
L={399:(1,.01,'SS-02 research.md'),301:(10,.01,'SS-02 research.md'),199:(1,.01,'SS-04A research.md'),299:(1,.01,'SS-04A research.md'),
 599:(3,.02,'SS-04A research.md'),699:(5,.03,'SS-04A research.md'),799:(8,.04,'SS-04A research.md'),899:(10,.05,'SS-04A research.md'),
 499:(1,None,'EXPLORER.md / SS-01'),401:(20000,None,'EXPLORER.md / SS-01'),402:(200,None,'EXPLORER.md / SS-01')}
for i,l in {501:837,502:85.1,503:10,504:10,601:5100,602:1320,603:439,604:129,605:24.1,606:10,608:10,701:89.7,702:17.5,703:10,704:10,705:620,801:10,802:10}.items():L[i]=(l,None,'SS-05A README.md')
HALF={199,299,599,699,799,899}                       # SS-04A also limits the RMS to half
rows=collections.defaultdict(list);seam=0
for c,o in zip(P['cases'],O['cases']):
    r=np.array(c['ref']);e=np.linalg.norm(np.array(o['pos'])-r[:3])*1e6
    v=np.linalg.norm(np.array(o['vel'])-r[3:])*1e6 if o['vel'] and len(r)==6 else None
    if c['kind']=='seam':
        need(o['pos']==c['ref'][:3],f"{c['id']} edge {c['t']}: {e} mm");seam+=1
        if 'before' in o:need(o['before']==o['pos'] and o['beforeSampler']==o['sampler'] and o.get('turn',0)<1e-14,f"{c['id']} seam {c['t']}")
        continue
    rows[c['id'],c['kind']].append((e,v,c['knot'],c.get('drawn',False),c['t']))
    if c['knot'] and c['kind']=='parent':need(e==0,f"{c['id']} knot {c['t']} {e}")
table=[]
for i,b in B.items():
    for kind in ('parent','sun'):
        if (i,kind) not in rows:continue
        lim=L[i][0]+(L[b['center']][0] if kind=='sun' else 0)
        a=[x for x in rows[i,kind]];off=[x for x in a if not x[2]];dr=[x for x in off if x[3]]
        f=lambda s:(max(x[0] for x in s),math.sqrt(sum(x[0]**2 for x in s)/len(s)))
        m,r=f(off);dm,dr2=f(dr);ka=[x for x in a if x[2]];vs=[x[1] for x in off if x[1] is not None]
        need(max(x[0] for x in a)<=lim,f'{b["name"]} {kind} {m} > {lim}');need(i not in HALF or r<=lim/2,f'{b["name"]} RMS {r}')
        if L[i][1] and kind=='parent':need(max(vs)<=L[i][1],f'{b["name"]} velocity {max(vs)}')
        if L[i][1] and i in HALF:need(math.sqrt(sum(v*v for v in vs)/len(vs))<=L[i][1]/2,b['name']+' velocity RMS')
        table.append(dict(id=i,name=b['name'],relative_to='Sun' if kind=='sun' or b['center']==10 else B[b['center']]['name'],withheld=len(off),max_mm=m,rms_mm=r,drawn=len(dr),drawn_max=dm,drawn_rms=dr2,limit_mm=lim,limit_from=L[i][2],vmax=max(vs) if vs else None,ratio=m/lim))
for kind_count in [sum(t['drawn'] for t in table)]:need(kind_count>=2000,'too few drawn')
need(len({t['id'] for t in table})==29,'bodies')
# Orientation. A row of the matrix is a body axis in ICRF.
def ang(a,b):
    a,b=np.array(a)/np.linalg.norm(a),np.array(b)/np.linalg.norm(b);return 2*math.asin(min(1,np.linalg.norm(a-b)/2))*206264.80624709636
K=R+'/.sky-tools/spice/kernels/'
import hashlib
pin={k['file']:k['sha256'] for k in man['rotation']['kernels']}
for k in ['pck00011.tpc','moon_pa_de440_200625.bpc','moon_de440_250416.tf','earth_000101_270327_261229.bpc']:
    h=hashlib.sha256(open(K+k,'rb').read()).hexdigest();need(pin.get(k,h)==h,k+' hash');sp.furnsh(K+k)
A=collections.defaultdict(list);S=collections.defaultdict(list)
et=lambda t:(2461403.5-2451545)*86400+t
for c,o in zip(P['axes'],O['axes']):
    M=np.array(o).reshape(3,3)
    A[c['id']].append((max(ang(M[0],c['x']),ang(M[2],c['z'])),c['knot']))
    need(abs(M@M.T-np.eye(3)).max()<=1e-12 and abs(np.linalg.det(M)-1)<=1e-12,f"{c['id']} not a rotation")
for c,o in zip(P['spice'],O['spice']):
    M=np.array(o).reshape(3,3);T=np.array(sp.pxform('J2000',B[c['id']]['orientation']['frame'],et(c['t'])))
    S[c['id']].append(max(ang(M[k],T[k]) for k in range(3)))
# Pole and spin seen in the sampled matrices against published IAU 2015 values typed in by hand (Archinal et al. 2018), epoch terms only.
IAU={199:(281.0103,61.4155,6.1385108),299:(272.76,67.16,-1.4813688),399:(0,90,360.9856),301:(269.9949,66.5392,13.17635815),499:(317.269202,54.432516,350.891982),
 599:(268.056595,64.495303,870.5360),699:(40.589,83.537,810.7939024),799:(257.311,-15.175,-501.1600928),899:(299.36,43.46,541.1397757),
 501:(268.05,64.50,203.4889538),606:(39.4827,83.4279,22.5769768),703:(257.43,-15.10,-41.3514316),801:(299.36,41.17,-61.2572637)}
# Triton's pole swings by tens of degrees, so its epoch terms alone do not describe it: add the first four terms of the IAU series.
N7=math.radians(177.85+52.316*(2461403.5-2451545)/36525)
IAU[801]=(299.36-32.35*math.sin(N7)-6.28*math.sin(2*N7)-2.08*math.sin(3*N7)-.74*math.sin(4*N7),41.17+22.55*math.cos(N7)+2.10*math.cos(2*N7)+.55*math.cos(3*N7)+.16*math.cos(4*N7),-61.2572637)
orient=[]
for i,b in B.items():
    if i not in A:continue
    lim=.01;sl=.1 if i==399 else .01
    a=[x[0] for x in A[i] if not x[1]];s=S[i]
    need(max(x[0] for x in A[i])<=lim,f'{b["name"]} axes {max(a)}');need(max(s)<=sl,f'{b["name"]} SPICE {max(s)}')
    ts=sorted((c['t'],np.array(o).reshape(3,3)) for c,o in zip(P['axes'],O['axes']) if c['id']==i)
    pole=ts[0][1][2];ra=math.degrees(math.atan2(pole[1],pole[0]))%360;dec=math.degrees(math.asin(pole[2]))
    row=dict(id=i,name=b['name'],frame=b['orientation']['frame'],axes=len(a),axes_max=max(a),axes_rms=math.sqrt(sum(x*x for x in a)/len(a)),spice=len(s),spice_max=max(s),spice_rms=math.sqrt(sum(x*x for x in s)/len(s)),limit=lim,spice_limit=sl,pole=(round(ra,3),round(dec,3)))
    if i in IAU:
        r0,d0,w=IAU[i];dt=(ts[1][0]-ts[0][0])/86400;M=ts[1][1]@ts[0][1].T;turn=math.degrees(math.atan2(M[0][1],M[0][0]))
        k=round((w*dt-turn)/360);rate=(turn+360*k)/dt
        q=[math.cos(math.radians(d0))*math.cos(math.radians(r0)),math.cos(math.radians(d0))*math.sin(math.radians(r0)),math.sin(math.radians(d0))]
        row.update(pole_off_deg=round(ang(pole,q)/3600,3),rate=round(rate,4),iau_rate=w);need(ang(pole,q)/3600<2 and abs(rate-w)<.3 and rate*w>0,f'{b["name"]} IAU pole or spin {row}')
    orient.append(row)
# What the responses say about themselves against the manifest and the documents.
seen=collections.Counter()
for name,i,c,H in P['headers']:
    b=B[i];sun=(b if b['center']==10 else B[b['center']])['centerSolution'];src=b['centerSolution'] if c==b['center'] else sun
    cn='Sun' if c==10 else B[c]['name']
    for k,v in {'Target body name':f"{b['name']} ({i}) {{source: {b['targetSolution']}}}",'Center body name':f'{cn} ({c}) {{source: {src}}}','Center-site name':'BODY CENTER','Output units':'KM-S','Output type':'GEOMETRIC cartesian states','Reference frame':'ICRF'}.items():need(H[k]==v,f'{name} {k}: {H[k]} expected {v}')
    need(H['Start time'].endswith('TDB'),name+' time scale');seen[H['Reference frame'],H['Output units'],H['Output type'],H['Start time'][-3:]]+=1
# TDB - UTC: every daily value in the raw observer table against the constant in the app.
u=json.load(open(R+'/cache/jpl/13w-tdb-utc.json'))['result'].split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()
u=[float(l.split(',')[3]) for l in u];C=O['checks'];need(len(u)==94 and max(abs(x-C['text']['offset']) for x in u)<=.002,'TDB-UTC');print('TDB-UTC',len(u),'days',min(u),'to',max(u),'app',C['text']['offset'])
for k in ('sample','load','week'):
    for t,m in C[k].items():need(m.startswith('RangeError'),f'{k}({t}): {m}')
need(C['clock']['before'].startswith('RangeError') and C['clock']['after'].startswith('RangeError') and C['clock']['moved']==0 and C['clock']['end']==[True,False],'clock '+str(C['clock']))
json.dump(dict(seed=P['seed'],checks=n,failures=bad,positions=table,orientation=orient,headers={str(k):v for k,v in seen.items()},limits_check=C),open(save,'w'),indent=1)
print('seed',P['seed'],'| checks',n,'| failures',len(bad));print('\n'.join(bad[:20]))
print('withheld off-knot rows',sum(t['withheld'] for t in table),'drawn',sum(t['drawn'] for t in table),'| edges and seams',seam)
print(f"{'body':10}{'from':9}{'rows':>5}{'max mm':>12}{'RMS mm':>12}{'drawn':>6}{'max':>12}{'RMS':>12}{'limit':>9} {'v max':>10}  limit from")
for t in table:print(f"{t['name']:10}{t['relative_to']:9}{t['withheld']:5}{t['max_mm']:12.4f}{t['rms_mm']:12.4f}{t['drawn']:6}{t['drawn_max']:12.4f}{t['drawn_rms']:12.4f}{t['limit_mm']:9} {'%.5f'%t['vmax'] if t['vmax'] is not None else '-':>10}  {t['limit_from']}")
print('orientation, arcsec: Horizons axes off-knot max/RMS (n), SPICE max/RMS (n), pole, IAU')
for t in orient:print(f"{t['name']:10}{t['frame']:15}{t['axes_max']:.6f} {t['axes_rms']:.6f} ({t['axes']})  {t['spice_max']:.6f} {t['spice_rms']:.6f} ({t['spice']}) {t['pole']} off {t.get('pole_off_deg')} deg, spin {t.get('rate')} / {t.get('iau_rate')}")
print('headers',dict(seen));print(json.dumps(C,indent=1))
