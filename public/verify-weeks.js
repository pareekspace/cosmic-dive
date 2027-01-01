// The real explorer in other weeks: what the GPU, the SVG and the texts receive for all 29 bodies.
// References are rows of check-ephemeris.json, which the viewer never reads. Whole trails and arcs
// are decoded and interpolated here, not by the viewer's sampler. Every reference value must differ
// clearly from all rows of the first week and of the week before, so that a kept value cannot pass.
import {clockIn,check,json,read,norm,dot,cross} from './verify-tools.js?v=week1';

const DAY=86400,WEEK=7*DAY,EPOCH=Date.UTC(2026,11,29);
const report=document.querySelector('pre'),frame=document.querySelector('iframe');
const pause=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const sub=(a,b)=>a.map((v,k)=>v-b[k]),scale=(a,k)=>a.map(v=>v*k),unit=v=>scale(v,1/norm(v)),gap=(a,b)=>norm(sub(a,b));
const most=v=>v.reduce((a,b)=>Math.max(a,b),0),least=v=>v.reduce((a,b)=>Math.min(a,b),Infinity);
const PLANETS=[199,299,399,499,599,699,799,899],UNTURNED=[401,402,802];
// Radii of the spheres drawn, km. Those of the other moons come from their published axes.
const RADII={10:695700,199:2439.4,299:6051.8,399:6371.0084,301:1737.53,499:3389.5,599:69911,699:58232,799:25362,899:24622};
const AU=149597870.7;

// Reference rows: from the body's center at 13080 + 26340 n s, from the Sun and Earth's axes at
// 26340 n s, the other axes at 54660 n s. A week is watched at three of these instants. The second
// is also a point of the drawn paths, so that they meet a withheld row.
const at={sun:n=>26340*n,center:n=>13080+26340*n,axes:n=>54660*n};
const VISITS=[
 {name:'First week, by a seek',week:0,sun:11,center:8,axes:5},
 {name:'Week 6, by a seek',week:6,sun:150,center:148,axes:72},
 {name:'Week 6, by playback across its seam',week:6,sun:138,center:138,axes:67,play:true},
 {name:'Last week, by a seek',week:12,sun:290,center:288,axes:140},
 {name:'Last week, by playback across its seam',week:12,sun:276,center:278,axes:133,play:true}];

async function open(){
 const html=await (await fetch('index.html',{cache:'no-store'})).text();
 frame.srcdoc=html.replace('<head>',`<head><script>
  window.now=0;window.asked=[];
  performance.now=()=>now;
  window.requestAnimationFrame=callback=>{window.nextFrame=callback};
  const load=window.fetch.bind(window);
  window.fetch=(url,options)=>{asked.push(String(url));return load(url,options)};
 </script>`);
 await new Promise(resolve=>frame.onload=resolve);
 for(let i=0;!frame.contentWindow.nextFrame&&i<300;i++)await pause(50);
 check(frame.contentWindow.nextFrame,'Startup: '+frame.contentDocument.getElementById('status').textContent);
 return frame.contentWindow;
}

