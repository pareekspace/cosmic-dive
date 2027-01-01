# mutants2.py <root> <out>: my own faults for verify-weeks, planted in links to public/. s0/s6: unchanged through that week, then stale. bad: a small wrong value from week 1 on.
import os,sys,shutil
root,out=sys.argv[1:3];pub=root+'/public';src=open(pub+'/explorer.js').read();W=604800
POS="positions.get(b.id).forEach((v,i)=>b.km[i]=v);\n   b.light=unit(b.km).map(x=>-x);\n"
ROT="for(const [id,matrix] of orientations)byId.get(id).orientation=matrix;\n"
PATH="system.arc=paths.get(system.planet.id);system.trails=system.tracks.map(b=>paths.get(b.id))"
RING="ring.setAttribute('cx',o.x/ratio);ring.setAttribute('cy',(height-o.y)/ratio)"
def lim(k):return f"t>={W*(k+1)}"
def one(*r):
    s=src
    for a,b in r:assert s.count(a)==1,(a[:60],s.count(a));s=s.replace(a,b)
    return s
M={}
SYS={'earth':[399,301],'mars':[499,401,402],'jupiter':[599,501,502,503,504],'saturn':[699,601,602,603,604,605,606,608],'uranus':[799,701,702,703,704,705],'neptune':[899,801,802],'mercury':[199],'venus':[299]}
for i,(n,ids) in enumerate(SYS.items()):
    k=0 if i%2 else 6
    for k in(0,6):M[f'pos-{n}-s{k}']=one((POS,f"if(!({ids}.includes(b.id)&&{lim(k)}))positions.get(b.id).forEach((v,i)=>b.km[i]=v);\n   b.light=unit(b.km).map(x=>-x);\n"))
    m=ids[-1];d=1e-4 if m in ids[1:] else 1e-6
    off={301:.5,402:.5,504:.6,608:.6,705:.5,802:.6}.get(m,60)
    M[f'pos-{n}-bad']=one((POS,f"positions.get(b.id).forEach((v,i)=>b.km[i]=v+(b.id==={m}&&i===1&&{lim(0)}?{off}:0));\n   b.light=unit(b.km).map(x=>-x);\n"))
# a moon that keeps its place about a planet that moves on, and the reverse
for m,p in((701,799),(603,699),(301,399)):M[f'pos-hung-{m}-s6']=one((POS,f"if(b.id==={m}&&{lim(6)}){{const q=positions.get({p}),r=window.kept{m};r.forEach((v,i)=>b.km[i]=q[i]+v)}}else positions.get(b.id).forEach((v,i)=>b.km[i]=v);if(b.id==={m}&&!({lim(6)}))window.kept{m}=positions.get({m}).map((v,i)=>v-positions.get({p})[i]);\n   b.light=unit(b.km).map(x=>-x);\n"))
for n,ids in(('earth',[399]),('moon',[301]),('miranda',[705]),('venus',[299]),('iapetus',[608]),('all',None)):
    for k in(0,6):M[f'rot-{n}-s{k}']=one((ROT,f"for(const [id,matrix] of orientations)if(!({('true' if ids is None else str(ids)+'.includes(id)')}&&{lim(k)}))byId.get(id).orientation=matrix;\n"))
M['rot-titan-bad']=one((ROT,f"for(const [id,m] of orientations)byId.get(id).orientation=id===606&&{lim(0)}?m.map((v,i)=>i<3?v+5e-6*m[i+3]:i<6?v-5e-6*m[i-3]:v):m;\n"))
M['rot-swap-bad']=one((ROT,f"for(const [id,m] of orientations)byId.get({lim(6)}&&(id===703||id===704)?1407-id:id).orientation=m;\n"))
for n,ids in(('mars',[499]),('jupitermoons',[501,502,503,504]),('uranus',[799]),('neptune',[899,801,802]),('mercury',[199])):
    for k in(0,6):M[f'light-{n}-s{k}']=one((POS,POS.replace("b.light=",f"if(!({ids}.includes(b.id)&&{lim(k)}))b.light=")))
