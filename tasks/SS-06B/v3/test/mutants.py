# mutants.py <root> <out dir>: copies of public/ (links) with one planted fault each.
import os,sys,json,hashlib,shutil,struct
import array
root,out=sys.argv[1:3];pub=root+'/public'
M={ # name: (file, old, new)
'f1-radius':('explorer.js',"bodySpecs.push([track.name,Math.cbrt(a*b*c),","bodySpecs.push([track.name,Math.cbrt(a*b*c)*1.01,"),
'f1-radius-drawn':('explorer.js',"center:v.map(d=>d/b.r),body:b}","center:v.map(d=>d/b.r/(b.surface?1.01:1)),body:b}"),
'f2-light-frozen':('explorer.js',"   b.light=unit(b.km).map(x=>-x);\n  }\n  // Turns","   if(!b.host)b.light=unit(b.km).map(x=>-x);\n  }\n  // Turns"),
'f2-light-parent':('explorer.js',"   b.light=unit(b.km).map(x=>-x);\n  }\n  // Turns","   b.light=unit((b.host?system.parent:b).km).map(x=>-x);\n  }\n  // Turns"),
'f2-light-flipped':('explorer.js',"   b.light=unit(b.km).map(x=>-x);\n  }\n  // Turns","   b.light=unit(b.km).map(x=>b.host?x:-x);\n  }\n  // Turns"),
**{f'f3-behind-{p}':('explorer.js',"&&!objects.some(p=>p.depth<o.depth&&Math.hypot(p.x-o.x,p.y-o.y)<p.radius);\n   if(o)o.enhanced",f"&&!(system.parent.id!=={p}&&objects.some(p=>p.depth<o.depth&&Math.hypot(p.x-o.x,p.y-o.y)<p.radius));\n   if(o)o.enhanced") for p in (599,699,799,899)},
'f4-pole-fixed':('orientation.js',"!turns(t,start/WEEK)","!turns(t,0)"),
'f4-pole-loose':('orientation.js',"<=within*rad))return false","<=3*rad))return false"),
'f5-trail-day0':('explorer.js',"ephemeris.paths(day)","ephemeris.paths(ephemeris.ready(0)?0:day)"),
'f5-trail-stale':('explorer.js',"if(dayOf(t,duration)!==day){","if(day<0||Math.floor(t/604800)!==Math.floor(day/7)){"),
'f5-trail-next':('mars.js',"day*86400+i*600-start","Math.max(0,day*86400-start-600)+i*600"),
'f5-slider-day':('explorer.js',"clock.seek(day*DAY+ +e.target.value)","clock.seek(+e.target.value)"),
'f5-details-date':('explorer.js',"`${dateOf(day)} ${clockText","`${dateOf(0)} ${clockText"),
'late-label':('explorer.js',"late!==t>=longRangeFrom","late!==t>=longRangeFrom+3600"),
'label-one-way':('explorer.js',"late!==t>=longRangeFrom","!late&&t>=longRangeFrom"),
'hash-week-off':('ephemeris.js',"||await digest(bytes,subtle)!==sha256","||false"),
'hash-manifest-off':('ephemeris.js',"if(await digest(raw,subtle)!==pin)","if(false)"),
'hash-js-skipped':('sha256.js',"export async function digest(bytes,subtle=globalThis.crypto?.subtle){","export async function digest(bytes,subtle=globalThis.crypto?.subtle){\n if(!subtle)return bytes.length>1e6?'cc082d8d149287bbc3099acab7910f3482f9e8a0893db6705b70670259b4571c':'5936577aad213aeee484cd17cdcf67a984fdf8727161c2b05784ec2a2668f566';"),
'never-drops':('ephemeris.js',"if(!wanted.includes(index)){","if(false){"),
'old-seek-wins':('ephemeris.js',"  if(mine!==ticket)return false;\n  move(to);","  move(to);"),
'failure-kept':('ephemeris.js',"if(held.get(index)===entry)held.delete(index);",""),
'failure-hides':('ephemeris.js',"waiting=null;playing=false;\n","waiting=null;playing=false;move(seconds);return false;\n"),
'owner-late':('ephemeris.js',"Math.min(Math.floor(seconds/WEEK),WEEKS-1)","Math.min(Math.max(0,Math.ceil(seconds/WEEK)-1),WEEKS-1)"),
'extrapolates':('ephemeris.js',"seconds>=0&&seconds<=DURATION","seconds>=0&&seconds<=DURATION+600"),
'utc-sign':('time.js',"seconds-TDB_UTC","seconds+TDB_UTC"),
'utc-tt':('time.js',"TDB_UTC=69.184","TDB_UTC=68.184"),
'now-always':('explorer.js',"$('now').disabled=!covered","$('now').disabled=false"),
'now-day':('explorer.js',"clock.seek(Math.min(duration,Math.ceil(now)))","clock.seek(Math.min(duration,Math.ceil(now)+86400))"),
'moon-sum':('mars.js',"parent?parent.map((v,k)=>v+own[k]):own","parent?parent.map((v,k)=>v+own[k]*(1+1e-9)):own"),
'hermite':('mars.js',"step*t*u*u,-step*t*t*u","step*t*u*u,-step*t*t*u*1.001"),
'marker-13.8':('explorer.js',"ring.setAttribute('r',7)","ring.setAttribute('r',6.95)"),
'arrival-late':('ephemeris.js',"  if(playing&&waiting===null)reach(","  if(playing)reach("),
}
def link(name):
    d=f'{out}/{name}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    for f in os.listdir(pub):os.symlink(f'{pub}/{f}',f'{d}/{f}')
    return d
