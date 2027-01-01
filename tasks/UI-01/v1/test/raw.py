# raw.py <root> <dump>: own parser and numpy checks of every 13-week response, weekly file and production sample.
import sys,json,re,math,hashlib,glob,os,datetime,random
import numpy as np, spiceypy as sp
root,dump=sys.argv[1:3];D=json.load(open(dump));T={k:np.array(v,float) for k,v in D['T'].items()}
JD0=2461403.5;W=604800;DUR=7862400;T0=(JD0-2451545)*86400;fails=[];cases=0
def need(ok,m):
    global cases;cases+=1
    if not ok:fails.append(m);print('FAIL',m)
man=dict(re.match(r'SHA256\((.+)\)= (\w+)',l).groups() for l in open(os.path.join(os.path.dirname(__file__),'../candidate.txt')))
N={199:'Mercury',299:'Venus',399:'Earth',301:'Moon',499:'Mars',401:'Phobos',402:'Deimos',599:'Jupiter',699:'Saturn',799:'Uranus',899:'Neptune',501:'Io',502:'Europa',503:'Ganymede',504:'Callisto',601:'Mimas',602:'Enceladus',603:'Tethys',604:'Dione',605:'Rhea',606:'Titan',608:'Iapetus',701:'Ariel',702:'Umbriel',703:'Titania',704:'Oberon',705:'Miranda',801:'Triton',802:'Nereid'}
C={i:10 if i%100==99 else i//100*100+99 for i in N}
SOL={3:'DE441',1:'DE441',2:'DE441',4:'mar099',5:'jup365_merged',6:'sat441l',7:'ura184_merged',8:'nep098_merged'}
LIM={199:1,299:1,399:1,301:10,499:1,401:20000,402:200,599:3,699:5,799:8,899:10,501:837,502:85.1,503:10,504:10,601:5100,602:1320,603:439,604:129,605:24.1,606:10,608:10,701:89.7,702:17.5,703:10,704:10,705:620,801:10,802:10}
VL={199:.01,299:.01,399:.01,301:.01,599:.02,699:.03,799:.04,899:.05};HALF={199,299,599,699,799,899}
STEP={i:600 for i in N};STEP.update({299:1800,399:1800,301:1800,499:1800,699:1800,799:1800,899:1800,608:1800,802:1800,504:1200,606:1200,704:1200})
OST={i:3600 for i in N if i not in(401,402,802)};OST.update({601:600,603:1800,705:1800})
M=json.load(open(root+'/public/ephemeris/manifest.json'));B={b['id']:b for b in M['bodies']}
need(set(B)==set(N),'bodies');suns=set();seen={};eop=set();eopfiles=set()
for i,b in B.items():
    need(b['center']==C[i] and b['name']==N[i] and b['step']==STEP[i] and b['limit_mm']==LIM[i] and b.get('limit_mm_s')==VL.get(i),f'manifest {i} {b["step"]} {b["limit_mm"]} {b.get("limit_mm_s")}')
    need((b.get('orientation')or{}).get('step')==OST.get(i),f'orientation step {i}')
def parse(name,first,mins,n,ncol,target,center,earthy):
    f='cache/jpl/'+name+'.json';data=open(root+'/'+f,'rb').read();h=hashlib.sha256(data).hexdigest();need(man.get(f)==h,f+' not in manifest');need(h not in seen,f+' repeats '+str(seen.get(h)));seen[h]=f
    d=json.loads(data);need(set(d)=={'signature','result'} and d['signature']=={'source':'NASA/JPL Horizons API','version':'1.2'},f+' keys')
    r=d['result'];need(r.count('$$SOE')==1==r.count('$$EOE'),f+' markers');head,rest=r.split('$$SOE');tab,_=rest.split('$$EOE')
    H={m[0].strip():re.sub(r'\s+',' ',m[1].strip()) for m in re.findall(r'^([A-Z][\w /-]*?)\s*:\s(.*)$',head,re.M)}
    st=datetime.datetime(2026,12,29)+datetime.timedelta(minutes=first)
    want={'Center-site name':'BODY CENTER','Reference frame':'ICRF','Output units':'KM-S','Output type':'GEOMETRIC cartesian states','Step-size':f'{mins} minutes','Start time':st.strftime('A.D. %Y-%b-%d %H:%M:00.0000 TDB'),'Stop  time':'A.D. 2027-Mar-30 00:01:00.0000 TDB','Output format':'2 (position and velocity)' if ncol==6 else '1 (position only)'}
    for k,v in want.items():need(H.get(k)==v,f'{name} {k}: {H.get(k)} != {v}')
    for k,x in(('Target body name',target),('Center body name',center)):
        g=re.match(r'(.+?) \((\d+)\) \{source: (.+)\}',H[k]);need(g and int(g[2])==x and g[1]==N.get(x,'Sun'),f'{name} {k} {H[k]}')
        if x==10:suns.add((target,g[3]));need(g[3]==(SOL[target//100] if target//100!=6 and target//100 in(5,7,8) else 'DE441'),f'{name} Sun source {g[3]}')
        else:need(g[3]==SOL[x//100] ,f'{name} {k} source {g[3]}')
    need(('EOP file' in H)==earthy,name+' EOP presence')
    if earthy:eop.add((H['EOP file'],H['EOP coverage']))
    need('JDTDB' in head and 'Calendar Date (TDB)' in head and not re.search('light-time|LT\\+S|astrometric',head,re.I),name+' scale')
    rows=[x.rstrip(',').split(',') for x in tab.strip().splitlines()];need(len(rows)==n,f'{name} rows {len(rows)} != {n}');out=[]
    for k,c in enumerate(rows):
        m=first+k*mins;need(len(c)==2+ncol and abs(float(c[0])-JD0-m/1440)<1.1e-9 and c[1].strip()==(datetime.datetime(2026,12,29)+datetime.timedelta(minutes=m)).strftime('A.D. %Y-%b-%d %H:%M:00.0000'),f'{name} row {k}');out.append([float(x) for x in c[2:]])
    v=np.array(out);need(np.isfinite(v).all(),name+' finite');return v
raw,rel,sun,ax={},{},{},{};used=set()
def P(name,*a):used.add(name+'.json');return parse(name,*a)
for i in N:
    s=STEP[i]//60;raw[i]=P(f'13w-{i}-{C[i]}-{s}m',0,s,DUR//60//s+1,6,i,C[i],i==301)
    rel[i]=P(f'13w-{i}-{C[i]}-439m',218,439,299,6,i,C[i],i==301)
    if C[i]!=10:sun[i]=P(f'13w-{i}-10-439m',0,439,299,6,i,10,False)
    if i in OST:
        for mins,n in((60,2185),(439,299)) if i==399 else((911,144),):
            a={x:P(f'13w-axis-{i}-{x}-{mins}m',0,mins,n,3,i,i,i==399) for x in('xyz' if os.path.exists(f'{root}/cache/jpl/13w-axis-{i}-y-{mins}m.json') else 'xz')}
            u={x:v/np.linalg.norm(v,axis=1)[:,None] for x,v in a.items()}
            y=np.cross(u['z'],u['x']);dot=np.abs((u['x']*u['z']).sum(1)).max();need(dot<2e-14,f'{i} x.z {dot}')
            if 'y' in u:need(np.abs(u['y']-y).max()<1e-14*20,f'{i} y')
            for x in a:need(np.ptp(np.linalg.norm(a[x],axis=1))<1e-9*np.linalg.norm(a[x][0]),f'{i} {x} radius')
            ax[i,mins]=np.stack([u['x'],y,u['z']],1)
f='13w-tdb-utc.json';used.add(f);r=json.load(open(f'{root}/cache/jpl/{f}'))['result'];need(man['cache/jpl/'+f]==hashlib.sha256(open(f'{root}/cache/jpl/{f}','rb').read()).hexdigest(),f)
rw=[x.split(',') for x in r.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines()];dt=[float(x[3]) for x in rw];need(len(rw)==94 and rw[0][0].strip().startswith('2026-Dec-28') and rw[-1][0].strip().startswith('2027-Mar-31'),'utc rows');need(all(abs(x-69.184)<.002 for x in dt),'TDB-UTC')
e=re.search(r'EOP file\s*:\s*(\S+)',r);need(bool(e) and {x[0] for x in eop}=={e[1]},'one EOP file');need(len(eop)==1,'EOP '+str(eop))
S={x[0].strip():float(x[3]) for x in rw};need(all(S[k]==v for k,v in M['utc']['samples']),'UTC samples in manifest')
allnew={os.path.basename(x) for x in glob.glob(root+'/cache/jpl/13w-*')};need(allnew==used and len(allnew)==144,f'{len(allnew)} responses, unread {allnew-used}')
print('responses',len(used),'| EOP',eop,'| Sun solution by target',sorted(suns)[:0] or {s:[t for t,x in sorted(suns) if x==s] for s in {x for _,x in suns}},'| TDB-UTC',min(dt),max(dt))
# weekly files, own decoding
order=[b['id'] for b in M['bodies']];q={i:[] for i in OST};need(len(M['weeks'])==13,'weeks')
for w,e in enumerate(M['weeks']):
    d=open(f'{root}/public/ephemeris/{e["file"]}','rb').read();need(len(d)==e['bytes'] and hashlib.sha256(d).hexdigest()==e['sha256']==man['public/ephemeris/'+e['file']],e['file']);v=np.frombuffer(d,'<f8');p=0
    for i in order:
        n=W//STEP[i]+1;s=v[p:p+6*n].reshape(-1,6);p+=6*n;k=w*(n-1);need((s==raw[i][k:k+n]).all() and s.tobytes()==raw[i][k:k+n].tobytes(),f'week {w} {N[i]} knots')
        if i in OST:n=W//OST[i]+1;q[i].append(v[p:p+4*n].reshape(-1,4));p+=4*n
    need(p==len(v),f'week {w} length')
for i,l in q.items():
    for w in range(12):need(l[w][-1].tobytes()==l[w+1][0].tobytes(),f'quaternion seam {i} {w}')
    q[i]=np.concatenate([l[0]]+[x[1:] for x in l[1:]]);need((np.sum(q[i][1:]*q[i][:-1],1)>0).all() and np.abs(np.linalg.norm(q[i],axis=1)-1).max()<1e-14,f'quaternion {i}')
print('weekly files: every position row equals its raw row, bit for bit; seams share the quaternion and its sign')
st=lambda e:f'{e.max():.4g} / {math.sqrt(np.mean(e*e)):.4g}';ln=lambda a:np.linalg.norm(a,axis=1)
def herm(i,t):
    R,s=raw[i],STEP[i];k=np.minimum(len(R)-2,(t//s).astype(int));u=((t-k*s)/s)[:,None];a,b=R[k],R[k+1]
    return (1+2*u)*(1-u)**2*a[:,:3]+u*(1-u)**2*s*a[:,3:]+u*u*(3-2*u)*b[:,:3]+u*u*(u-1)*s*b[:,3:],6*u*(1-u)*(b[:,:3]-a[:,:3])/s+(1-4*u+3*u*u)*a[:,3:]+(3*u*u-2*u)*b[:,3:]
t=T['rel'];random.seed(6113);print('\nposition mm max / RMS (299 withheld, of them off a knot), velocity mm/s, seeded 48 off knot, end | from Sun')
tight=[]
for i in N:
    PR=np.array(D['rel'][str(i)]);h,hv=herm(i,t);e=ln(PR-rel[i][:,:3])*1e6;v=ln(hv-rel[i][:,3:])*1e6;off=t%STEP[i]!=0;sub=np.array(random.sample(list(np.where(off)[0]),48))
    need(ln(PR-h).max()*1e6<max(.02,ln(h).max()*1e6*3*2.3e-16),N[i]+' own Hermite differs '+str(ln(PR-h).max()*1e6));need(e.max()<=LIM[i],N[i]+' LIMIT');need(i not in VL or v.max()<=VL[i],N[i]+' V LIMIT');need(off.sum()>=199,'off')
    if i in HALF:need(math.sqrt(np.mean(e*e))<=LIM[i]/2 and math.sqrt(np.mean(v*v))<=VL[i]/2,N[i]+' RMS')
    need((PR[-1]==rel[i][-1,:3]).all() and (raw[i][-1]==rel[i][-1]).all(),N[i]+' end exact')
    late=np.abs(ln(herm(i,np.minimum(t+1,DUR))[0]-rel[i][:,:3])[:-1]*1e6).min();need(late>LIM[i],N[i]+' blind')
    line=f'{N[i]:9} {st(e)} limit {LIM[i]} ({e.max()/LIM[i]*100:.0f}%), off {off.sum()}; v {st(v)}{" limit "+str(VL[i]) if i in VL else " reported"}; seeded {st(e[sub])}; end {e[-1]:.2g}'
    PS=np.array(D['sunp']['sun'][str(i)]);
    if i in sun:
        ex=LIM[C[i]];es=ln(PS-sun[i][:,:3])*1e6;need(es.max()<=LIM[i]+ex,N[i]+' SUN LIMIT');line+=f' | Sun {st(es)} limit {LIM[i]+ex}, start {es[0]:.2g}'
    print(line);tight.append((e.max()/LIM[i],N[i]))
    # both ends and seeded times of the whole engine against own sums
    s=T['seed'];own=herm(i,s)[0]+(herm(C[i],s)[0] if C[i]!=10 else 0);dd=ln(np.array(D['sunp']['seed'][str(i)])-own)*1e6;need(dd.max()<10,f'{N[i]} engine sum {dd.max()}')
print('nearest to a limit',sorted(tight)[-4:])
# rotation
K=root+'/.sky-tools/spice/kernels/'
for k in('pck00011.tpc','moon_pa_de440_200625.bpc','moon_de440_250416.tf','earth_000101_270327_261229.bpc'):sp.furnsh(K+k)
arc=lambda a,b:np.degrees(2*np.arcsin(np.minimum(1,np.linalg.norm(a-b,axis=(1,2))/math.sqrt(8))))*3600
fr=lambda i:{399:'ITRF93',301:'MOON_ME'}.get(i,'IAU_'+N[i].upper());px=lambda i,s:np.array([sp.pxform('J2000',fr(i),T0+x) for x in s])
print('\nrotation arcsec max / RMS: Horizons withheld; SPICE at 402 seeded times')
for i in OST:
    O={k:np.array(D['ori'][k][str(i)]).reshape(-1,3,3) for k in('sun','axes','seed')}
    if i==399:
        a=arc(O['sun'],ax[i,439]);tt=T['sun'];key=tt<88*86400;ks=arc(O['sun'][key],px(i,tt[key]));g=T['seed']<88*86400;s=T['seed'][g];k2=arc(O['seed'][g],px(i,s));need(ks.max()<.1 and k2.max()<.1,'ITRF93 LIMIT');extra=f'; ITRF93 kernel {st(ks)} ({key.sum()}), seeded {st(k2)} ({len(s)}), limit 0.1'
        near=np.argmin(np.abs(O['seed'][:0])) if 0 else 0
    else:a=arc(O['axes'],ax[i,911]);tt=T['axes'];k2=arc(O['seed'],px(i,T['seed']));need(k2.max()<.01,N[i]+' SPICE LIMIT');extra=f'; SPICE {st(k2)}'
    off=tt%OST[i]!=0;need(a.max()<=.01 and off.sum()>=24 and len(set(tt[off]//W))==13,N[i]+f' axes LIMIT {a.max()}')
    I=np.abs(np.einsum('nij,nkj->nik',O['seed'],O['seed'])-np.eye(3)).max();de=np.abs(np.linalg.det(O['seed'])-1).max();need(max(I,de)<=1e-12,N[i]+' matrix')
    print(f'{N[i]:9} {st(a)} ({len(a)}, off knot {off.sum()}: {st(a[off])}){extra}; matrix {max(I,de):.1e}')
CK=json.load(open(root+'/public/check-ephemeris.json'));need([r['id'] for r in CK['references']]==order,'check bodies')
for r in CK['references']:
    i=r['id'];need((np.array(r['relative']['states'])==rel[i]).all() and r['relative']['first']==13080 and r['relative']['step']==26340,f'check rel {i}')
    if i in sun:need((np.array(r['direct']['states'])==sun[i]).all() and r['direct']['first']==0,f'check sun {i}')
    if i in OST:
        a=np.array(r['axes']['states']);need(np.abs(a-ax[i,439 if i==399 else 911][:,[0,2]].reshape(len(a),6)).max()<1e-14 and r['axes']['step']==(26340 if i==399 else 54660),f'check axes {i}')
print('check-ephemeris.json: every reference row is a withheld raw row')
print('\nchecks',cases,'FAILED '+str(len(fails)) if fails else 'all PASS');sys.exit(bool(fails))