async function run(){
 const [{references},manifest]=await Promise.all(['check-ephemeris.json','ephemeris/manifest.json'].map(json));
 const refs=new Map(references.map(r=>[r.id,r])),described=new Map(manifest.bodies.map(b=>[b.id,b]));
 const ids=references.map(r=>r.id),moons=ids.filter(id=>!PLANETS.includes(id)),turned=ids.filter(id=>!UNTURNED.includes(id));
 check(ids.length===29&&moons.length===21&&turned.length===26,'Bodies '+ids);
 const parentOf=id=>refs.get(id).center,radius=id=>RADII[id]??Math.cbrt(described.get(id).axesKm.reduce((a,b)=>a*b));
 // The row of a set at an instant, and nothing else: no interpolation.
 const row=(set,t)=>{
  const i=(t-set.first)/set.step;
  check(Number.isInteger(i)&&set.states[i],'No reference row at '+t);
  return set.states[i];
 };
 const rowsOf=(set,week)=>set.states.filter((_,i)=>Math.floor((set.first+i*set.step)/WEEK)===week);
 const km=s=>s.slice(0,3),toSun=s=>scale(unit(km(s)),-1),matrix=([a,b,c,x,y,z])=>[a,b,c,...cross([x,y,z],[a,b,c]),x,y,z];
 const fromSun=id=>PLANETS.includes(id)?refs.get(id).relative:refs.get(id).direct;

 // The paths of a day: 145 points, 10 minutes apart, from the numbers in the file by the cubic
 // through positions and velocities.
 const files=new Map();
 async function path(id,day){
  const week=Math.floor(day/7);
  if(!files.has(week))files.set(week,new Float64Array((await read('ephemeris/'+manifest.weeks[week].file)).buffer));
  let from=0;
  for(const b of manifest.bodies){
   if(b.id===id)break;
   from+=(WEEK/b.step+1)*6+(b.orientation?(WEEK/b.orientation.step+1)*4:0);
  }
  const values=files.get(week),{step}=described.get(id);
  return Array.from({length:145},(_,k)=>{
   const s=(day%7)*DAY+600*k,i=Math.min(WEEK/step-1,Math.floor(s/step)),u=s/step-i,a=from+6*i,b=a+6;
   return [0,1,2].map(n=>(1+2*u)*(1-u)**2*values[a+n]+u*u*(3-2*u)*values[b+n]+step*u*(1-u)*((1-u)*values[a+n+3]-u*values[b+n+3]));
  });
 }

 const w=await open(),d=w.document,$=id=>d.getElementById(id);
 const gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);
 let spheres=[],camera;
 gl.drawArrays=(...a)=>{
  const p=gl.getParameter(gl.CURRENT_PROGRAM),get=n=>gl.getUniform(p,gl.getUniformLocation(p,n));
  if(gl.getUniformLocation(p,'basis')){
   const b=[...get('basis')];
   camera={right:b.slice(0,3),up:b.slice(3,6),forward:b.slice(6),focal:get('focal'),origin:[...get('origin')]};
  }
  if(gl.getUniformLocation(p,'center')){
   const m=[...get('orientation')];
   spheres.push({center:[...get('center')],light:[...get('light')],kind:get('kind'),oriented:get('oriented'),axes:[0,3,6,1,4,7,2,5,8].map(i=>m[i])});
  }
  draw(...a);
 };
 function tick(ms=100,n=1){
  while(n--){spheres=[];w.now+=ms;w.nextFrame(w.now)}
  check(!gl.isContextLost()&&gl.getError()===0,'WebGL error');
 }
 const clock=clockIn(w,()=>tick());
 $('space').setPointerCapture=()=>{};
 const pointer=(type,x,y)=>$('space').dispatchEvent(new w.PointerEvent(type,{pointerId:7,clientX:x,clientY:y}));
 // Drags until the camera looks along v (ICRF), 0.005 radians per pixel.
 function look(v){
  const [x,y,z]=camera.forward,turn=Math.atan2(v[1],v[0])-Math.atan2(y,x),yaw=Math.atan2(Math.sin(turn),Math.cos(turn)),pitch=Math.asin(v[2])-Math.asin(z);
  if(Math.hypot(yaw,pitch)>.015){
   pointer('pointerdown',0,0);pointer('pointermove',-yaw/.005,-pitch/.005);pointer('pointercancel',0,0);
   pointer('pointerdown',0,0);pointer('pointercancel',0,0); // The next lone pointerup is a click.
   tick(100,25);
  }
  check(gap(camera.forward,v)<.03,'Camera looks along '+camera.forward+', wanted '+v);
 }
 function go(id){
  $('search').value=String(id);$('search').dispatchEvent(new w.Event('input'));
  $('results').firstElementChild.click();tick(5000,2);tick(100,25);
  check($('title').textContent===described.get(id).name,'Destination '+id);
 }
 const redraw=()=>{w.dispatchEvent(new w.Event('resize'));tick(0)};
 // The sphere in focus: the nearest on the axis of the camera.
 const own=()=>{const s=spheres.findLast(s=>Math.hypot(s.center[0],s.center[1])<1e-4*s.center[2]);check(s,'Nothing in focus');return s};
 const icrf=v=>[0,1,2].map(k=>v[0]*camera.right[k]+v[1]*camera.up[k]+v[2]*camera.forward[k]);
 // From the body in focus to another sphere, km, in ICRF.
 const between=(s,size,id)=>icrf(sub(scale(s.center,size),scale(own().center,radius(id))));
 function details(id){
  // The body in focus is in the middle: a click opens its details.
  const ratio=gl.drawingBufferWidth/w.innerWidth;
  pointer('pointerup',camera.origin[0]/ratio,w.innerHeight-camera.origin[1]/ratio);
  check($('modal').open,described.get(id).name+' was not picked');
  const text=$('content').innerText;
  $('modal').close();
  const xyz=label=>{const m=text.match(label+'-centered XYZ \\(km\\)\\s*(\\S+) · (\\S+) · (\\S+)');check(m,'No position: '+text);return m.slice(1).map(v=>+v.replace(/,/g,''))};
  check(text.startsWith(described.get(id).name),'Details of another body: '+text);
  return {text,xyz};
 }
 const numbers=()=>[...$('paths').firstElementChild.getAttribute('d').matchAll(/([ML])(-?[\d.]+) (-?[\d.]+)/g)].map(m=>[+m[2],+m[3]]);
 // Screen place of a point given from the body in focus, km, and the room for rounding in it.
 function project(p,distance){
  const ratio=gl.drawingBufferWidth/w.innerWidth,v=p.map((x,k)=>x+distance*camera.forward[k]),z=dot(v,camera.forward),f=camera.focal/ratio;
  const x=dot(v,camera.right)*f/z,y=dot(v,camera.up)*f/z;
  return {z,xy:[camera.origin[0]/ratio+x,(gl.drawingBufferHeight-camera.origin[1])/ratio-y],room:.08+1e-6*(f+Math.hypot(x,y))*norm(v)/z};
 }
 const distance=id=>{redraw();return own().center[2]*radius(id)};
 const ring=id=>d.querySelector(`#paths circle[data-id="${id}"]`),shown=r=>Math.abs(r.getBoundingClientRect().width-14)<.01;
 const size=height=>{frame.height=height;check(w.innerHeight===height,'Height '+w.innerHeight);redraw()};

 // Counts by category. A body counts once per visit, and all that are due must have counted.
 const total={};
 let seen;
 const count=(what,id)=>{const s=seen[what]??=new Set();check(!s.has(id),what+' counted twice: '+id);s.add(id)};
 const worst={};
 // A value from the viewer against its reference, which must stand clear of older ones.
 function agree(what,name,value,want,limit,older){
  const off=gap(value,want);
  check(off<=limit,`${what} of ${name} at ${clock.now()} s: ${value} is off by ${off}, limit ${limit}, wanted ${want}`);
  worst[what]=Math.max(worst[what]??0,off/limit);
  if(!older)return;
  check(older.length>0,'No older rows of '+name);
  const clear=least(older.map(v=>gap(v,want)))/limit;
  check(clear>20,`${what} of ${name} at ${clock.now()} s is too near an older value: ${clear} limits`);
  worst[what+' clear']=Math.min(worst[what+' clear']??Infinity,clear);
 }

 tick();
 for(const visit of VISITS){
  seen={};
  const {week,play}=visit,old=[...new Set(week?[0,week-1]:[])],{name:title}=visit;
  const older=(set,f)=>week?old.flatMap(k=>rowsOf(set,k)).map(f):null;
  const times=Object.fromEntries(['sun','center','axes'].map(k=>[k,at[k](visit[k])]));
  check(Object.values(times).every(t=>Math.floor(t/WEEK)===week),'Instants outside week '+week);
  if(play){
   go(399);await clock.reach(week*WEEK-60);
   await clock.until(()=>w.asked.some(u=>u.endsWith(manifest.weeks[week].file)),'Next week not asked for');await pause(200);
   check($('date').value===new Date(EPOCH+(week*7-1)*DAY*1000).toISOString().slice(0,10),'Playback starts before the seam');
  }
  for(const kind of Object.keys(times).sort((a,b)=>times[a]-times[b])){
   const t=times[kind],day=Math.floor(t/DAY);
   if(play){
    $('play').click();
    for(let n=0;clock.now()<t&&n<2000;n++){tick();if(!$('status').hidden)await pause(20)}
    $('play').click();
   }else await clock.reach(t);
   clock.shown(t,title);
   const utc=new Date(EPOCH+Math.floor((t-69.184))*1000),stamp=utc.toUTCString().replace(/^\w+, 0?/,'').replace(' GMT','')+' UTC';
   check($('credit').textContent==='JPL HORIZONS  /  '+stamp.toUpperCase(),'UTC '+$('credit').textContent+', expected '+stamp);

   for(const id of ids){
    const {name}=described.get(id),body=refs.get(id),planet=PLANETS.includes(id);
    go(id);redraw();
    if(kind===(id===399?'sun':'axes')){
     const s=own();
     if(UNTURNED.includes(id)){check(!s.oriented&&!body.axes,name+' has invented rotation');count('no rotation',id)}
     else{
      check(s.oriented,name+' is not turned');
      agree('rotation',name,s.axes,matrix(row(body.axes,t)),1e-6,older(body.axes,matrix));count('rotation',id);
     }
    }
    if(kind===(planet?'center':'sun')){
     const set=fromSun(id),want=km(row(set,t)),far=norm(want);
     agree('light',name,own().light,toSun(row(set,t)),1e-6,older(set,toSun));count('light',id);
     look(unit(scale(want,-1)));redraw();
     const sun=spheres.find(s=>s.kind===2);
     check(sun,name+': the Sun is not drawn');
     agree('position from the Sun, GPU',name,scale(between(sun,RADII[10],id),-1),want,1e-6*far,older(set,km));
     const {text,xyz}=details(id);
     // The text has 0.1 km. The data may be 20 m from the reference.
     agree('position from the Sun, text',name,xyz('Sun'),want,.12,older(set,km));
     check(text.includes(stamp+' (assumes no new leap second)'),name+' details have another time: '+text);
     count('position from the Sun',id);
     if(planet){
      const fact=$('facts').innerText.match(/From Sun\s*([\d.]+) AU/);
      check(fact&&Math.abs(+fact[1]-far/AU)<=.000501,name+' distance '+$('facts').innerText);
      count('distance shown',id);
     }
    }
    if(kind==='center'&&!planet){
     const want=km(row(body.relative,t)),parent=parentOf(id),span=norm(want);
     look(unit(scale(want,-1)));redraw();
     const others=spheres.filter(s=>s!==own()&&s.kind!==2).map(s=>scale(between(s,radius(parent),id),-1));
     check(others.length,name+': its planet is not drawn');
     agree('position from the planet, GPU',name,others.reduce((a,b)=>gap(a,want)<gap(b,want)?a:b),want,1e-5*span,older(body.relative,km));
     agree('position from the planet, text',name,details(id).xyz(described.get(parent).name),want,.12,older(body.relative,km));
     count('position from the planet',id);
     if(id===301){
      const fact=$('facts').innerText.match(/From Earth\s*([\d,.]+) km/);
      check(fact&&Math.abs(+fact[1].replace(/,/g,'')-span)<=.06,'Distance of the Moon '+$('facts').innerText);
      count('distance shown',id);
     }
    }
   }
   if(kind!=='center')continue;

   // Trails, markers and arcs in a window of ordinary height. This instant is point k of the paths.
   size(640);
   const k=(t-day*DAY)/600;
   check(Number.isInteger(k),'Not a point of the paths');
   const olderDays=week?[0,...Array.from({length:7},(_,i)=>week*7-7+i),day-1]:[];
   // Draws of a path against its own points, in order; how far older days' paths are from it.
   async function compare(what,id,drawn,origin,range,z){
    const points=(await path(id,day)).map(p=>sub(p,origin)),{name}=described.get(id);
    check(drawn.length===145,`${what} of ${name}: ${drawn.length} points`);
    points.forEach((p,i)=>{const q=project(p,range);check(q.z>1&&gap(q.xy,drawn[i])<=q.room,`${what} of ${name} at ${t} s, point ${i}: ${drawn[i]}, expected ${q.xy}`)});
    const f=camera.focal*w.innerWidth/gl.drawingBufferWidth;
    for(const other of olderDays){
     const moved=most((await path(id,other)).map((p,i)=>gap(sub(p,origin),points[i])))*f/z;
     check(moved>20*.08,`${what} of ${name} on day ${other} is within ${moved} px of day ${day}`); // 20 limits, as in agree().
     worst[what+' clear, px']=Math.min(worst[what+' clear, px']??Infinity,moved);
    }
   }
   const systems=PLANETS.map(p=>[p,manifest.bodies.filter(b=>b.center===p).map(b=>b.id)]);
   for(const [planet,members] of systems){
    const {name}=described.get(planet),here=row(refs.get(planet).relative,t),limit=1e6*({599:5,699:9,799:2,899:5}[planet]??2);
    const out=until=>{for(let i=0;i<80&&!until();i++){$('minus').click();tick(100,25)}};
    if(members.length){
     // From above the first moon's orbit, on the side that puts the farthest moon beyond the planet.
     const states=members.map(id=>row(refs.get(id).relative,t)),farthest=states.reduce((a,b)=>norm(km(a))>norm(km(b))?a:b);
     const axis=unit(cross(km(states[0]),states[0].slice(3)));
     go(planet);look(dot(axis,km(farthest))<0?scale(axis,-1):axis);
     const widest=most(states.map(s=>norm(km(s))));
     out(()=>distance(planet)>=4*widest||distance(planet)*1.45>=limit);
     const range=distance(planet);
     check(range<limit,name+' is too far for its trails');
     const drawn=numbers();
     check(drawn.length===145*members.length,name+' trails have '+drawn.length+' points');
     for(const [i,id] of members.entries()){
      await compare('trail',id,drawn.slice(145*i,145*i+145),[0,0,0],range,range);count('trail',id);
      // The marker at the withheld row, and on the trail.
      const q=project(km(states[i]),range),r=ring(id),spot=['cx','cy'].map(a=>+r.getAttribute(a));
      check(shown(r),described.get(id).name+' has no marker at '+t);
      check(gap(spot,q.xy)<=q.room&&gap(spot,drawn[145*i+k])<=.08,`Marker of ${described.get(id).name} at ${t} s: ${spot}, expected ${q.xy}`);
      count('marker',id);
     }
     check([...d.querySelectorAll('#paths circle')].filter(shown).length===members.length,name+' shows markers of other systems');
    }else go(planet);
    look(unit(cross(km(here),here.slice(3))));
    out(()=>distance(planet)>=limit);
    const range=distance(planet),drawn=numbers();
    await compare('arc',planet,drawn,km(here),range,range);
    check(gap(drawn[k],project([0,0,0],range).xy)<=.1,name+' is not on its arc');
    count('arc',planet);
   }

   // The overview: the arcs after the loops, and the labels of the planets.
   $('system').click();tick(5000,2);tick(100,25);redraw();
   const range=Math.max(14e9,12e9*w.innerHeight/w.innerWidth); // The Sun is under a pixel here.
   const all=numbers(),arcs=all.slice(-145*8),order=[499,399,...manifest.bodies.map(b=>b.id).filter(p=>PLANETS.includes(p)&&p!==499&&p!==399)];
   check(all.length===241*6+145*8,'Overview has '+all.length+' points');
   for(const [i,id] of order.entries()){
    for(const [j,p] of (await path(id,day)).entries()){
     const q=project(p,range);
     check(gap(arcs[145*i+j],q.xy)<=q.room,`Overview arc of ${described.get(id).name} at ${t} s: ${arcs[145*i+j]}, expected ${q.xy}`);
    }
    count('overview arc',id);
   }
   const labels=[...$('labels').children].filter(b=>!b.hidden);
   for(const id of PLANETS){
    const {name}=described.get(id),{xy}=project(km(row(refs.get(id).relative,t)),range),label=labels.find(b=>b.textContent===name);
    if(!label)continue;
    const [x,y]=[parseFloat(label.style.left),parseFloat(label.style.top)-parseFloat(label.style.getPropertyValue('--offset'))];
    check(gap([x+9,y+13],xy)<=.01,`Label of ${name} at ${t} s: ${[x+9,y+13]}, expected ${xy}`);
    count('overview label',id);
   }
   size(4096);
  }
  // Exactly the bodies that are due: none left out, none twice.
  const due={'position from the Sun':ids,'position from the planet':moons,light:ids,rotation:turned,'no rotation':UNTURNED,'distance shown':[...PLANETS,301],
   trail:moons,marker:moons,arc:PLANETS,'overview arc':PLANETS,'overview label':PLANETS};
  check(Object.keys(seen).length===Object.keys(due).length,'Categories '+Object.keys(seen));
  for(const [what,list] of Object.entries(due)){
   const got=[...seen[what]??[]].sort();
   check(got.join()===[...list].sort().join(),`${title}: ${what} covers ${got.length} of ${list.length}: ${got}`);
   total[what]=(total[what]??0)+got.length;
  }
  report.textContent+='\n'+title+' PASS';
 }
 const expected={'position from the Sun':145,'position from the planet':105,light:145,rotation:130,'no rotation':15,'distance shown':45,trail:105,marker:105,arc:40,'overview arc':40,'overview label':40};
 for(const what in expected)check(total[what]===expected[what],`${what}: ${total[what]} cases, expected ${expected[what]}`);
 const cases=Object.values(total).reduce((a,b)=>a+b);
 report.textContent+='\n'+Object.entries(total).map(([k,n])=>k+' '+n).join(', ');
 report.textContent+='\nLargest error as a part of its limit, and least distance from older values: '+Object.entries(worst).map(([k,v])=>k+' '+v.toPrecision(3)).join(', ');
 check(cases===915,'Cases '+cases);
 // Read the live field after a seek, before any reselection can repaint it.
 frame.width=1440;size(900);
 let live=0,picks=0,hidden=0;
 const outer=moons.filter(id=>parentOf(id)>=599);
 check(outer.length===18,'Outer moons '+outer);
 for(const n of [148,288]){
  const t=at.center(n);
  for(const id of [...PLANETS,301]){
   await clock.reach(at.center(0));go(id);
   const before=$('facts').lastElementChild.lastElementChild.textContent;
   await clock.reach(t);
   const after=$('facts').lastElementChild.lastElementChild.textContent;
   const value=norm(km(row(refs.get(id).relative,t))),moon=id===301;
   check(after!==before&&after.endsWith(moon?' km':' AU')&&
    Math.abs(parseFloat(after.replace(/,/g,''))-value/(moon?1:AU))<=(moon?.06:.000501),
    'Live distance '+id+' at '+t+': '+before+' to '+after);
   live++;
  }
  for(const id of outer){
   const parent=parentOf(id),{name}=described.get(id),p=km(row(refs.get(id).relative,t)),v=unit(p);
   const limit=1e6*({599:5,699:9,799:2,899:5}[parent]);
   go(parent);
   while(distance(parent)<2.5*norm(p)&&distance(parent)*1.45<limit){$('minus').click();tick(100,25)}
   const range=distance(parent);
   // First look through the planet at the moon. The reference must project inside the disk.
   look(v);
   const occluded=project(p,range),center=project([0,0,0],range);
   const disk=camera.focal*w.innerWidth/gl.drawingBufferWidth/Math.sqrt((range/radius(parent))**2-1);
   const label=()=>[...$('labels').children].find(b=>!b.hidden&&b.textContent===name);
   check(occluded.z>range&&gap(occluded.xy,center.xy)<disk&&!shown(ring(id))&&!label(),
    name+' occlusion at '+t);
   hidden++;

   // Tilt away from the line of sight until the marker is clear of the planet and other moons.
   // Start 60 s early so one playback tick lands exactly on the withheld row.
   const side=unit(cross(v,[0,0,1])),up=cross(v,side);
   let spot;
   for(let i=0;i<24&&!spot;i++){
    const phi=i*Math.PI/6,angle=Math.min(1.35,(i<12?.19:.25)*(1+range/norm(p)));
    look(v.map((x,j)=>Math.cos(angle)*x+Math.sin(angle)*(side[j]*Math.cos(phi)+up[j]*Math.sin(phi))));
    const q=project(p,range),[x,y]=q.xy;
    if(x<100||x>1300||y<100||y>630||gap(q.xy,center.xy)<disk+20)continue;
    if(outer.some(m=>m!==id&&parentOf(m)===parent&&gap(project(km(row(refs.get(m).relative,t)),range).xy,q.xy)<20))continue;
    spot=q;
   }
   check(spot,name+' isolated view at '+t);
   clock.scrub(t-60);
   const r=ring(id),xy=()=>['cx','cy'].map(a=>+r.getAttribute(a)),before=xy();
   check(shown(r),name+' marker missing before playback');
   $('play').click();tick();clock.shown(t,name);
   const b=label(),point=xy();
   check(shown(r)&&gap(point,spot.xy)<=spot.room&&gap(point,before)>1e-6,name+' moving marker at '+t);
   check(b&&gap([parseFloat(b.style.left)+9,parseFloat(b.style.top)+13-parseFloat(b.style.getPropertyValue('--offset'))],point)<.01,
    name+' label at '+t);
   pointer('pointerup',...point);
   check($('title').textContent===name&&$('play').textContent==='Pause',name+' moving pick at '+t);
   $('play').click();tick(5000,2);picks++;
  }
 }
 check(live===18&&picks===36&&hidden===36,'Late checks '+[live,picks,hidden]);
 report.textContent+='\nLive distances '+live+', moving moon labels and picks '+picks+', occlusions '+hidden+' PASS';
 // Pixels. One moon of each planet, seen across the sunlight: the half toward the Sun is bright and
 // the other dark. On a plain surface the brightness must also be centered toward the Sun.
 let lit=0,widest=0;
 for(const n of [150,290]){
  const t=at.sun(n);
  await clock.reach(t);
  for(const id of [301,401,501,605,703,801]){
   const {name}=described.get(id),sun=toSun(row(fromSun(id),t));
   go(id);look(unit(cross(sun,[0,0,1])));redraw();
   const [x,y,z]=own().center,r=camera.focal/Math.sqrt(z*z-1),edge=Math.floor(r*.98),width=2*edge+1;
   const [cx,cy]=[camera.origin[0]+camera.focal*x/z,camera.origin[1]+camera.focal*y/z].map(Math.round);
   check(r>50&&cx>edge&&cy>edge&&cx+edge<gl.drawingBufferWidth&&cy+edge<gl.drawingBufferHeight,name+' does not fit: '+[cx,cy,r]);
   const pixels=new Uint8Array(4*width*width);
   gl.readPixels(cx-edge,cy-edge,width,width,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const toward=unit([dot(sun,camera.right),dot(sun,camera.up)]);
   const day=[0,0],night=[0,0],center=[0,0];
   for(let j=-edge;j<=edge;j++)for(let i=-edge;i<=edge;i++){
    if(i*i+j*j>edge*edge)continue;
    const p=4*((j+edge)*width+i+edge),light=pixels[p]+pixels[p+1]+pixels[p+2],along=(i*toward[0]+j*toward[1])/r;
    center[0]+=light*i;center[1]+=light*j;
    const half=along>.2?day:along<-.2?night:null;
    if(half){half[0]+=light;half[1]++}
   }
   const bright=day[0]/day[1],dark=night[0]/night[1];
   check(bright>40&&bright>5*dark,`${name} at ${t} s: brightness ${bright.toFixed(1)} toward the Sun, ${dark.toFixed(1)} away`);
   const off=Math.acos(Math.min(1,dot(unit(center),toward)))*180/Math.PI,plain=described.get(id).surface==='neutral.png';
   check(off<(plain?2:20),`${name} at ${t} s is lit from ${off.toFixed(1)} degrees beside the Sun`);
   if(plain)widest=Math.max(widest,off);
   lit++;
  }
 }
 check(lit===12,'Lit moons '+lit);
 report.textContent+='\nMoons lit from the side of the Sun '+lit+', within '+widest.toFixed(2)+' degrees on plain surfaces PASS';
 report.textContent=report.textContent.replace('Running…','PASS, '+cases+' cases');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
