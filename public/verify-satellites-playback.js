// The real explorer on a controlled clock: every satellite of the outer planets.
// The one-day files of SS-05 are the reference: the viewer reads weekly files.
import {clockIn,check} from './verify-tools.js?v=week1';

const satelliteFiles=[599,699,799,899].map(id=>`satellites-${id}.json`);

const report=document.querySelector('pre');
const json=async url=>(await fetch(url,{cache:'no-store'})).json();
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
const norm=v=>Math.hypot(...v);
// The only satellite without an IAU rotation model.
const unturned=new Set([802]);

// broken: a function body that changes the parsed manifest m or the first week's numbers v before
// the viewer reads them. part(id) gives a body's position rows, turn(id) its quaternions.
// trusted: the digest is taken from the undamaged file, so only the viewer's other checks remain.
async function open(frame,broken,trusted){
 const html=await (await fetch('index.html',{cache:'no-store'})).text();
 frame.srcdoc=html.replace('<head>',`<head><script>
  window.now=0;
  performance.now=()=>now;
  window.requestAnimationFrame=callback=>{window.nextFrame=callback};
  ${broken?`const load=window.fetch.bind(window),hash=crypto.subtle.digest.bind(crypto.subtle),pairs=[];
  let real;
  window.fetch=async(url,options)=>{
   if(!url.startsWith('ephemeris/'))return load(url,options);
   const bytes=new Uint8Array(await (await load(url,options)).arrayBuffer());
   let out=bytes.slice();
   const edit=(m,v)=>{
    const at=(id,turned)=>{
     let n=0;
     for(const b of real.bodies)for(const [k,size] of [[false,(604800/b.step+1)*6],...b.orientation?[[true,(604800/b.orientation.step+1)*4]]:[]]){
      if(b.id===id&&k===turned)return v.subarray(n,n+size);
      n+=size;
     }
    },part=id=>at(id,false),turn=id=>at(id,true);
    ${broken}
   };
   if(url.endsWith('manifest.json')){
    real=JSON.parse(new TextDecoder().decode(bytes));
    const m=structuredClone(real);
    if(edit(m,null)===null)return new Response('',{status:404});
    if(JSON.stringify(m)!==JSON.stringify(real))out=new TextEncoder().encode(JSON.stringify(m));
   }else if(url.endsWith('week-00.bin')){
    if(edit(null,new Float64Array(out.buffer))===null)return new Response('',{status:404});
   }
   pairs.push([out,bytes]);
   return new Response(out);
  };
  ${trusted?`crypto.subtle.digest=(name,b)=>hash(name,pairs.find(([o])=>o.length===b.length&&o.every((x,i)=>x===b[i]))?.[1]??b);`:''}`:''}
 </script>`);
 await new Promise(resolve=>frame.onload=resolve);
 return frame.contentWindow;
}

