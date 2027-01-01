"""gaia.py PROJECT PLAN.json [OUT.json]: without OUT adds 500 seeded rows to the plan; with it compares."""
import sys,json,random,math,struct,glob,duckdb
R,plan=sys.argv[1:3];P=json.load(open(plan))
if len(sys.argv)==3:
    rng=random.Random(P['seed']+1);pick=[]
    for n in sorted(rng.sample(range(100000),500)):
        part,k=divmod(n,5000);line=open(f'{R}/public/dr4/points{part}.txt').read().splitlines()[k].split()
        info=open(f'{R}/public/dr4/info{n//500}.txt').read().splitlines()[n%500].split('\t');pick.append([n,line,info])
    P['gaiaRows']=pick;P['gaia']=[[float(x) for x in l[1:4]] for _,l,_ in pick];json.dump(P,open(plan,'w'));print('added',len(pick));sys.exit()
O=json.load(open(sys.argv[3]));db=duckdb.connect();bad=0;worst=0;parts=set()
f32=lambda x:struct.unpack('f',struct.pack('f',x))[0]
for (n,l,info),xyz in zip(P['gaiaRows'],O['gaia']):
    got=db.execute(f"select ra,dec,parallax,phot_g_mean_mag,bp_rp,ruwe,pmra,pmdec,radial_velocity,ref_epoch,designation,ra_error,parallax_over_error,visibility_periods_used,filename from read_parquet('{R}/cache/allsky/*.parquet',filename=true) where source_id={int(l[0])}").fetchall()
    ok=len(got)==1
    if ok:
        g=got[0];parts.add(g[14].split('/')[-1]);v=[float(x) for x in l[1:]]
        ok=v[:3]==list(g[:3]) and [f32(x) for x in v[3:]]==[f32(x) for x in g[3:5]] and info[0]==l[0] and str(g[9])[:6]=='2017.5' and 'J2017.5' in info[1] and g[10]=='Gaia DR4 '+l[0]
        ok=ok and f'{v[0]!r}°' in info[2] and ('not reported' in info[-1].lower() or 'unavailable' in info[-1].lower() or 'missing' in info[-1].lower() or 'none' in info[-1].lower() if g[8] is None else str(f32(g[8]))[:5] in info[-1])
        ok=ok and g[2]>=12 and g[12]>=20 and g[5]<1.4 and g[13]>=12
        ra,de,r=math.radians(g[0]),math.radians(g[1]),1000/g[2];e=max(abs(a-b) for a,b in zip(xyz,[r*math.cos(de)*math.cos(ra),r*math.cos(de)*math.sin(ra),r*math.sin(de)]));worst=max(worst,e);ok=ok and e<=1e-12
    if not ok:bad+=1;print('BAD',n,l,info,got[:1])
print('gaia seed',P['seed']+1,'sources',len(O['gaia']),'bad',bad,'archive files used',len(parts),'worst XYZ difference',worst,'pc')
