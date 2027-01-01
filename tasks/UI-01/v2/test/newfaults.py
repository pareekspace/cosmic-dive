# Fail only in the specified outer system and specified week. Mutation site must be unique.
import sys,pathlib,re
P=pathlib.Path
root,out=map(P,sys.argv[1:3])
pub=root/'public'
src=(pub/'explorer.js').read_text()
def fault(name,a,b):
 assert src.count(a)==1,(name,src.count(a),a)
 d=out/('new-'+name)
 d.mkdir()
 for f in pub.iterdir():
  if f.name!='explorer.js':(d/f.name).symlink_to(f)
 (d/'explorer.js').write_text(src.replace(a,b))
 print(d.name+':weeks')
live="$('facts').lastElementChild.lastElementChild.textContent=distanceFact(target);"
fault('stale-live',live,'void 0;')
for w in [6,12]:
 for p in [599,699,799,899]:
  q=f'Math.floor(seconds/604800)==={w}'
  k=f'{p}-w{w}'
  label="o.label.style.left=x+'px'"
  fault('label-'+k,label,f"o.label.style.left=(x+({q}&&systemOf.get(o.body)?.parent?.id==={p}&&o.body.id!=={p}?4:0))+'px'")
  hit='const hit=[...frame.objects].reverse().find(o=>'
  fault('pick-'+k,hit,hit+f'!({q}&&clock.playing&&systemOf.get(o.body)?.parent?.id==={p}&&o.body.id!=={p})&&')
  hidden='!objects.some(p=>p.depth<o.depth&&Math.hypot(p.x-o.x,p.y-o.y)<p.radius)'
  fault('behind-'+k,hidden,f'({q}&&system?.parent.id==={p}||{hidden})')