M['light-saturn-bad']=one((POS,POS.replace("b.light=unit(b.km).map(x=>-x);",f"b.light=unit(b.km).map((x,i)=>-x+(system.planet.id===699&&i===2&&{lim(6)}?3e-6:0));")))
M['light-moon-bad']=one((POS,POS.replace("b.light=unit(b.km).map(x=>-x);",f"b.light=unit(b.id===301&&{lim(0)}?system.parent.km:b.km).map(x=>-x);")))
for n,p in(('mars',499),('earth',399),('jupiter',599),('saturn',699),('uranus',799),('neptune',899)):
    for k in(0,6):M[f'trail-{n}-s{k}']=one((PATH,f"system.arc=paths.get(system.planet.id);if(!(system.planet.id==={p}&&{lim(k)}))system.trails=system.tracks.map(b=>paths.get(b.id))"))
M['trail-last-bad']=one((PATH,PATH+f";if({lim(0)}&&system.planet.id===799)system.trails[4]=system.trails[4].map((v,i)=>i===144?system.trails[4][143]:v)"))
M['trail-swap-bad']=one((PATH,PATH+f";if({lim(6)}&&system.planet.id===899)system.trails.reverse()"))
for n,p in(('mercury',199),('mars',499),('jupiter',599),('uranus',799)):
    for k in(0,6):M[f'arc-{n}-s{k}']=one((PATH,f"if(!(system.planet.id==={p}&&{lim(k)}))system.arc=paths.get(system.planet.id);system.trails=system.tracks.map(b=>paths.get(b.id))"))
M['arc-saturn-bad']=one((PATH,PATH+f";if({lim(0)}&&system.planet.id===699)system.arc=system.arc.map(v=>v.map(x=>x*1.00005))"))
for m in(402,504,602,704,801):
    for k in(0,6):M[f'marker-{m}-s{k}']=one((RING,f"const S=window.stuck??={{}},t=seconds;if(moons[i].id!=={m}||!({lim(k)}))S[i]=o.km?[...system.parent.km].map((v,j)=>moons[i].km[j]-v):0;const q=S[i].map((v,j)=>v+system.parent.km[j]),V=[right,up,forward].map(a=>math.sky_relative(...q,...eye,...a));ring.setAttribute('cx',(origin[0]+focal*V[0]/V[2])/ratio);ring.setAttribute('cy',(height-origin[1]-focal*V[1]/V[2])/ratio)"))
M['marker-titan-bad']=one((RING,f"ring.setAttribute('cx',o.x/ratio+(moons[i].id===606&&seconds>={W}?.3:0));ring.setAttribute('cy',(height-o.y)/ratio)"))
TXT="const xyz=km=>km.map(fmt).join(' · ');"
def text(c,v):return one((TXT,f"const K=window.said??={{}},t=seconds;const xyz=(km,_,k=b.id+'/'+km.length+Math.sign(mag(km)-3e7))=>{{const s=km.map(fmt).join(' · ');return {c}?(K[k]??s):(K[k]=s)}};"))
for n,ids in(('phobos',[401]),('rhea',[605]),('jupiter',[599])):
    for k in(0,6):M[f'text-{n}-s{k}']=text(f"{ids}.includes(b.id)&&{lim(k)}",0)
M['text-triton-bad']=one((TXT,f"const xyz=km=>km.map(v=>fmt(b.id===801&&seconds>={W*7}?v+.4:v)).join(' · ');"))
DF="const distanceFact=b=>b===moon?"
for n,c in(('moon','b===moon'),('saturn','b.id===699')):
    for k in(0,6):M[f'fact-{n}-s{k}']=one((DF,f"const distanceFact=b=>{{const K=window.facts1??={{}},t=typeof seconds==='number'?seconds:0,s=distanceFact0(b);return {c}&&{lim(k)}?(K[b.id]??s):(K[b.id]=s)}};const distanceFact0=b=>b===moon?"))
MO="const moment=()=>`"
for k in(0,6):M[f'text-time-s{k}']=one((MO,f"const moment=()=>{{const t=seconds;return {lim(k)}?(window.mo??moment0()):(window.mo=moment0())}};const moment0=()=>`"))
CR="'JPL HORIZONS  /  '+textUTC(seconds)"
M['credit-bad']=one((CR,f"'JPL HORIZONS  /  '+textUTC(seconds-(seconds>={W*7}?1:0))"))
for name,s in M.items():
    d=f'{out}/w-{name}';shutil.rmtree(d,ignore_errors=True);os.makedirs(d)
    for f in os.listdir(pub):
        if f!='explorer.js':os.symlink(f'{pub}/{f}',f'{d}/{f}')
    open(d+'/explorer.js','w').write(s)
print(' '.join('w-'+n+':weeks' for n in M))
