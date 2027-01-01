// earth.json and mars.json, the day audited in SS-02, are the reference.
import {clockIn,check} from './verify-tools.js?v=week1';

const report=document.querySelector('pre');
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});

async function run(){
 const {planet,tracks:[moon],step}=await (await fetch('earth.json')).json();
 const {planet:mars}=await (await fetch('mars.json')).json();
 check(planet.id===399&&moon.id===301&&moon.center===399&&step===600,'Earth system IDs/grid');
 const knots=[0,36,72,108,144];
 const norm=row=>Math.hypot(...row.slice(0,3));
 const separation=moon.states.map(norm);
 check(separation.every(km=>km>340000&&km<420000),'Moon separation (km)');
 for(const body of [planet,moon]){
  const displacement=body.states[144].map((v,i)=>v-body.states[0][i]);
  check(norm(displacement)>(body===planet?2e6:50000),body.name+' displacement');
 }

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
 // The slider covers one TDB day and holds at its ends.
 function edges(){
  for(const [asked,held] of [[-1,0],[86401,86399]]){
   $('elapsed').value=asked;$('elapsed').dispatchEvent(new w.Event('input'));tick();
   check(+$('elapsed').value===held&&$('clock').textContent===(held?'23:59:59':'00:00:00'),'Slider '+asked);
  }
 }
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
 function centered(name){
  const p=gl.getParameter(gl.CURRENT_PROGRAM);
  const [x,y,z]=gl.getUniform(p,gl.getUniformLocation(p,'center'));
  check(Math.hypot(x,y)<.00001&&z>1&&z<10,name+' GPU focus '+[x,y,z]);
 }
 function inspect(body,k){
  clock.shown(k*step,body.name);
  if(body!==mars)centered(body.name);
  pick(w.innerWidth*.604,w.innerHeight*.457);
  const xyz=body.states[k].slice(0,3).map(fmt).join(' · ');
  check($('modal').open&&$('content').innerText.includes(xyz),body.name+' center pick/XYZ '+k);
  $('modal').close();
 }
 tick();
 check($('title').textContent==='Earth'&&!$('marsPanel').hidden,'Earth first and clock visible');
 for(const k of knots){scrub(k*step);inspect(planet,k)}
 report.textContent+='\nEarth tracking and XYZ PASS';

 scrub(0);
 for(let n=0;n<10;n++)$('minus').click();
 for(let n=0;n<20;n++)tick();
 const ring=d.querySelector('#paths circle[data-id="301"]');
 const xy=()=>['cx','cy'].map(key=>+ring.getAttribute(key));
 const trail=()=>d.querySelector('#paths path').getAttribute('d').match(/-?[0-9.]+/g)?.map(Number);
 const initial=trail();
 check(initial?.length===290&&initial.every(Number.isFinite),'145-point lunar trail');
 for(const k of knots){
  scrub(Math.min(86399,k*step)); // The last second: the next day has its own trail.
  check(Math.abs(ring?.getBoundingClientRect().width-14)<.01,'Moon marker '+k);
  const [x,y]=xy(),points=trail();
  check(points.length===initial.length&&points.every((v,i)=>Math.abs(v-initial[i])<.11),'Local trail drift '+k);
  check(Math.hypot(x-points[2*k],y-points[2*k+1])<.08,'Moon marker/trail alignment '+k);
 }
 check([...$('labels').children].some(b=>b.textContent==='Moon'&&!b.hidden),'Moon label');
 scrub(0);
 const [x0,y0]=xy();
 $('play').click();
 for(let i=0;i<10;i++)tick();
 const [x,y]=xy();
 check(+$('elapsed').value===600&&Math.hypot(x-x0,y-y0)>.05,'Playback motion');
 pick(x,y);tick(5000);
 check($('title').textContent==='Moon','Moving Moon pick');
 tick();centered('Moon');
 $('play').click();
 const paused=$('clock').textContent;
 tick();check($('clock').textContent===paused,'Pause');
 $('play').click();tick();
 check($('clock').textContent!==paused,'Resume');
 centered('Moon');
 report.textContent+='\nLunar trail, marker, motion and selection PASS';

 edges();scrub(0);
 search('Moon','Moon');search('301','Moon');
 $('minus').click();tick();$('focus').click();tick(5000);
 for(const k of knots){
  scrub(k*step);inspect(moon,k);
  check($('facts').innerText.includes(fmt(separation[k])+' km'),'Moon distance '+k);
 }
 scrub(21600);
 search('499','Mars');inspect(mars,36);
 $('local').click();tick(5000);
 check($('title').textContent==='Solar system'&&+$('elapsed').value===21600,'Overview clock');
 $('play').click();
 for(let i=0;i<10;i++)tick();
 $('play').click();
 $('home').click();tick(5000);inspect(planet,37);
 search('301','Moon');inspect(moon,37);
 await clock.endpoint('Moon');
 scrub(0);tick();
 check(+$('elapsed').value===0&&$('play').textContent.startsWith('Play'),'Scrub pauses');
 report.textContent+='\nMoon tracking, XYZ, shared clock, endpoints and replay PASS';

 scrub(0);
 search('Earth','Earth');
 for(let n=0;n<13;n++)$('minus').click();
 for(let n=0;n<30;n++)tick();
 const arc=trail();
 let length=0;
 for(let i=2;i<arc?.length;i+=2)length+=Math.hypot(arc[i]-arc[i-2],arc[i+1]-arc[i-1]);
 check(arc?.length===290&&length>100&&Math.hypot(arc[0]-w.innerWidth*.604,arc[1]-w.innerHeight*.457)<.08,
  'Earth heliocentric arc, '+length+' px');
 report.textContent+='\nEarth heliocentric arc beyond 2 million km PASS';
 await layout();
 report.textContent=report.textContent.replace('Running…','PASS');
}
// Fixed window sizes in a fresh iframe, on arrival and after live resizes.
async function layout(){
 const failures=[];
 const expect=(ok,message)=>{if(!ok)failures.push(message)};
 const html=await (await fetch('index.html')).text();
 const frame=document.createElement('iframe');
 frame.style.border=0;
 document.body.append(frame);
 let w,d,gl;
 function tick(n=1,ms=100){
  while(n--){w.now+=ms;w.nextFrame(w.now)}
  check(!gl.isContextLost()&&gl.getError()===0,'WebGL error');
 }
 function size([width,height]){frame.style.width=width+'px';frame.style.height=height+'px'}
 async function load(dimensions){
  size(dimensions);
  frame.srcdoc=html.replace('<head>',`<head><script>
   window.now=0;
   performance.now=()=>now;
   window.requestAnimationFrame=callback=>{window.nextFrame=callback};
  </script>`);
  await new Promise(resolve=>frame.onload=resolve);
  w=frame.contentWindow;d=w.document;
  for(let i=0;!w.nextFrame&&i<300;i++)await new Promise(r=>setTimeout(r,50));
  check(w.nextFrame,'Layout startup');
  if(d.body.classList.contains('clean'))d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'c'}));
  check(!d.body.classList.contains('clean'),'Layout controls visible');
  gl=d.getElementById('space').getContext('webgl2');
  tick();
 }
 function resize(dimensions){
  size(dimensions);
  check(w.innerWidth===dimensions[0]&&w.innerHeight===dimensions[1],'Test window size');
  w.dispatchEvent(new w.Event('resize'));
 }
 function go(name){
  [...d.querySelectorAll('nav button')].find(b=>b.textContent===name).click();
  tick(2,5000);
 }
 const box=e=>e.getBoundingClientRect();
 // Center and 3 px inside each edge must hit the control itself.
 function reachable(where){
  for(const e of d.querySelectorAll('#tools button,#play,#elapsed,#date,#now')){
   const r=box(e),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
   const ok=[[x,y],[x,r.top+3],[x,r.bottom-3],[r.left+3,y],[r.right-3,y]].every(p=>e.contains(d.elementFromPoint(...p)));
   expect(ok,'D1 '+e.id+' blocked '+where);
  }
  const overlap=(a,b)=>a.width&&b.width&&a.left<b.right-.5&&b.left<a.right-.5&&a.top<b.bottom-.5&&b.top<a.bottom-.5;
  const tools=box(d.getElementById('tools')),panel=box(d.getElementById('marsPanel'));
  expect(!overlap(tools,panel),'D1 tools/panel overlap '+where);
  for(const e of d.querySelectorAll('#ruler,#facts,#details,#finder,#trips button'))
   expect(!overlap(tools,box(e))&&!overlap(panel,box(e)),'D1 '+(e.id||'trips')+' overlap '+where);
 }
 // Range in body radii from the GPU, not the explorer's own framing code.
 function range(){
  const p=gl.getParameter(gl.CURRENT_PROGRAM);
  return gl.getUniform(p,gl.getUniformLocation(p,'center'))[2];
 }
 function clear(where){
  const mobile=w.innerWidth<=760,z=range();
  const bottom=w.innerHeight*((mobile?.548:.457)+1.13/Math.sqrt(z*z-1));
  const top=box(d.getElementById('marsPanel')).top;
  expect(bottom<=top,'D2 disk '+(bottom-top).toFixed(1)+' px under panel '+where);
 }
 const sizes=[[452,607],[375,667],[360,640],[375,812],[390,664],[768,1024],[1024,768],[1440,900],[1920,1080]];
 for(const dimensions of sizes){
  await load(dimensions);
  const where=dimensions.join('x')+' fresh';
  reachable(where);clear('Earth '+where);
  go('Moon');clear('Moon '+where);
  expect(d.querySelector('#paths path').getAttribute('d').includes('L'),'D3 no lunar trail on arrival '+where);
 }
 for(const name of ['Earth','Moon','Mars']){
  go(name);
  for(const width of [320,360,375,390,430,452,600,700,759,760])for(let height=560;height<=1000;height+=20){
   resize([width,height]);reachable(name+' '+width+'x'+height);
  }
  if(name==='Mars')continue;
  for(const dimensions of sizes){resize(dimensions);tick(30);clear(name+' '+dimensions.join('x')+' resized')}
  // A zoom the user chose survives a resize; refocusing restores framing.
  d.getElementById('plus').click();tick(30);
  const chosen=range();
  resize([375,667]);tick(30);
  expect(Math.abs(range()/chosen-1)<1e-4,'D2 resize overrode chosen zoom '+name);
  d.getElementById('focus').click();tick(2,5000);
  clear(name+' refocused');
 }
 // Short windows, including phones in landscape. Venus has no playback panel.
 // Known limitation, unchanged from SS-02 v1: below 560 px some controls sit
 // under the panel, only at widths to 600 and heights to 400, and the panel
 // hides these shares of Earth and the Moon. Any unlisted height must be clear.
 const phone={320:.72,340:.68,360:.61,375:.56,380:.54,390:.51,400:.46,420:.38,440:.31,460:.24,600:.29,620:.24};
 const middle={320:.57,340:.52,360:.46,375:.41,380:.40,390:.36,400:.33,420:.25,440:.19};
 const wide={320:.38,340:.26,360:.17};
 function short(name,width,height,where){
  const header=box(d.querySelector('header')),blocked=[];
  for(const e of d.querySelectorAll('#tools button,#play,#elapsed,#date,#now')){
   const r=box(e),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
   if(!r.width)continue;
   if(e.closest('#tools'))expect(r.top>=header.bottom&&r.left>=0&&r.right<=width&&r.bottom<=height,'R1 '+e.id+' under header or off screen '+where);
   if(![[x,y],[x,r.top+3],[x,r.bottom-3],[r.left+3,y],[r.right-3,y]].every(p=>e.contains(d.elementFromPoint(...p))))blocked.push(e.id);
  }
  if(width===568&&height===320&&name!=='Venus')expect(blocked.every(id=>id==='home'||id==='plus'),'R1 blocked '+blocked+' '+where);
  else expect(!blocked.length||(width<=600&&height<=400),'R1 blocked '+blocked+' '+where);
  const z=range();
  if(name==='Mars')expect(Math.abs(z*3389.5/Math.max(85000,85000*height/width)-1)<1e-4,'Mars framing '+where);
  if(name!=='Earth'&&name!=='Moon')return;
  const radius=1.13*height/Math.sqrt(z*z-1);
  expect(radius>=.05*height,'R2 disk radius '+radius.toFixed(1)+' px '+where);
  const [cx,cy]=width<=760?[.49*width,.548*height]:[.604*width,.457*height],panel=box(d.getElementById('marsPanel'));
  let hidden=0;
  for(let i=0;i<1000;i++){
   const dy=radius*((i+.5)/500-1);
   if(cy+dy<panel.top||cy+dy>panel.bottom)continue;
   const half=Math.sqrt(radius*radius-dy*dy);
   hidden+=Math.max(0,Math.min(cx+half,panel.right)-Math.max(cx-half,panel.left))/(500*Math.PI*radius);
  }
  const limit=(width<=430?phone:width<=760?middle:wide)[height];
  expect(hidden<=(limit?limit+.006:0),'R2 '+(100*hidden).toFixed(1)+'% of disk hidden '+where);
 }
 for(const [width,height] of [[568,320],[640,360],[667,375],[740,360],[812,375],[844,390],[375,600]]){
  await load([width,height]);
  short('Earth',width,height,`Earth ${width}x${height} fresh`);
 }
 const heights=[375,390];
 for(let height=320;height<=1000;height+=20)heights.push(height);
 for(const name of ['Earth','Moon','Mars','Venus']){
  go(name);
  for(const width of [320,360,375,390,430,452,453,500,568,600,640,667,700,740,759,760,761,812,844])for(const height of heights){
   resize([width,height]);tick(25);
   short(name,width,height,`${name} ${width}x${height}`);
  }
 }
 frame.remove();
 check(!failures.length,failures.length+' layout failures\n'+failures.join('\n'));
 report.textContent+='\nReachable controls, clear disks, resize framing and arrival trail PASS\nShort windows: tools on screen, disk size and v1 limits PASS';
}
run().catch(e=>{report.textContent+='\nFAIL '+e.stack;console.error(e)});
