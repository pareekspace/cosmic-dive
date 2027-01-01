// Budgets fixed in tasks/SS-06B/README.md. Run alone, in Chrome, on a local server: timings are of
// this machine only. Files are read past the HTTP cache. A missed budget is a FAIL, with its numbers.
import {openEphemeris,createClock,weekOf} from './ephemeris.js?v=week1';
import {WEEK} from './mars.js?v=week1';
import {mathOf,read,seeded,check,DURATION} from './verify-tools.js?v=week1';

const report=document.querySelector('pre'),missed=[];
const at=(v,q)=>[...v].sort((a,b)=>a-b)[Math.ceil(q*v.length)-1];
function budget(name,values,limit,q=.95,least=50){
 check(values.length>=least,name+' has '+values.length+' samples');
 const p=at(values,q),line=`${name}: ${values.length} samples, median ${at(values,.5).toFixed(3)}, p95 ${at(values,.95).toFixed(3)}, max ${Math.max(...values).toFixed(3)}, budget ${q<1?'p95':'max'} ${limit}`;
 if(p>limit)missed.push(name);
 report.textContent+='\n'+line+(p>limit?' MISSED':' PASS');
}
async function run(){
 const math=await mathOf(),{gpu}=(()=>{const g=document.createElement('canvas').getContext('webgl2'),x=g.getExtension('WEBGL_debug_renderer_info');return {gpu:g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)}})();
 report.textContent+=`\n${navigator.userAgent}\n${gpu}, ${navigator.hardwareConcurrency} threads, density ${devicePixelRatio}, viewport 1280 x 800, HTTP cache bypassed`;
 // A week from request to verified sampler, one at a time; a new engine each time holds nothing.
 const loads=[],plain=[];
 for(let i=0;i<78;i++){
  const subtle=i<52?undefined:null,engine=await openEphemeris(math,{read,subtle}),began=performance.now();
  await engine.load((i%13)*WEEK);
  (i<52?loads:plain).push(performance.now()-began);
 }
 budget('Week load, ms',loads,50);
 report.textContent+=`\nWeek load with the digest computed in JS, ms: ${plain.length} samples, p95 ${at(plain,.95).toFixed(1)} (no budget)`;
 // A seek to a week that is not held, until the clock is there and every body placed. The two
 // neighbors of the last week may still be on their way, as for a user.
 const engine=await openEphemeris(math,{read}),seeks=[];
 await engine.load(0);
 const clock=createClock(engine,{moved:t=>engine.sample(t)});
 let i=0;
 for(const t of seeded(Array.from({length:DURATION/61|0},(_,i)=>i*61),400)){
  if(Math.abs(weekOf(t)-weekOf(clock.seconds))<2||engine.held().includes(weekOf(t)))continue;
  const began=performance.now();
  check(await clock.seek(t),'Seek '+t);
  seeks.push(performance.now()-began);
  if(++i===60)break;
 }
 budget('Uncached seek, ms',seeks,150);
 // One frame's positions and orientations of all bodies, along playback.
 await clock.seek(3*WEEK+5);
 const samples=[];
 for(let k=0;k<5000;k++){const t=3*WEEK+5+k*10,began=performance.now();engine.sample(t);samples.push(performance.now()-began)}
 budget('Sampling a frame, ms',samples,.5);
 const {length}=await read('ephemeris/manifest.json'),week=engine.manifest.weeks.map(w=>w.bytes);
 budget('Startup ephemeris, bytes',[length+week[0]],1.5e6,1,1);
 budget('Weekly file, bytes',week,1.3e6,1,13);

 // The explorer as a user runs it: startup, then playback across a seam.
 const frame=document.querySelector('iframe'),html=await (await fetch('index.html',{cache:'no-store'})).text(),starts=[];
 async function open(){
  const began=performance.now();
  frame.srcdoc=html;
  await new Promise(r=>frame.onload=r);
  while(!frame.contentDocument.getElementById('status').hidden){check(performance.now()-began<20000,'Startup');await new Promise(r=>setTimeout(r,5))}
  return performance.now()-began;
 }
 for(let k=0;k<5;k++)starts.push(await open());
 budget('Explorer startup, ms',starts,3000,1,5);
 const w=frame.contentWindow,$=id=>w.document.getElementById(id);
 for(const place of ['Earth','Jupiter','Saturn']){
  $('search').value=place;$('search').dispatchEvent(new w.Event('input'));$('results').firstElementChild.click();
  await new Promise(r=>setTimeout(r,5500));
  $('date').value='2027-01-04';$('date').dispatchEvent(new w.Event('change'));
  await new Promise(r=>setTimeout(r,800));
  $('elapsed').value=86399-2400;$('elapsed').dispatchEvent(new w.Event('input'));
  await new Promise(r=>setTimeout(r,800));
  $('play').click();
  const frames=[];
  await new Promise(done=>{
   let last=0,n=0;
   const next=t=>{if(last)frames.push(t-last);last=t;if(++n<600)w.requestAnimationFrame(next);else done()};
   w.requestAnimationFrame(next);
  });
  $('play').click();
  check($('date').value==='2027-01-05'&&$('status').hidden,'Playback did not cross the seam: '+$('date').value);
  budget(place+' at x600 across a seam, frame ms',frames,20,.95,500);
  budget(place+' at x600 across a seam, longest frame ms',frames,100,1,500);
 }
 const memory=performance.memory?.usedJSHeapSize;
 if(memory)budget('JS heap of this page and the explorer, bytes',[memory],150e6,1,1);
 report.textContent=report.textContent.replace('Running…',missed.length?'FAIL, over budget: '+missed.join('; '):'PASS');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
