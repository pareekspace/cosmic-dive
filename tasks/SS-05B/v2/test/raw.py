# raw.py <root> <dump>: own parser of the 501-504 responses, position, velocity, orientation and SPICE checks.
import sys,json,re,math,hashlib,random
import numpy as np, spiceypy as sp
root,dump=sys.argv[1:3]; D=json.load(open(dump)); JD0=2461403.5; fails=[]
def need(ok,m):
    if not ok: fails.append(m); print('FAIL',m)
man=dict(re.match(r'SHA256\((.+)\)= (\w+)',l).groups() for l in open(root+'/tasks/SS-05B/v2/candidate.txt'))
names={601:'Mimas',602:'Enceladus',603:'Tethys',604:'Dione',605:'Rhea',606:'Titan',608:'Iapetus'}; LIM={601:5100,602:1320,603:439,604:129,605:24.1,606:10,608:10}
def parse(p,mins,want,ncol):
    data=open(f'{root}/cache/jpl/{p}.json','rb').read(); f=f'cache/jpl/{p}.json'
    need(man.get(f)==hashlib.sha256(data).hexdigest(),p+' not in manifest'); d=json.loads(data)
    need(d['signature']=={'source':'NASA/JPL Horizons API','version':'1.2'} and set(d)=={'signature','result'},p+' keys')
    h,rest=d['result'].split('$$SOE'); tab,tail=rest.split('$$EOE')
    H={m[0].strip():re.sub(r'\s+',' ',m[1].strip()) for m in re.findall(r'^([A-Z][\w /-]*?)\s*:\s(.*)$',h,re.M)}
    std={'Center-site name':'BODY CENTER','Reference frame':'ICRF','Output units':'KM-S','Output type':'GEOMETRIC cartesian states',
     'Step-size':f'{mins} minutes','Start time':'A.D. 2026-Dec-29 00:00:00.0000 TDB','Stop  time':'A.D. 2026-Dec-30 00:00:00.0000 TDB',**want}
    for k,v in std.items(): need(H.get(k)==v,f'{p} {k}: {H.get(k)} != {v}')
    need('JDTDB' in h and 'Calendar Date (TDB)' in h and not re.search('light-time|LT\\+S|astrometric',h,re.I),p+' time or correction')
    rows=[r.rstrip(',').split(',') for r in tab.strip().splitlines()]; need(len(rows)==1440//mins+1,p+' count')
    v=[]
    for k,c in enumerate(rows):
        need(abs(float(c[0])-JD0-k*mins/1440)<6e-10,f'{p} JD {k}'); m=k*mins
        need(c[1].strip()=='A.D. 2026-Dec-%02d %02d:%02d:00.0000'%(29+m//1440,m//60%24,m%60),f'{p} calendar {k}')
        need(len(c)==2+ncol,p+' columns'); v.append([float(x) for x in c[2:]])
    v=np.array(v); need(np.isfinite(v).all(),p+' finite'); return v,H,re.sub(r'\s+',' ',tail)
st=lambda e:f'{e.max():.4g} / {math.sqrt(np.mean(e*e)):.4g}'
jp,HJ,_=parse('699-10-3m',3,{'Output format':'2 (position and velocity)'},6); print('Saturn 3m header:',HJ['Target body name'],'|',HJ['Center body name'])
j5,_,_=parse('699-10-5m',5,{'Output format':'2 (position and velocity)'},6)
pub={t['id']:t for t in json.load(open(root+'/public/satellites-699.json'))['tracks']}
pl=next(p for p in json.load(open(root+'/public/planets.json'))['planets'] if p['id']==699)
def herm(S,t):
    i=np.minimum(143,(t//600).astype(int)); u=(t/600-i)[:,None]; a,b=S[i],S[i+1]
    p=(1+2*u)*(1-u)**2*a[:,:3]+u*(1-u)**2*600*a[:,3:]+u*u*(3-2*u)*b[:,:3]+u*u*(u-1)*600*b[:,3:]
    v=6*u*(1-u)*(b[:,:3]-a[:,:3])/600+(1-4*u+3*u*u)*a[:,3:]+(3*u*u-2*u)*b[:,3:]; return p,v
for k in ('pck00011.tpc',): sp.furnsh(root+'/.sky-tools/spice/kernels/'+k)
T0=(JD0-2451545)*86400; t3=np.arange(481)*180; kn=t3%600==0; wh=~kn
random.seed(505); sub=np.array(sorted(random.sample(list(np.where(wh)[0]),60)))
def ang(a,b): return np.degrees(2*np.arcsin(np.minimum(1,np.linalg.norm(a-b,axis=(1,2))/math.sqrt(8))))*3600
for i,n in names.items():
    lab=lambda o,c:{'Target body name':f'{n} ({i}) {{source: sat441l}}','Center body name':f'{o} ({c}) {{source: {"DE441" if c==10 else "sat441l"}}}','Output format':'2 (position and velocity)'}
    five,_,_=parse(f'{i}-699-5m',5,lab('Saturn',699),6); three,_,_=parse(f'{i}-699-3m',3,lab('Saturn',699),6); sun,_,_=parse(f'{i}-10-3m',3,lab('Sun',10),6)
    need((five[::3]==three[::5]).all(),n+' common 15 min rows'); lim=LIM[i]
    c=np.linalg.norm(sun[:,:3]-jp[:,:3]-three[:,:3],axis=1)*1e6; cv=np.linalg.norm(sun[:,3:]-jp[:,3:]-three[:,3:],axis=1)*1e6
    print(f'\n{n}: range {np.linalg.norm(three[:,:3],axis=1).min():.0f} to {np.linalg.norm(three[:,:3],axis=1).max():.0f} km. Raw consistency Sun-(Saturn+moon) mm {st(c)}, mm/s {st(cv)}'); need(c.max()<=5,n+' consistency')
    S=np.array(pub[i]['states']); need(S.shape==(145,6) and (S==five[::2]).all(),n+' public knots equal 10 min raw'); P=np.array(D['rel'][str(i)]); Q=np.array(D['sun'][str(i)])
    need((P[::10]==S[:,:3]).all(),n+' knots exact in production'); need((P[0]==five[0,:3]).all() and (P[-1]==five[-1,:3]).all(),n+' endpoints')
    e=lambda a,b:np.linalg.norm(a-b,axis=1)*1e6
    mid=e(P[5::10],five[1::2,:3]); need(len(mid)==144,'144'); ep=e(P[::3],three[:,:3]); es=e(Q[::3],sun[:,:3]); need(wh.sum()==432,'432')
    hv=herm(S,t3)[1]; need(e(herm(S,t3)[0],P[::3]).max()<1e-2,n+' own Hermite agrees'); JS=np.array(pl['states']); jv=herm(JS,t3)[1]
    vm=herm(S,np.arange(144)*600+300)[1]
    print(f'  knots and endpoints exact; midpoints(144) mm {st(mid)}, mm/s {st(e(vm,five[1::2,3:]))}')
    print(f'  withheld(432) Saturn mm {st(ep[wh])} limit {lim}; mm/s {st(e(hv,three[:,3:])[wh])}; seeded 60 {st(ep[sub])}')
    print(f'  withheld(432) Sun mm {st(es[wh])} limit {lim+5:.1f}; mm/s {st(e(hv+jv,sun[:,3:])[wh])}; seeded 60 {st(es[sub])}; Sun knots(49) {st(es[kn])}; endpoints {es[0]:.3g}, {es[480]:.3g}')
    need(mid.max()<=lim and ep.max()<=lim,n+' LIMIT Saturn'); need(es.max()<=lim+5,n+' LIMIT Sun')
    # orientation
    R=[float(x) for x in sp.bodvrd(str(i),'RADII',3)[1]]; need(pub[i]['axesKm']==R,n+' radii'); axes={}
    for ax in (['x','y','z'] if i==601 else ['x','z']):
        v,H,_=parse(f'orientation-{i}-{ax}-180s',3,{'Target body name':f'{n} ({i}) {{source: sat441l}}','Center body name':f'{n} ({i}) {{source: sat441l}}','Target point':'(user defined coordinates below)','Output format':'1 (position only)'},3)
        m=re.match(r'([-\d.E+]+), ([-\d.E+]+), ([-\d.E+]+) \{([EW])-lon\(deg\),Dxy\(km\),Dz\(km\)\}',H['Target cylindric']); lon,dxy,dz=map(float,m.groups()[:3]); need(m[4]=='W',n+' sense')
        east=(-lon)%360; a=R[0]; w={'x':(0,a,0),'y':(90,a,0),'z':(None,0,a)}[ax]; need((w[0] is None or east==w[0]) and dxy==w[1] and dz==w[2],f'{n} {ax} site {lon},{dxy},{dz}')
        L=np.linalg.norm(v,axis=1); need(abs(L/a-1).max()<1e-12,n+' length'); axes[ax]=v/L[:,None]
    y=np.cross(axes['z'],axes['x']); 
    if 'y' in axes: need(abs(y-axes['y']).max()<1e-9,n+' measured Y'); print('  Mimas measured +Y equals Z x X to',f"{abs(y-axes['y']).max():.1e}")
    ref=np.stack([axes['x'],y,axes['z']],1); M=np.array(D['mat'][str(i)]).reshape(-1,3,3); h=ang(M[::3],ref)
    et=T0+np.array(D['times']); K=np.array([sp.pxform('J2000','IAU_'+n.upper(),x) for x in et]); s=ang(M,K); w1=np.array(D['times'])%600!=0
    sx=np.array([sp.pxform('J2000','IAU_'+n.upper(),T0+x) for x in D['extra'][:2000]]); X=np.array(D['matExtra'][str(i)]).reshape(-1,3,3)
    print(f'  arcsec: Horizons withheld(432) {st(h[wh])}, knots {st(h[kn])}, endpoints {st(h[[0,480]])}; SPICE withheld(1296, 60 s) {st(s[w1])}, seeded 2000 {st(ang(X[:2000],sx))}')
    need(h.max()<=.01 and s.max()<=.01 and ang(X[:2000],sx).max()<=.01,n+' LIMIT orientation')
    A=np.concatenate([M,X]); o=max(abs(A@A.transpose(0,2,1)-np.eye(3)).max(),abs(np.linalg.det(A)-1).max()); need(o<=1e-12,n+' matrix')
    sm=M[::3]; steps=np.degrees([math.atan2(sm[k+1,0]@sm[k,1],sm[k+1,0]@sm[k,0]) for k in range(480)]); PM=sp.bodvrd(str(i),'PM',3)[1][1]
    need((steps>0).all() and abs(steps.sum()-PM)<.01,n+' spin'); r=three[:,:3]; toJ=-r/np.linalg.norm(r,axis=1)[:,None]; sub0=np.degrees(np.arccos(np.clip((sm[:,0]*toJ).sum(1),-1,1)))
    orb=np.cross(r[0],three[0,3:]); print(f'  matrix error {o:.1e} over {len(A)}; spin {steps.sum():+.5f} deg/day (PCK {PM}); +X to Saturn max {sub0.max():.2f} deg; pole to orbit normal {np.degrees(np.arccos(sm[0,2]@orb/np.linalg.norm(orb))):.3f} deg')
need(json.load(open(root+'/public/satellites-699.json'))['rotation']['sha256']==hashlib.sha256(open(root+'/.sky-tools/spice/kernels/pck00011.tpc','rb').read()).hexdigest(),'kernel hash')
print('\nRESULT','FAIL '+str(fails) if fails else 'PASS')
