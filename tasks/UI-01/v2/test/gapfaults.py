# gapfaults.py <root> <out>: faults for the checks added in SS-08. Prints the runs, name:page.
import sys,pathlib
root,out=map(pathlib.Path,sys.argv[1:3]);pub=root/'public'
def fault(name,file,a,b,*pages):
    s=(pub/file).read_text();assert s.count(a)==1,(name,s.count(a))
    d=out/('gap-'+name);d.mkdir()
    for f in pub.iterdir():
        if f.name!=file:(d/f.name).symlink_to(f)
    (d/file).write_text(s.replace(a,b))
    for p in pages:print(f'gap-{name}:{p}')
fault('arrival-late','ephemeris.js','  if(playing&&waiting===null)reach(','  if(playing)reach(','clock','ephemeris')
fault('trail-next','mars.js','day*86400+i*600-start','Math.max(0,day*86400-start-600)+i*600','playback')
# The uniforms stay right, so only the pixels can show these.
fault('dark-side','renderer.js','float cosine=dot(n,light);','float cosine=-dot(n,light);','weeks')
fault('mirrored','renderer.js','float cosine=dot(n,light);','float cosine=dot(n-2.*dot(n,basis[1])*basis[1],light);','weeks')
fault('unlit','renderer.js','float cosine=dot(n,light);','float cosine=.5;','weeks')
fault('one-pixel','renderer.js','gl.scissor(left,bottom,right-left,top-bottom);','gl.scissor(left,bottom,1,1);','weeks')
# FIX-01
fault('speed-fixed','explorer.js',"let speed=+$('speed').value;","let speed=600;",'clock')
fault('note-start','explorer.js'," noteScale();\n","\n",'clock')
fault('digits-at-once','explorer.js',"if(typing)pending=true;else chooseDate()","chooseDate()",'clock')
fault('field-overwritten','explorer.js',"if(!held&&!typing&&!pending)$('date')","if(!held)$('date')",'clock')
fault('leaving-ignored','explorer.js',"if(pending)chooseDate(true);\n  else if(typing||held)","if(typing||held)",'clock')
fault('never-at-once','explorer.js',"$('date').onpointerdown=()=>{typing=false};","",'clock')
# FIX-01 v2
fault('pause-toggles','explorer.js',"e.detail&&wanted!==null?wanted:!clock.playing","!clock.playing",'clock')
