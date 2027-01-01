"""Science check, step 1. My own parser of the raw Horizons text. Usage: plan.py PROJECT PLAN.json
Chooses rows with a recorded seed, writes the epochs for sample.mjs and keeps the reference vectors beside them."""
import json,re,sys,random,datetime,os
R,out=sys.argv[1:3];SEED=20261231;rng=random.Random(SEED)
EPOCH=datetime.datetime(2026,12,29);SPAN=13*7*86400
man=json.load(open(R+'/public/ephemeris/manifest.json'));B={b['id']:b for b in man['bodies']}
def read(name):
    text=json.load(open(f'{R}/cache/jpl/{name}.json'))['result'];head,rest=text.split('$$SOE');rows=[]
    h=lambda k:(re.search(r'^'+re.escape(k)+r'\s*:\s*(.*?)\s*$',head,re.M) or [None,''])[1]
    H={k:re.sub(r'\s+',' ',h(k)) for k in ['Target body name','Center body name','Center-site name','Start time','Output units','Output type','Reference frame','Step-size','EOP file']}
    for line in rest.split('$$EOE')[0].strip().splitlines():
        c=[x.strip() for x in line.split(',')]
        t=(datetime.datetime.strptime(c[1],'A.D. %Y-%b-%d %H:%M:%S.0000')-EPOCH).total_seconds()  # calendar text, not the rounded Julian date
        assert abs(float(c[0])-2461403.5-t/86400)<1e-8,(name,c)
        rows.append([t]+[float(x) for x in c[2:] if x])
    return H,rows
cases=[];headers=[];pool={}
for i,b in B.items():
    knot=lambda t:t%b['step']==0
    pairs=[(b['center'],'parent')]+([(10,'sun')] if b['center']!=10 else [])
    for c,kind in pairs:
        names=[n for n in (f'13w-{i}-{c}-439m',f'{i}-{c}-3m',f'{i}-{c}-5m',f'{i}-sun-check' if c==10 else '-') if os.path.exists(f'{R}/cache/jpl/{n}.json')]
        for n in names:
            H,rows=read(n);headers.append([n,i,c,H])
            rows=[r for r in rows if 0<=r[0]<=SPAN]
            for r in rows:
                cases.append({'id':i,'kind':kind,'file':n,'t':r[0],'ref':r[1:],'knot':knot(r[0])})
                if not knot(r[0]):pool.setdefault((i,kind,n.startswith('13w')),[]).append(len(cases)-1)
    H,rows=read(f"13w-{i}-{b['center']}-{b['step']//60}m");headers.append([f"13w-{i}-{b['center']}-{b['step']//60}m",i,b['center'],H])
    for r in rows:   # rows that built the files: only the 12 seams and both ends
        if r[0]%604800==0:cases.append({'id':i,'kind':'seam','file':'knots','t':r[0],'ref':r[1:],'knot':True})
for (i,kind,wide),p in pool.items():
    for k in rng.sample(p,min(60,len(p)) if wide else min(15,len(p))):cases[k]['drawn']=True
axes=[]
for i,b in B.items():
    if 'orientation' not in b:continue
    m='439m' if i==399 else '911m'
    X,Z=read(f'13w-axis-{i}-x-{m}')[1],read(f'13w-axis-{i}-z-{m}')[1]
    for x,z in zip(X,Z):
        if x[0]<=SPAN:axes.append({'id':i,'t':x[0],'x':x[1:4],'z':z[1:4],'knot':x[0]%b['orientation']['step']==0})
spice=[{'id':i,'t':rng.uniform(0,(88*86400 if i==399 else SPAN)),'spice':True} for i,b in B.items() if 'orientation' in b for _ in range(200)]
json.dump({'seed':SEED,'cases':cases,'headers':headers,'axes':axes,'spice':spice},open(out,'w'))
print('seed',SEED,'rows',len(cases),'withheld off-knot',sum(not c['knot'] for c in cases),'drawn',sum('drawn' in c for c in cases),'axes',len(axes),'spice',len(spice))
