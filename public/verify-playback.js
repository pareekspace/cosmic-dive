// mars.json, the day audited in SS-02, is the reference: the viewer reads weekly files.
import {position} from './mars.js?v=week1';
import {clockIn,check,flat} from './verify-tools.js?v=week1';

const report=document.querySelector('pre');

async function run(){
 const {tracks,planet,step}=await (await fetch('mars.json')).json();
 const {instance:{exports:math}}=await WebAssembly.instantiateStreaming(fetch('sky.wasm'));
 check(tracks.map(t=>t.id).join() === '401,402','Missing moon');
 for(const {states,name} of [planet,...tracks]){
  for(const t of [-1,86401,Infinity,NaN]){
   let rejected=false;
   try{position(math,flat(states),step,t)}catch(e){rejected=e instanceof RangeError}
   check(rejected,name+' did not reject '+t);
  }
 }

 // Control only the test frame's clock. Run the normal host, WASM and GPU.
 const frame=document.querySelector('iframe');
 const html=await (await fetch('index.html')).text();
 frame.srcdoc=html.replace('<head>',`<head><script>
  window.now=0;
  performance.now=()=>now;
  window.requestAnimationFrame=callback=>{window.nextFrame=callback};
 </script>`);
 await new Promise(resolve=>frame.onload=resolve);
 const w=frame.contentWindow,d=w.document,$=id=>d.getElementById(id);
 for(let i=0;!w.nextFrame&&i<300;i++)await new Promise(r=>setTimeout(r,50));
 check(w.nextFrame,'Startup: '+$('status').textContent);
 const gl=$('space').getContext('webgl2');
 function tick(ms=100){
  w.now+=ms;
  w.nextFrame(w.now);
  check(gl.getError()===0,'WebGL error');
 }
 function search(query,name){
  $('search').value=query;
  $('search').dispatchEvent(new w.Event('input'));
  const result=$('results').firstElementChild;
  check(result?.textContent===name,'Search '+query);
  result.click();
  tick(5000);
  check($('title').textContent===name,'Destination '+name);
 }
 const clock=clockIn(w,()=>tick()),scrub=clock.scrub;
 // The slider covers one TDB day and holds at its ends.
 function edges(){
  for(const [asked,held] of [[-1,0],[86401,86399]]){
   $('elapsed').value=asked;$('elapsed').dispatchEvent(new w.Event('input'));tick();
   check(+$('elapsed').value===held&&$('clock').textContent===(held?'23:59:59':'00:00:00'),'Slider '+asked);
  }
 }
 function pick(x,y){
  $('space').dispatchEvent(new w.PointerEvent('pointerup',{clientX:x,clientY:y}));
 }
 function centered(name){
  // Inspect the actual last (nearest) sphere uniform, in body radii.
  const program=gl.getParameter(gl.CURRENT_PROGRAM);
  const [x,y,z]=gl.getUniform(program,gl.getUniformLocation(program,'center'));
  check(Math.hypot(x,y)<.00001&&z>1&&z<10,name+' lost focus: '+[x,y,z]);
 }
 tick();
 const rings=[...d.querySelectorAll('#paths circle')];
 const path=()=>d.querySelector('#paths path').getAttribute('d');
 search("499","Mars");
 for(const t of [0,21600,43200,64800,86400]){
  scrub(t);
  pick(w.innerWidth*.604,w.innerHeight*.457);
  const xyz=planet.states[t/step].slice(0,3).map(v=>v.toLocaleString("en-US",{maximumFractionDigits:1})).join(" · ");
  check($("modal").open&&$("content").innerText.includes(xyz),"Mars tracking/XYZ "+t);
  $("modal").close();
 }
 scrub(0);
 for(let n=0;n<10;n++)$("minus").click();
 for(let n=0;n<20;n++)tick();
 for(const i of [0,72,144]){
  scrub(Math.min(86399,i*step)); // The last second: the next day has its own arc.
  const xy=path().match(/-?[0-9.]+/g).map(Number);
  check(xy.length===290&&Math.hypot(xy[2*i]-w.innerWidth*.604,xy[2*i+1]-w.innerHeight*.457)<.08,"Mars arc "+i);
 }
 scrub(0);
 report.textContent+="\nMars PASS";
 // The trails of the second day belong to that day: the markers stay on them.
 search('Mars','Mars');
 for(const [i,{name}] of tracks.entries()){
  let met=0;
  for(let k=0;k<=144;k+=12){
   scrub(86400+Math.min(86399,k*step));
   const ring=rings[i];
   if(!ring.getBoundingClientRect().width)continue; // Occulted by Mars.
   const points=path().match(/-?[0-9.]+/g).map(Number),j=2*(145*i+k);
   check(points.length===580&&Math.hypot(+ring.getAttribute('cx')-points[j],+ring.getAttribute('cy')-points[j+1])<.08,name+' ring/trail alignment on the second day '+k);
   met++;
  }
  check(met>=8,name+' seen only '+met+' times on the second day');
 }
 report.textContent+='\nTrails of the second day PASS';
 for(const [i,{name,id,states}] of tracks.entries()){
  search('Mars','Mars');
  scrub(0);
  let trail=path();
  const coordinates=s=>s.match(/-?[0-9.]+/g).map(Number);
  check(trail.split('M').length===3&&trail.split('L').length===289&&!/NaN|Infinity/.test(trail),'Both trails');
  check($('marsPanel').innerText.includes('Marker rings, not to scale'),'Marker disclosure');
  w.dispatchEvent(new w.Event('resize'));
  for(let n=0;n<24;n++)tick();
  check($('ruler').innerText.includes('10,000'),'Mars framing on resize');
  const ring=rings[i];
  const xy=()=>['cx','cy'].map(k=>+ring.getAttribute(k));
  for(const k of [0,36,72,108,144]){
   scrub(Math.min(86399,k*step));
   if(!ring.getBoundingClientRect().width)continue; // Occulted by Mars.
   const points=coordinates(path()),j=2*(145*i+k);
   const [cx,cy]=xy();
   check(Math.hypot(cx-points[j],cy-points[j+1])<.08,name+" ring/trail alignment "+k);
  }
  scrub(0);
  const start=xy();
  trail=path();
  check(Math.abs(ring.getBoundingClientRect().width-14)<.01,name+' missing ring');
  $('play').click();tick();
  const [x,y]=xy();
  const before=coordinates(trail),after=coordinates(path());
  check(Math.hypot(x-start[0],y-start[1])>.05,name+" motion");
  check(before.length===after.length&&before.every((v,k)=>Math.abs(v-after[k])<.11),name+" trail drift");
  pick(x,y);
  check($('title').textContent===name,name+' moving pick');
  tick(5000);
  centered(name);
  tick();centered(name);
  $('play').click();
  const paused=$('clock').textContent;
  tick();check($('clock').textContent===paused,'Pause');
  $('play').click();tick();
  check($('clock').textContent!==paused,'Resume');
  centered(name);
  edges();scrub(0);
  search(name,name);search(String(id),name);
  $('minus').click();tick();$('focus').click();tick(5000);
  centered(name);
  for(const t of [0,21600,43200,64800,86400]){
   scrub(t);
   centered(name);
   pick(w.innerWidth*.604,w.innerHeight*.457);
   const coords=states[t/step].slice(0,3).map(v=>v.toLocaleString('en-US',{maximumFractionDigits:1})).join(' · ');
   check($('modal').open&&$('content').innerText.includes(coords),name+' center pick/XYZ '+t);
   $('modal').close();
  }
  await clock.endpoint(name);
  scrub(0);
  check($('play').textContent.startsWith('Play'),'Scrub pauses');
  report.textContent+='\n'+name+' PASS';
 }
 report.textContent=report.textContent.replace('Running…','PASS');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.stack;console.error(e)});