for name,(f,a,b) in M.items():
    s=open(f'{pub}/{f}').read();assert s.count(a)==1,(name,s.count(a));d=link(name);os.remove(f'{d}/{f}');open(f'{d}/{f}','w').write(s.replace(a,b))
# wrong data behind recomputed hashes and pin
man=open(pub+'/ephemeris/manifest.json').read();J=json.loads(man);at={};p=0
for b in J['bodies']:
    n=(604800//b['step']+1)*6;at[b['id'],'s']=(p,n);p+=n
    if 'orientation' in b:n=(604800//b['orientation']['step']+1)*4;at[b['id'],'q']=(p,n);p+=n
import math
def data(name,fn):
    d=link(name);os.remove(d+'/ephemeris');os.makedirs(d+'/ephemeris');m=man
    for w in J['weeks']:
        a=array.array('d',open(f"{pub}/ephemeris/{w['file']}",'rb').read());fn(a);t=a.tobytes();open(f"{d}/ephemeris/{w['file']}",'wb').write(t);m=m.replace(w['sha256'],hashlib.sha256(t).hexdigest())
    open(d+'/ephemeris/manifest.json','w').write(m);s=open(pub+'/ephemeris.js').read();o=hashlib.sha256(man.encode()).hexdigest();assert s.count(o)==1;os.remove(d+'/ephemeris.js');open(d+'/ephemeris.js','w').write(s.replace(o,hashlib.sha256(m.encode()).hexdigest()))
def rev(i):
    def f(a):
        p,n=at[i,'s'];r=[a[p+k:p+k+6] for k in range(0,n,6)][::-1]
        for k,x in enumerate(r):a[p+6*k:p+6*k+6]=array.array('d',[x[0],x[1],x[2],-x[3],-x[4],-x[5]])
    return f
def spin(a):
    p,n=at[301,'q']
    for i in range(0,n,4):
        h=.0095*13.17636*math.pi/180*i/4*3600/86400/2;x,y,z,w=a[p+i:p+i+4];s,c=math.sin(h),math.cos(h);a[p+i:p+i+4]=array.array('d',[c*x+s*y,c*y-s*x,c*z-s*w,c*w+s*z])
data('data-reversed-io',rev(501));data('data-reversed-moon',rev(301));data('data-reversed-triton',rev(801));data('data-moon-rate',spin)
print(len(M)+4,'mutants')
