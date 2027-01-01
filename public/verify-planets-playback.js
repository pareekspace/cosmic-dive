// The one-day files of SS-02 and SS-04A are the reference: the viewer reads weekly files.
import {clockIn,check} from './verify-tools.js?v=week1';

const report=document.querySelector('pre');
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
async function run(){
 // Drive only the test iframe's clock, not the explorer's camera or ephemeris.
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
  w.now+=ms;w.nextFrame(w.now);
  check(!gl.isContextLost()&&gl.getError()===0,'WebGL error');
 }
 const clock=clockIn(w,()=>tick()),scrub=clock.scrub;
 function search(query,name){
  $('search').value=query;
  $('search').dispatchEvent(new w.Event('input'));
  const result=$('results').firstElementChild;
  check(result?.textContent===name,'Search '+query);
  result.click();tick(5000);
  check($('title').textContent===name,'Destination '+name);
 }
 function pick(x,y){
  $('space').dispatchEvent(new w.PointerEvent('pointerup',{clientX:x,clientY:y}));
 }
 const json=async url=>(await fetch(url)).json();
 const [earth,mars,grid,checks]=await Promise.all(['earth.json','mars.json','planets.json','check-planets.json'].map(json));
 const planets=[earth.planet,mars.planet,...grid.planets];
 const zooms={199:16,299:15,399:15,499:11,599:8,699:8,799:10,899:13};
 // Turn of the drawn map about its north pole, from the matrix the GPU holds. Only the
 // sphere in focus counts: a moon in front of its planet is drawn after it.
 const draw=gl.drawArrays.bind(gl);
 let map=null;
 gl.drawArrays=(...a)=>{
  const p=gl.getParameter(gl.CURRENT_PROGRAM),at=n=>gl.getUniformLocation(p,n);
  if(at('oriented')&&(([x,y,z])=>Math.hypot(x,y)<1e-5*z)(gl.getUniform(p,at('center')))){const m=gl.getUniform(p,at('orientation'));map=gl.getUniform(p,at('oriented'))?[0,1,2].map(r=>[m[r],m[3+r],m[6+r]]):null}
  draw(...a);
 };
 const dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0);
 const models={199:'Orientation: IAU 2015 model. Map alignment is inferred from landmarks',299:'solid body, which turns backward. The map shows atmosphere',
  599:'rotation convention, not a solid surface or cloud motion. Map longitude is illustrative'};
 for(const id of [699,799,899])models[id]=models[599];
 const spin={199:.255771,299:-.0617237,599:36.272333,699:33.783079,799:-20.881671,899:22.547491}; // Degrees per hour
 const path=()=>d.querySelector('#paths path').getAttribute('d');
 const cx=w.innerWidth*.604,cy=w.innerHeight*.457;
 tick();
 check($('title').textContent==='Earth','Earth first');
 for(const p of planets){
  const ref=checks.references.find(r=>r.id===p.id);
  search(p.name,p.name);search(String(p.id),p.name);
  $('focus').click();tick(5000);
  check(!$('marsPanel').hidden,p.name+' clock');
  for(const k of [0,72,144,36]){
   scrub(k*600);
   pick(cx,cy);
   const text=$('content').innerText,xyz=(ref?ref.knots:p.states)[k].slice(0,3);
   check($('modal').open&&text.includes(xyz.map(fmt).join(' · ')),p.name+' tracking/pick '+k);
   if(ref)check(text.includes(models[p.id])&&!text.includes('not modeled')&&text.includes('Target: '+ref.targetSolution+' · Sun: '+ref.sunSolution),p.name+' provenance');
   $('modal').close();
   const au=$('facts').lastElementChild.lastElementChild.textContent;
   check(au.endsWith(' AU')&&Math.abs(parseFloat(au)-Math.hypot(...xyz)/149597870.7)<=.0005,p.name+' distance '+k);
  }
  if(ref){
   const seen=[0,1800,3600,0].map(t=>{scrub(t);check(map,p.name+' map does not turn');return map});
   check(seen[0].join()===seen[3].join(),p.name+' differs when scrubbed back');
   for(const i of [0,1]){
    const [x,y,z]=seen[i],[next,,pole]=seen[i+1],turn=Math.atan2(dot(next,y),dot(next,x))*360/Math.PI;
    check(Math.abs(turn/spin[p.id]-1)<.001&&dot(z,pole)>1-1e-6,p.name+' turned '+turn+' degrees per hour');
   }
   scrub(21600);
  }
  $('play').click();tick();$('play').click();tick();
  check(+$('elapsed').value===21660,p.name+' pause');
  $('play').click();tick();
  check(+$('elapsed').value===21720,p.name+' resume');
  await clock.endpoint(p.name);
  scrub(0);
  for(let i=0;i<zooms[p.id];i++)$('minus').click();
  for(let i=0;i<25;i++)tick();
  for(const k of [0,72,144]){
   scrub(Math.min(86399,k*600)); // The last second: the next day has its own arc.
   const arc=path().match(/-?[0-9.]+/g)?.map(Number);
   check(arc?.length===290&&arc.every(Number.isFinite)&&Math.hypot(arc[2*k]-cx,arc[2*k+1]-cy)<.08&&
    Math.hypot(arc[288]-arc[0],arc[289]-arc[1])>5,p.name+' heliocentric arc '+k);
  }
  report.textContent+='\n'+p.name+' search, focus, pick, distance, playback and arc PASS';
 }
 $('local').click();tick(5000);
 check((path().match(/M/g)||[]).length===14&&$('facts').innerText.includes('Illustrative'),'Overview guides and arcs');
 $('details').click();check($('content').innerText.includes('eight planets and the Moon turn')&&$('content').innerText.includes('map longitude is illustrative'),'Overview text');$('modal').close();
 $('sources').click();check($('content').innerText.includes('Mars and Mercury by the IAU 2015 models')&&$('content').innerText.includes('not a solid surface or cloud motion'),'Sources text');$('modal').close();
 $('home').click();tick(5000);
 check($('title').textContent==='Earth','Home');clock.shown(86399,'Shared time');
 report.textContent=report.textContent.replace('Running…','PASS');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