async function run(){
 const w=await open(document.querySelector('iframe')),d=w.document,$=id=>d.getElementById(id);
 for(let i=0;!w.nextFrame&&i<300;i++)await new Promise(r=>setTimeout(r,50));
 check(w.nextFrame,'Startup: '+$('status').textContent);
 const gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);
 let spheres=[],forward; // Viewing direction in ICRF, from the GPU.
 gl.drawArrays=(...a)=>{
  const p=gl.getParameter(gl.CURRENT_PROGRAM),get=n=>gl.getUniform(p,gl.getUniformLocation(p,n));
  if(gl.getUniformLocation(p,'center')){
   gl.activeTexture(gl.TEXTURE0);
   const m=get('orientation');
   forward=[...get('basis')].slice(6);
   spheres.push({center:[...get('center')],light:[...get('light')],oriented:get('oriented'),x:[m[0],m[3],m[6]],texture:gl.getParameter(gl.TEXTURE_BINDING_2D)});
  }
  draw(...a);
 };
 function tick(ms=100,n=1){
  while(n--){spheres=[];w.now+=ms;w.nextFrame(w.now)}
  check(!gl.isContextLost()&&gl.getError()===0,'WebGL error');
 }
 // The sphere in focus, which need not be the nearest.
 const focused=()=>spheres.find(s=>Math.hypot(s.center[0],s.center[1])<1e-4*s.center[2]);
 function redraw(){w.dispatchEvent(new w.Event('resize'));tick(0);return focused()}
 const clock=clockIn(w,()=>tick()),scrub=clock.scrub;
 function search(query,name){
  $('search').value=query;$('search').dispatchEvent(new w.Event('input'));
  const result=$('results').firstElementChild;
  check(result?.textContent===name,'Search '+query+': '+result?.textContent);
  result.click();tick(5000);
  check($('title').textContent===name,'Destination '+name);
 }
 const pick=(x,y)=>$('space').dispatchEvent(new w.PointerEvent('pointerup',{clientX:x,clientY:y}));
 const cx=w.innerWidth*.604,cy=w.innerHeight*.457;
 const nav=name=>[...d.querySelectorAll('nav button')].find(b=>b.textContent===name);
 const path=()=>d.querySelector('#paths path').getAttribute('d'),numbers=()=>path().match(/-?[0-9.]+/g)?.map(Number)??[];
 const ringOf=id=>d.querySelector(`#paths circle[data-id="${id}"]`),shown=ring=>Math.abs(ring.getBoundingClientRect().width-14)<.01; // 0 when hidden.
 const xy=ring=>['cx','cy'].map(k=>+ring.getAttribute(k));
 const out=()=>{d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'-'}));tick(100,25)}; // One step of 1.25.
 // Markers that the viewer must label: on screen, between its own vertical limits for labels.
 const labeled=([x,y])=>x>=0&&x<=w.innerWidth&&y>=88&&y<=w.innerHeight-142;
 // For picking only: also clear of the left and right edges.
 const clear=([x,y])=>x>20&&x<w.innerWidth-120&&y>=88&&y<=w.innerHeight-142;
 const labels=()=>[...$('labels').children].filter(b=>!b.hidden);
 const due=tracks=>tracks.filter(t=>shown(ringOf(t.id))&&labeled(xy(ringOf(t.id))));
 // The viewer puts a label 9 px left and 13 px above its marker, then tries these steps in order.
 const steps=[0,26,-26,52,-52,78,-78,104,-104,130,-130,156,-156];
 const place=b=>{const r=b.getBoundingClientRect();return [r.left,r.top]};
 const step=(t,b)=>{const [x,y]=xy(ringOf(t.id)),[u,v]=place(b);return Math.abs(u-x+9)<.1?steps.findIndex(k=>Math.abs(v-y+13-k)<.1):-1};
 const own=t=>labels().find(b=>b.textContent===t.name&&step(t,b)>=0);
 const unlabeled=tracks=>due(tracks).filter(t=>!own(t)).map(t=>t.name).join();
 // A label may skip a step only if that place is off limits or another label takes it.
 const strayed=tracks=>due(tracks).filter(t=>{
  const label=own(t),[x,y]=xy(ringOf(t.id)).map((v,i)=>v-[9,13][i]);
  return label&&steps.slice(0,step(t,label)).some(k=>y+k>70&&y+k<w.innerHeight-135&&
   !labels().some(b=>b!==label&&Math.abs(place(b)[0]-x)<=85.1&&Math.abs(place(b)[1]-y-k)<=23.1));
 }).map(t=>t.name);
 // Satellites whose marker is wrong: off its trail point, hidden without the planet in front of
 // that point, or shown behind the planet, which is in focus. Reads the frame last drawn.
 const misplaced=(tracks,k)=>{
  const now=numbers(),z=focused().center[2],disk=1.13*w.innerHeight/Math.sqrt(z*z-1);
  return tracks.filter((t,i)=>{
   const ring=ringOf(t.id),j=2*(145*i+k),[x,y]=[now[j],now[j+1]],from=Math.hypot(x-cx,y-cy);
   const behind=t.states[k].slice(0,3).reduce((s,v,n)=>s+v*forward[n],0)>0;
   return shown(ring)?Math.hypot(...xy(ring).map((v,n)=>v-[x,y][n]))>=.08||behind&&from<disk-.08:!behind||from>disk+.08;
  }).map(t=>t.name).join();
 };
 tick();
 check($('title').textContent==='Earth','Earth first');

 const planets=(await json('planets.json')).planets,moons=new Set();
 const {bodies:described}=await json('ephemeris/manifest.json');
 // Mean radii of the planets in km, as the viewer states them.
 const planetRadius={599:69911,699:58232,799:25362,899:24622};
 // Drag until the camera looks along v (ICRF), 0.005 radians per pixel.
 $('space').setPointerCapture=()=>{};
 function look(v){
  const [x,y,z]=forward,turn=Math.atan2(v[1],v[0])-Math.atan2(y,x),yaw=Math.atan2(Math.sin(turn),Math.cos(turn)),pitch=Math.asin(v[2])-Math.asin(z);
  const drag=(type,dx,dy)=>$('space').dispatchEvent(new w.PointerEvent(type,{pointerId:7,clientX:480+dx,clientY:300+dy}));
  if(Math.hypot(yaw,pitch)>.015){drag('pointerdown',0,0);drag('pointermove',-yaw/.005,-pitch/.005);drag('pointerup',-yaw/.005,-pitch/.005);
   drag('pointerdown',0,0);drag('pointercancel',0,0);tick(100,60)} // The next lone pointerup is a click again.
  check(norm(forward.map((n,k)=>n-v[k]))<.03,'Camera looks along '+forward+', wanted '+v);
 }
 let covered=0,sized=0,lit=0;
 for(const file of satelliteFiles){
  const grid=await json(file),refs=await json('check-'+file),parent=planets.find(p=>p.id===grid.parent),{tracks}=grid;
  tracks.forEach(t=>moons.add(t.name));
  // The dock lists these moons only with their planet, next to it.
  search('Earth','Earth');
  check(tracks.every(t=>nav(t.name).hidden),'Moons in the dock at Earth');
  search(parent.name,parent.name);
  const order=[...d.querySelectorAll('nav button')].map(b=>b.textContent),at=order.indexOf(parent.name);
  check(tracks.every((t,i)=>!nav(t.name).hidden&&order[at+1+i]===t.name),'Dock order '+order);
  scrub(0);
  // Range from the GPU, in km. Zoom out until the widest orbit fits, still short of the arc.
  const width=Math.max(...tracks.flatMap(t=>t.states.map(s=>norm(s.slice(0,3)))));
  const radius=+$('facts').innerText.match(/[\d,.]+(?= km)/)[0].replace(/,/g,'');
  check(radius===planetRadius[parent.id],parent.name+' radius '+radius);
  const range=()=>redraw().center[2]*radius;
  for(let i=0;i<60&&range()<1.9*width;i++)out();
  check(numbers().length===290*tracks.length,parent.name+' trails '+numbers().length+' at '+range());
  const tested=new Set(),marked=new Set();
  const inspect=()=>{
   const fixed=numbers();
   for(const k of [0,36,72,108,144]){
    scrub(Math.min(86399,k*600)); // The last second: the next day has its own trails.
    const now=numbers();
    check(now.every((v,i)=>Math.abs(v-fixed[i])<.11),parent.name+' trails drift '+k);
    check(!misplaced(tracks,k),misplaced(tracks,k)+' marker/trail '+k);
    // Self-check: a marker taken away or moved by 1 px must be reported, and only that one.
    for(const t of tracks.filter(t=>shown(ringOf(t.id)))){
     const ring=ringOf(t.id),x=ring.getAttribute('cx');
     const missed=[()=>ring.style.display='none',()=>ring.setAttribute('cx',+x+1)].filter(fault=>{
      fault();
      const found=misplaced(tracks,k);
      ring.style.display='';ring.setAttribute('cx',x);
      return found!==t.name;
     });
     check(!missed.length,'Marker test missed a fault of '+t.name+' at '+k);
     marked.add(t.name);
    }
    const seen=labels().map(b=>[b.textContent,b.getBoundingClientRect()]);
    // The text, without the 6 px padding of each button.
    for(let i=0;i<seen.length;i++)for(let j=0;j<i;j++){
     const [a,b]=[seen[i][1],seen[j][1]];
     check(a.left>=b.right-12||b.left>=a.right-12||a.top>=b.bottom-12||b.top>=a.bottom-12,'Labels overlap: '+seen[i][0]+', '+seen[j][0]);
    }
    check(!unlabeled(tracks),unlabeled(tracks)+' has no label beside its marker at '+k);
    check(!strayed(tracks).length,strayed(tracks)+' label is farther from its marker than needed at '+k);
    // Self-check: the test above must report each label that is taken away, and only that one.
    for(const t of due(tracks)){
     const label=labels().find(b=>b.textContent===t.name);
     label.hidden=true;
     const found=unlabeled(tracks);
     label.hidden=false;
     check(found===t.name,'Label test missed the removed label of '+t.name+' at '+k);
     // Nor may a label belong to another place: sideways, between steps, or on a step it had no reason to skip to.
     const [left,top]=[label.style.left,label.style.top],[x,y]=xy(ringOf(t.id));
     label.style.left=x-9+10+'px';const sideways=unlabeled(tracks);label.style.left=left;
     label.style.top=y-13+13+'px';const between=unlabeled(tracks);
     label.style.top=y-13-156+'px';const far=strayed(tracks).includes(t.name);label.style.top=top;
     check(sideways===t.name&&between===t.name&&far,'Label test missed the moved label of '+t.name+' at '+k);
     tested.add(t.name);
    }
   }
  };
  inspect();
  // Uranus's system faces the viewer, so its outer moons start above or below the label area.
  // Check everything again from other sides until every moon has had a label.
  for(let i=0;i<9&&tested.size<tracks.length;i++){
   for(const key of ['ArrowRight','ArrowUp','ArrowUp'])d.dispatchEvent(new w.KeyboardEvent('keydown',{key}));
   tick(100,25);
   inspect();
  }
  check(tested.size===tracks.length,'Labels never tested: '+tracks.filter(t=>!tested.has(t.name)).map(t=>t.name));
  check(marked.size===tracks.length,'Markers never tested: '+tracks.filter(t=>!marked.has(t.name)).map(t=>t.name));
  report.textContent+=`\n${parent.name}: dock, ${tracks.length} trails, markers and separate labels PASS; every removed or moved marker and label noticed`;
  // Behind the planet no marker may show. Look past the planet at the innermost moon, then
  // find every ten-minute step at which a moon is behind the disk.
  const from=tracks[0].states[72].slice(0,3);
  look(from.map(v=>v/norm(from)));
  let hits=0;
  const hid=new Set();
  for(let k=0;k<145;k++){
   scrub(Math.min(86399,k*600));
   const now=numbers(),z=focused().center[2],disk=1.13*w.innerHeight/Math.sqrt(z*z-1);
   check(!misplaced(tracks,k),misplaced(tracks,k)+' marker/planet '+k);
   for(const [i,t] of tracks.entries()){
    const j=2*(145*i+k),ring=ringOf(t.id);
    if(!(t.states[k].slice(0,3).reduce((s,v,n)=>s+v*forward[n],0)>0&&Math.hypot(now[j]-cx,now[j+1]-cy)<disk-.08))continue;
    check(!shown(ring),t.name+' marker shows through '+parent.name+' at '+k);
    // Self-check: the same marker, shown exactly where the moon is, must be reported.
    const kept=[ring.style.display,ring.getAttribute('cx'),ring.getAttribute('cy')];
    ring.style.display='';ring.setAttribute('cx',now[j]);ring.setAttribute('cy',now[j+1]);
    const found=misplaced(tracks,k);
    [ring.style.display]=kept;ring.setAttribute('cx',kept[1]);ring.setAttribute('cy',kept[2]);
    check(found===t.name,'Marker test missed '+t.name+' shown through '+parent.name+' at '+k+': '+found);
    hits++;hid.add(t.name);
   }
  }
  check(hits>0&&hid.has(tracks[0].name),'No moon ever passed behind '+parent.name);
  covered+=hits;
  report.textContent+=`\n${parent.name}: ${hits} markers hidden behind the planet (${[...hid].join(', ')}) PASS; each noticed when shown`;
  scrub(86399);
  // Farther out the trails give way to the planet's own arc.
  for(let i=0;i<30&&numbers().length!==290;i++){$('minus').click();tick(100,25)}
  check(numbers().length===290&&Math.hypot(numbers()[288]-cx,numbers()[289]-cy)<.08&&tracks.every(t=>!shown(ringOf(t.id))),parent.name+' heliocentric arc');
  $('details').click();
  const about=$('content').innerText,limit=+about.match(/beyond (\d+) million km/)?.[1];
  check(range()>=limit*1e6*.999&&range()<=limit*1e6*1.46&&about.includes('not a complete list')&&tracks.every(t=>about.includes(t.name)),parent.name+' details '+range());
  check(about.includes('Marker rings are not physical disks')&&about.includes('stay visible through Saturn’s rings')===(parent.id===699),parent.name+' marker disclosure');
  $('modal').close();

  for(const [i,track] of tracks.entries()){
   const {name,id,states,axesKm}=track,ref=refs.references[i];
   check([track,ref].every(x=>!!x.orientation===!unturned.has(id)),name+' lacks axes, or has invented ones');
   // Pick the moving marker from the wide view.
   search(parent.name,parent.name);scrub(0);
   for(let n=0;n<60&&range()<1.9*width;n++)out();
   // From the first hour when the marker shows: a hidden one keeps old coordinates.
   const ring=ringOf(id);
   let start=0;
   while(!shown(ring)&&start<79200)scrub(start+=3600);
   const before=xy(ring);
   check(shown(ring),name+' marker never shows');
   $('play').click();tick(100,10);
   check(shown(ring)&&+$('elapsed').value===start+600&&Math.hypot(xy(ring)[0]-before[0],xy(ring)[1]-before[1])>.02,name+' motion');
   // A time when the marker is on screen and apart from the others. If there is none, turn
   // the camera, which wide orbits need here, then move closer, which inner moons need.
   const apart=()=>shown(ring)&&clear(xy(ring))&&tracks.every(o=>o===track||!shown(ringOf(o.id))||Math.hypot(...xy(ringOf(o.id)).map((v,k)=>v-xy(ring)[k]))>20);
   for(let n=0;n<200&&!apart();n++){
    for(let t=3600;!apart()&&t<=82800;t+=3600)scrub(t);
    if(apart())break;
    for(let k=0;k<4;k++)d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight'}));
    if(n>2)d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowUp'})); // Uranus's moons stay high or low from the side.
    if(n%10===9)$('plus').click();
    tick(100,25);
   }
   check(apart(),name+' marker never stands apart');
   if($('play').textContent!=='Pause')$('play').click();
   pick(...xy(ring));tick(5000);
   check($('title').textContent===name,name+' moving pick: '+$('title').textContent);
   check($('play').textContent==='Pause',name+' playback stopped by a pick');
   tick();$('play').click();
   const paused=$('clock').textContent;
   tick();check($('clock').textContent===paused,'Pause');
   $('play').click();tick();check($('clock').textContent!==paused,'Resume');$('play').click();

   scrub(21600);
   search(name.toLowerCase(),name);search(String(id),name);
   check(+$('elapsed').value===21600,'Shared clock '+name);
   $('minus').click();tick();$('focus').click();tick(5000);
   check(path().includes('L'),name+' has no trail on arrival');
   check(nav(name).getAttribute('aria-current')==='true'&&!nav(name).hidden,name+' in the dock');
   check(/Parent\s*/.test($('facts').innerText)&&$('facts').innerText.includes(parent.name),name+' parent label');
   const moonMap=getComputedStyle(nav('Moon').firstChild).backgroundImage,own=getComputedStyle(nav(name).firstChild).backgroundImage;
   check(own.includes(grid.surface)&&own!==moonMap,name+' uses the lunar map');
   for(const k of [0,36,72,108,144]){
    scrub(k*600);
    const sphere=redraw();
    check(Math.hypot(...sphere.center.slice(0,2))<1e-5&&sphere.center[2]>1&&sphere.center[2]<10,name+' lost focus '+sphere.center);
    check(sphere.oriented===!!track.orientation,name+' rotation');
    if(!unturned.has(id))check(norm(sphere.x.map((v,j)=>v-ref.orientation.axes[k*600/180|0][j]))<(k*600%180?.03:3e-7),name+' GPU axis '+k);
    pick(cx,cy);
    const text=$('content').innerText;
    check($('modal').open&&text.includes(parent.name+'-centered XYZ')&&text.includes(states[k].slice(0,3).map(fmt).join(' · ')),name+' center pick/XYZ '+k);
    check(text.includes(`Target: ${track.targetSolution} · ${parent.name}: ${track.centerSolution}`)&&text.includes(track.radiusSource)&&text.includes(String(axesKm[0]))&&
     text.includes('neutral surface is illustrative')&&!text.includes('texture'),name+' details');
    check(unturned.has(id)?text.includes('No IAU rotation model exists, so it is shown without rotation.')&&!/Orientation|IAU 2015 model/.test(text):text.includes('Orientation: IAU 2015 model'),name+' rotation text');
    check($('content').querySelector('a').href===new URL(described.find(b=>b.id===id).url).href,name+' source link');
    $('modal').close();
   }
   // Size and sunlight from the GPU, against the data. Farther out, so that a wrong radius
   // moves the moon noticeably against its planet, whose distance is known.
   scrub(21600);
   const mean=Math.cbrt(axesKm[0]*axesKm[1]*axesKm[2]),stated=$('facts').innerText;
   check(stated.includes(fmt(mean)+' km'),name+' radius '+stated);
   out();out();out();
   // Look at the planet past the moon, so that both are drawn.
   const offset=states[36].slice(0,3),span=norm(offset);
   look(offset.map(v=>-v/span));
   redraw(); // Nearest last: the planet may lie exactly behind the moon.
   const near=spheres.findLast(s=>Math.hypot(s.center[0],s.center[1])<1e-4*s.center[2]),separate=s=>norm(s.center.map((v,k)=>v*planetRadius[parent.id]-near.center[k]*mean))-span;
   const slack=spheres.filter(s=>s!==near).map(separate).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
   // One percent of the radius would move it by a hundredth of the viewing distance.
   check(Math.abs(slack)<.002*near.center[2]*mean,name+' drawn size: '+slack+' km at '+near.center[2]*mean);
   sized++;
   const sun=ref.direct.states[120].slice(0,3),toSun=sun.map(v=>-v/norm(sun));
   check(norm(near.light.map((v,k)=>v-toSun[k]))<1e-6,name+' is lit from '+near.light+', the Sun is at '+toSun);
   lit++;
   $('focus').click();tick(5000);scrub(86400);
   // One flat gray: no red, green or blue excess anywhere on the lit disk.
   const p=new Uint8Array(4),ratio=gl.drawingBufferWidth/w.innerWidth;
   redraw();
   for(const [u,v] of [[0,0],[20,0],[-20,0],[0,20],[0,-20]]){
    gl.readPixels(Math.round((cx+u)*ratio),Math.round(gl.drawingBufferHeight-(cy+v)*ratio),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    check(p[0]===p[1]&&p[1]===p[2]&&p[0]>5,name+' is not a neutral gray '+p);
   }
   await clock.endpoint(name);
   report.textContent+=`\n${name}: search, focus, pick, tracking, surface, details and playback PASS`;
  }
 }
 check(sized===18&&lit===18&&covered>=4,'Counts '+[sized,lit,covered]);
 report.textContent+=`\n${sized} radii and ${lit} light directions on the GPU agree with the data; ${covered} markers hidden behind planets PASS`;
 $('system').click();tick(5000);
 check(labels().length&&labels().every(b=>!moons.has(b.textContent)),'Satellite labels in the overview');
 const turned='The moons shown of Jupiter, Saturn, Uranus and Neptune, except Nereid, ',fixed='The Sun, Phobos, Deimos and Nereid are shown without rotation';
 $('details').click();
 const overview=$('content').innerText;$('modal').close();
 check(overview.includes('All eight planets and '+(moons.size+3)+' moons share one clock. The moons are a selection, not a complete list.')&&moons.size===18,'Overview text');
 check(overview.includes(turned+'turn too')&&overview.includes(fixed),'Overview rotation text');
 $('sources').click();
 const about=$('content').innerText;$('modal').close();
 check(about.includes(turned+'use the IAU 2015 models')&&about.includes(fixed+'; Nereid has no IAU rotation model')&&[...moons].every(name=>about.includes(name)),'Sources rotation text');
 report.textContent+='\nOverview PASS';

 // The viewer must stop, not start without a satellite or with the wrong one.
 const spare=document.createElement('iframe');document.body.append(spare);
 let stopped=0;
 for(const [name,code,plain,trusted] of [
  ['missing manifest','if(m)return null','Unavailable','Unavailable'],
  ['missing week','if(v)return null','Unavailable','Unavailable'],
  ['missing moon','if(m)m.bodies.splice(m.bodies.findIndex(b=>b.id===501),1)','The ephemeris manifest is damaged','Incompatible'],
  ['exchanged moons','if(v){const a=part(501),b=part(502),c=a.slice();a.set(b);b.set(c)}','week-00.bin is damaged','Incompatible positions'],
  ['wrong solution',"if(m)m.bodies.find(b=>b.id===501).targetSolution='DE441'",'The ephemeris manifest is damaged','Incompatible positions'],
  ['invented Nereid rotation','if(m)m.bodies.find(b=>b.id===802).orientation=m.bodies.find(b=>b.id===801).orientation','The ephemeris manifest is damaged','Incompatible'],
  ['wrong rotation','if(v){const q=turn(501),old=q.slice();for(let i=0;i<q.length;i+=4)q.set(old.subarray(old.length-4-i,old.length-i),i)}','week-00.bin is damaged','Incompatible orientation']])
  for(const [pass,expected] of [[false,plain],[true,trusted]]){
   const f=await open(spare,code,pass),status=()=>f.document.getElementById('status');
   for(let i=0;i<100&&/Loading/.test(status().textContent);i++)await new Promise(r=>setTimeout(r,50));
   check(status().textContent.startsWith(expected)&&!status().hidden&&!f.nextFrame,'Viewer accepted '+name+(pass?' behind a trusted hash':'')+': '+status().textContent);
   stopped++;
  }
 check(stopped===14,'Startup faults '+stopped);
 spare.remove();
 report.textContent+='\nViewer refuses missing, exchanged and wrong satellites, with the hashes and without them PASS';
 report.textContent=report.textContent.replace('Running…','PASS');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
