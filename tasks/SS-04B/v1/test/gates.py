# .sky-tools/spice/venv/bin/python gates.py <root> <candidate dump> <SS-04A dump>
# Gates A-D, header audit, spin, poles. Own raw parser, own kernel-text parser, own IAU evaluation.
import sys,json,re,math,hashlib,os
import numpy as np, spiceypy as sp
root,cand,base=sys.argv[1:4]
B={399:('Earth','E',6378.137,'ITRF93',1),301:('Moon','E',1737.4,'MOON_ME_DE440_ME421',1),499:('Mars','W',3396.19,'IAU_MARS',1),
 199:('Mercury','W',2440.53,'IAU_MERCURY',1),299:('Venus','E',6051.8,'IAU_VENUS',-1),599:('Jupiter','W',71492.,'IAU_JUPITER',1),
 699:('Saturn','W',60268.,'IAU_SATURN',1),799:('Uranus','E',25559.,'IAU_URANUS',-1),899:('Neptune','W',24764.,'IAU_NEPTUNE',1)}
JD0=2461403.5; fails=[]
def need(ok,m):
    if not ok: fails.append(m); print('FAIL',m)
manifest=dict(re.match(r'SHA256\((.+)\)= (\w+)',l).groups() for l in open(root+'/tasks/SS-04B/v1/candidate.txt'))
pub={t['id']:t for t in json.load(open(root+'/public/orientation.json'))['tracks']}
chk={t['id']:t for t in json.load(open(root+'/public/check-orientation.json'))['references']}
def raw(i,ax,step):
    n,EW,r,_,_=B[i]; p=f'cache/jpl/orientation-{i}-{ax}-{step}s.json'; data=open(root+'/'+p,'rb').read()
    need(manifest.get(p)==hashlib.sha256(data).hexdigest(),p+' hash')
    d=json.loads(data); need(d['signature']=={'source':'NASA/JPL Horizons API','version':'1.2'} and 'error' not in d,p+' signature')
    h,rest=d['result'].split('$$SOE'); tab=rest.split('$$EOE')[0]
    f={m[0].strip():m[1].strip() for m in re.findall(r'^([A-Z][\w /-]*?)\s*:\s(.*)$',h,re.M)}
    for k,v in {'Target point':'(user defined coordinates below)','Center-site name':'BODY CENTER','Reference frame':'ICRF','Output units':'KM-S',
        'Output type':'GEOMETRIC cartesian states','Output format':'1 (position only)','Step-size':f'{step//60} minutes',
        'Start time':'A.D. 2026-Dec-29 00:00:00.0000 TDB','Stop  time':'A.D. 2026-Dec-30 00:00:00.0000 TDB'}.items(): need(f.get(k)==v,f'{p} header {k}: {f.get(k)}')
    for k in ('Target body name','Center body name'): need(f[k].startswith(f'{n} ({i})'),p+' '+k+f[k])
    need('JDTDB' in h and 'light' not in h.lower(),p+' time/correction')
    need(re.match(r'0\.0, 0\.0, 0\.0 ',f['Center cylindric']) is not None,p+' center site')
    m=re.match(r'([-\d.E+]+), ([-\d.E+]+), ([-\d.E+]+)\s*\{([EW])-lon\(deg\),Dxy\(km\),Dz\(km\)\}',f['Target cylindric']); lon,dxy,dz=map(float,m.groups()[:3])
    need(m[4]==EW,p+' longitude sense '+m[4])
    # east longitude of the site after applying the printed sense
    east=(lon if EW=='E' else -lon)%360; want={'x':(0,r,0),'y':(90,r,0),'z':(None,0,r)}[ax]
    need((want[0] is None or abs((east-want[0]+180)%360-180)<1e-9) and abs(dxy-want[1])<1e-6 and abs(dz-want[2])<1e-6,f'{p} site {lon},{dxy},{dz}')
    rows=[l.split(',') for l in tab.strip().splitlines()]; need(len(rows)==86400//step+1,p+' rows')
    v=[]
    for k,c in enumerate(rows):
        need(abs(float(c[0])-JD0-k*step/86400)<6e-10,f'{p} JD {k}')
        s=k*step; day=29+s//86400; need(c[1].strip()==f'A.D. 2026-Dec-{day} {s//3600%24:02d}:{s//60%60:02d}:00.0000',f'{p} calendar {k} {c[1]}')
        v.append([float(x) for x in c[2:5]])
    v=np.array(v); need(np.all(abs(np.linalg.norm(v,axis=1)/r-1)<1e-12),f'{p} radius {np.max(abs(np.linalg.norm(v,axis=1)/r-1))}')
    src=(pub if step==600 else chk)[i]['sources']['xyz'.index(ax)]
    need(src['raw']==p and src['sha256']==manifest[p] and src['axis']==ax,p+' provenance')
    if EW=='W' and ax=='y': need('-90' in src['url'],p+' url')
    return v/np.linalg.norm(v,axis=1)[:,None], f['Target body name']+(' | EOP '+f.get('EOP file','')+' '+f.get('EOP coverage','') if i==399 else '')
def ang(a,b): return np.degrees(2*np.arcsin(np.minimum(1,np.linalg.norm(a-b,axis=(1,2))/math.sqrt(8))))*3600
def st(e): return f'n={len(e)} max={e.max():.3e} rms={math.sqrt(np.mean(e*e)):.3e}'
# kernel text parser
K={}
txt=open(root+'/.sky-tools/spice/kernels/pck00011.tpc').read()
for blk in re.findall(r'^\\begindata[ \t]*$(.*?)(?=^\\begintext|\Z)',txt,re.M|re.S):
    for k,v in re.findall(r'(\w+)\s*=\s*\(([^)]*)\)',blk): K[k]=[float(x.replace('D','E')) for x in re.findall(r"[-+.\dED]+",v)] if "'" not in v else v
    for k,v in re.findall(r'(\w+)\s*=\s*([-+.\dED]+)\s*$',blk,re.M): K[k]=[float(v)]  # unparenthesised scalars
def iau(i,et):
    d=et/86400.; T=d/36525.; bc=i//100; A=K.get(f'BODY{bc}_NUT_PREC_ANGLES',[]); deg=int(K.get(f'BODY{bc}_MAX_PHASE_DEGREE',[1])[0])
    s=deg+1; th=[math.radians(math.fmod(sum(A[j*s+q]*T**q for q in range(s)),360)) for j in range(len(A)//s)]
    P=[K[f'BODY{i}_{n}'] for n in ('POLE_RA','POLE_DEC','PM')]; N=[K.get(f'BODY{i}_NUT_PREC_{n}',[]) for n in ('RA','DEC','PM')]
    ev=lambda c,x: sum(q*x**j for j,q in enumerate(c))
    ra=ev(P[0],T)+sum(c*math.sin(t) for c,t in zip(N[0],th)); de=ev(P[1],T)+sum(c*math.cos(t) for c,t in zip(N[1],th))
    w=ev(P[2],d)+sum(c*math.sin(t) for c,t in zip(N[2],th)); a,b,c=map(math.radians,(90+ra,90-de,math.fmod(w,360)))
    R3=lambda q:np.array([[math.cos(q),math.sin(q),0],[-math.sin(q),math.cos(q),0],[0,0,1]]); R1=lambda q:np.array([[1,0,0],[0,math.cos(q),math.sin(q)],[0,-math.sin(q),math.cos(q)]])
    return R3(c)@R1(b)@R3(a),(ra,de)
for k in ('pck00011.tpc','earth_000101_270327_261229.bpc','moon_pa_de440_200625.bpc','moon_de440_250416.tf'): sp.furnsh(root+'/.sky-tools/spice/kernels/'+k)
D=json.load(open(cand)); E=json.load(open(base)); T0=(JD0-2451545)*86400; t=np.arange(481)*180
knot=t%600==0; wh=~knot
for i,(n,EW,r,fr,spin) in B.items():
    ref180,ref600=[],[]
    for ax in 'xyz':
        a,info=raw(i,ax,180); b,_=raw(i,ax,600); ref180.append(a); ref600.append(b)
    ref=np.stack(ref180,1); r6=np.stack(ref600,1)
    need(np.max(abs(np.array(chk[i]['axes']).reshape(-1,3,3)-ref))<1e-15,n+' check file equals raw')
    need(np.max(abs(np.cross(ref[:,2],ref[:,0])-ref[:,1]))<1e-9,n+' Y=ZxX')
    M=np.array(D['dump'][str(i)]).reshape(-1,3,3); e=ang(M,ref)
    print(f'\n{n} [{info}]')
    print('  A withheld',st(e[wh]),'| shared',st(e[knot]),'| endpoints',st(e[[0,480]])); need(wh.sum()==432 and knot.sum()==49 and e.max()<=.01,n+' gate A')
    kn=ang(M[::10],r6[::3]); need(kn.max()<=.01,n+' 600 s raw at 30 min')
    et=T0+t; P=np.array([sp.pxform('J2000',fr,x) for x in et]); eb=ang(M,P); er=ang(P,ref)
    print(f'  B {fr} withheld',st(eb[wh]),'| shared',st(eb[knot]),'| endpoints',st(eb[[0,480]]),'| Horizons vs SPICE',st(er))
    if i not in (399,301): need(eb.max()<=.01,n+' gate B')
    if i not in (399,301):
        C=[iau(i,x) for x in et]; Cm=np.array([c[0] for c in C]); ec=ang(M,Cm)
        print('  C own IAU withheld',st(ec[wh]),'| shared',st(ec[knot]),'| endpoints',st(ec[[0,480]])); need(ec.max()<=.01,n+' gate C')
        s=np.degrees(np.arcsin(np.clip(np.linalg.norm(M[:,2]-Cm[:,2],axis=1),0,1)))*3600; print(f'  pole RA/Dec at start {C[0][1][0]:.5f} {C[0][1][1]:.5f}; pole separation max {s.max():.2e} arcsec'); need(s.max()<=.01,n+' pole')
    X=np.concatenate([M,np.array(D['extra'][str(i)])[:,1:].reshape(-1,3,3)]); orth=max(np.max(abs(X@X.transpose(0,2,1)-np.eye(3))),np.max(abs(np.linalg.det(X)-1)))
    print(f'  D n={len(X)} worst {orth:.2e}'); need(orth<=1e-12,n+' gate D')
    ph=np.unwrap(np.arctan2(np.einsum('ij,j->i',M[:,0],M[0,1]),np.einsum('ij,j->i',M[:,0],M[0,0]))); rate=np.degrees(ph[-1])
    steps=np.array([np.degrees(math.atan2(M[k+1,0]@M[k,1],M[k+1,0]@M[k,0])) for k in range(480)]); 
    need(np.all(steps*spin>0),n+' spin'); print(f'  spin {steps.sum():.6f} deg/day; tilt of +Z from ICRF north {math.degrees(math.acos(M[0,2,2])):.3f} deg, from ecliptic north {math.degrees(math.acos(M[0,2]@np.array([0,-math.sin(math.radians(23.4392911)),math.cos(math.radians(23.4392911))]))):.3f}')
    # neglecting-error sanity: 1 s late must be seen
    if str(i) in E['dump']: need(E['dump'][str(i)]==D['dump'][str(i)] and E['extra'][str(i)]==D['extra'][str(i)],n+' differs from SS-04A'); print('  matrices bit-identical to SS-04A at',481+5001,'times')
rr=re.search(r'vec3 pole=normalize\(vec3\(([\d.,]+)\)\)',open(root+'/public/renderer.js').read())[1]; p=np.array([float(x) for x in rr.split(',')]); p/=np.linalg.norm(p)
S=np.array(D['dump']['699']).reshape(-1,3,3)[:,2]; print('\nSaturn ring shader pole vs map pole max',math.degrees(np.max(np.linalg.norm(S-p,axis=1))),'deg')
bp={t['id']:t for t in json.load(open(os.path.dirname(base)+'/base04a/orientation.json'))['tracks']}
need(all(bp[i]==pub[i] for i in (399,301,499)),'old tracks changed'); print('Earth, Moon, Mars tracks (states, sources, model) equal SS-04A:',all(bp[i]==pub[i] for i in (399,301,499)))
print('\nRESULT','FAIL '+str(fails) if fails else 'PASS')
