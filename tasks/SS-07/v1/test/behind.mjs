import {fast} from './speed.mjs';
// node behind.mjs <temp> <out>; P, DAY. Markers behind the planet, all day every 10 minutes, with the camera read from the GPU and positions from raw rows.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';import {P,PN,grid,at,body,DATE,DAYN} from './sys.mjs';
const [T,out]=process.argv.slice(2),L=[];let bad=0;const say=(...x)=>{L.push(x.join(' '));console.log(...x)},need=(ok,m)=>{if(!ok){bad++;say('FAIL',m)}return ok};
const b=await open({scale:2,width:1440,height:900,dir:T});await b.send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:2,mobile:false});
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`const g0=HTMLCanvasElement.prototype.getContext;window.G=[];HTMLCanvasElement.prototype.getContext=function(...a){const c=g0.apply(this,a);if(c&&a[0]==='webgl2'&&!c.seen){c.seen=1;const f=c.drawArrays.bind(c);c.drawArrays=(...v)=>{const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'basis');if(l)window.cam={b:[...c.getUniform(p,l)],f:c.getUniform(p,c.getUniformLocation(p,'focal')),o:[...c.getUniform(p,c.getUniformLocation(p,'origin'))],h:c.drawingBufferHeight};const m=c.getUniformLocation(p,'center');if(m)G.push([...c.getUniform(p,m)]);f(...v);const e=c.getError();if(e)(window.glErrors??=[]).push(e)}}return c};`});
await fast(b);await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});for(let i=0;i<300&&!(await b.run("document.getElementById('status')?.hidden").catch(()=>false));i++)await b.sleep(60);
const go=async q=>{await b.run(`{const s=document.getElementById('search');s.value='${q}';s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click()}`);await b.frames(22)};
const R={599:69911,699:58232,799:25362,899:24622}[P];
await b.run(`{const e=document.getElementById('date');e.value='${DATE}';e.dispatchEvent(new Event('change'))}`);await b.sleep(900);need(await b.run("document.getElementById('date').value")===DATE,'date');
const scrub=async t=>{await b.run(`{G.length=0;const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'))}`);await b.frames(2)};
const state=()=>b.run(`(()=>{const v=[...document.querySelectorAll('#labels button')].filter(x=>!x.hidden).map(x=>[x.textContent,parseFloat(x.style.left),parseFloat(x.style.top),parseFloat(x.style.getPropertyValue('--offset'))]);return {title:document.getElementById('title').textContent,labels:v,rings:[...document.querySelectorAll('#paths circle')].filter(r=>r.style.display!=='none').map(r=>[+r.dataset.id,+r.getAttribute('cx'),+r.getAttribute('cy')]),cam,G:G.slice(-60)}})()`);
const dot=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2];
const names=on=>b.run(`{const e=document.getElementById('names');if(e.checked!==${on})e.click()}`);
let hid=0,shown=0,skip=0,picks=0;const per={},wrong=[];await names(false);
for(const target of grid.tracks.slice(0,P===899?1:3)){
 await scrub(43200);await go(PN);for(let i=0;i<4;i++)await b.run("document.getElementById('minus').click()");await b.frames(22);
 const o=at(body(target.id),DAYN*86400+43200),n=Math.hypot(o[0],o[1],o[2]),v=[0,1,2].map(k=>o[k]/n),c0=(await state()).cam.b.slice(6),w0=Math.atan2(v[1],v[0])-Math.atan2(c0[1],c0[0]),yaw=Math.atan2(Math.sin(w0),Math.cos(w0)),pitch=Math.asin(v[2])-Math.asin(c0[2]);
 await b.run(`{const c=document.getElementById('space');c.setPointerCapture=()=>{};const e=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:600+x,clientY:300+y}));e('pointerdown',0,0);e('pointermove',${-yaw/.005},${-pitch/.005});e('pointerup',${-yaw/.005},${-pitch/.005})}`);await b.frames(22);
 for(let t=0;t<86400;t+=600){await b.run(`{G.length=0;const e=document.getElementById('elapsed');e.value=${t};e.dispatchEvent(new Event('input'))}`);await b.frames(2);const s=await state(),c=s.cam,D=Math.min(...s.G.filter(g=>Math.hypot(g[0],g[1])<1e-3*g[2]).map(g=>g[2]))*R,[r,u,f]=[0,3,6].map(k=>c.b.slice(k,k+3)),fo=c.f/2,cx=c.o[0]/2,cy=(c.h-c.o[1])/2,disk=fo*R/Math.sqrt(D*D-R*R);
  const P2=grid.tracks.map(m=>{const o=at(body(m.id),DAYN*86400+t),z=dot(o,f)+D;return {m,x:cx+fo*dot(o,r)/z,y:cy-fo*dot(o,u)/z,z,r:Math.cbrt(m.axesKm.reduce((a,q)=>a*q))*fo/Math.abs(z)}});
  for(const q of P2){const on=Math.hypot(q.x-cx,q.y-cy),ring=s.rings.find(a=>a[0]===q.m.id);if(q.z<=0||Math.abs(on-disk)<1||q.r>5.5||P2.some(a=>a!==q&&a.z<q.z&&a.z>0&&Math.hypot(a.x-q.x,a.y-q.y)<a.r+1)){skip++;continue}
   if(on<disk&&q.z>D){hid++;per[q.m.name]=(per[q.m.name]??0)+1;if(ring)wrong.push([q.m.name,t,'shown behind']);
    if(picks<8&&hid%7===1&&!s.rings.some(a=>Math.hypot(a[1]-q.x,a[2]-q.y)<14)&&await b.run(`document.elementFromPoint(${q.x},${q.y})?.id==='space'`)){await b.mouse('mousePressed',q.x,q.y,{button:'left',clickCount:1});await b.mouse('mouseReleased',q.x,q.y,{button:'left',clickCount:1});await b.sleep(120);const g=await b.run("document.getElementById('modal').open&&document.querySelector('#content h2').textContent");await b.run("document.getElementById('modal').close()");picks++;if(g!==PN)wrong.push([q.m.name,t,'picked through',g])}}
   else{shown++;if(!ring||Math.hypot(ring[1]-q.x,ring[2]-q.y)>.4)wrong.push([q.m.name,t,ring?'off':'missing'])}}
  if(t===43200)writeFileSync(`${out}/behind-${P}-day${DAYN}.jpg`,await b.shot())}
}
need(hid>5&&picks>0,'too few cases');need(!wrong.length,JSON.stringify(wrong.slice(0,6)));need(!(await b.run('window.glErrors')),'GL');
say(PN,DATE,`hidden behind the planet ${hid} ${JSON.stringify(per)}, shown elsewhere ${shown}, skipped ${skip}, picks through the disk ${picks}, disagreements ${wrong.length}`);say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(`${out}/behind-${P}-day${DAYN}.txt`,L.join('\n')+'\n');await b.close();process.exit(0);
