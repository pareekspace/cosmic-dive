import {fast} from './speed.mjs';
// node moonpick.mjs <temp> <out>; P, DAY. Real mouse: labels beside their moons, picking markers that have moved, in the product on a chosen date.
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
let viaLabel=0;const names=on=>b.run(`{const e=document.getElementById('names');if(e.checked!==${on})e.click()}`);const hit=(x,y)=>b.run(`(e=>e?.id==='space'?'space':e?.closest('#labels button')?.textContent??'other')(document.elementFromPoint(${x},${y}))`);
let labels=0,picks=0,playing=0,worst=0,worstL=0;const pickedNames=new Set,labelled=new Set;
for(const steps of [1,4,8])for(const t of [0,14400,30000,50400,72000]){
 await scrub(0);await go(PN);for(let i=0;i<steps;i++){await b.run("document.getElementById('minus').click()");await b.frames(2)}await b.frames(22);await scrub(t);
 const s=await state(),c=s.cam,D=Math.min(...s.G.filter(g=>Math.hypot(g[0],g[1])<1e-3*g[2]).map(g=>g[2]))*R,[r,u,f]=[0,3,6].map(k=>c.b.slice(k,k+3)),fo=c.f/2;
 const pos=id=>{const o=at(body(id),DAYN*86400+t),z=dot(o,f)+D;return [c.o[0]/2+fo*dot(o,r)/z,(c.h-c.o[1])/2-fo*dot(o,u)/z,z]};
 for(const [id,x,y] of s.rings){const q=pos(id),e=Math.hypot(q[0]-x,q[1]-y);worst=Math.max(worst,e);need(e<.4,`${body(id).name} marker ${t}: ${e}`)}
 for(const [n,x,y,o] of s.labels){const m=grid.tracks.find(q=>q.name===n);if(!m)continue;const q=pos(m.id),e=Math.hypot(x+9-q[0],y-o+13-q[1]);worstL=Math.max(worstL,e);labels++;labelled.add(n);need(e<.4,`${n} label ${t}: ${e}`)}
 // Press one marker that is free of the others and of the controls.
 const free=s.rings.filter(([id,x,y])=>s.rings.every(([j,a,d])=>j===id||Math.hypot(a-x,d-y)>22));
 for(const [id,x,y] of free.sort((a,d)=>pickedNames.has(a[0])-pickedNames.has(d[0]))){const h=await hit(x,y),raw=(picks%3!==2);if(raw){await names(false);await b.frames(2)}const g=await hit(x,y);if(g!=='space'&&g!==body(id).name){await names(true);continue}if(g!=='space')viaLabel++;
  await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1});await b.sleep(120);const got=(await state()).title;need(got===body(id).name,`picked ${got}, wanted ${body(id).name} at ${t}`);picks++;pickedNames.add(id);await names(true);break}
}
// While playing: aim where the marker is in this frame.
for(let i=0;i<6;i++){await names(false);await scrub(8000+i*9000);await go(PN);await b.run(`for(let i=0;i<${P===899?8:4};i++)document.getElementById('minus').click()`);await b.frames(22);await b.run("document.getElementById('play').click()");await b.sleep(700);
 const got=await b.run(`new Promise(r=>requestAnimationFrame(()=>{const c=document.getElementById('space'),R=[...document.querySelectorAll('#paths circle')].filter(x=>x.style.display!=='none').map(x=>[x.dataset.id,+x.getAttribute('cx'),+x.getAttribute('cy')]).filter(([id,x,y],_,a)=>document.elementFromPoint(x,y)===c&&a.every(q=>q[0]===id||Math.hypot(q[1]-x,q[2]-y)>22));if(!R.length)return r(null);const [id,x,y]=R[${i}%R.length];c.setPointerCapture=()=>{};for(const k of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(k,{pointerId:3,clientX:x,clientY:y}));r([+id,document.getElementById('title').textContent,document.getElementById('clock').textContent])}))`);
 await b.run("{const p=document.getElementById('play');if(p.textContent==='Pause')p.click()}");if(got){playing++;need(got[1]===body(got[0]).name,'playing: '+got)}}
need(labels>5&&picks>=5&&playing>1,'too few cases '+[labels,picks,playing]);need(!(await b.run('window.glErrors')),'GL');
say(PN,DATE,`labels ${labels} (${[...labelled].join(', ')}), worst ${worstL.toFixed(3)} px; markers worst ${worst.toFixed(3)} px; picks ${picks}, ${viaLabel} of them on the label (${[...pickedNames].map(i=>body(i).name).join(', ')}); picks while playing ${playing}`);
await names(true);await go(PN);writeFileSync(`${out}/planet-${P}-day${DAYN}.jpg`,await b.shot());for(let i=0;i<3;i++)await b.run("document.getElementById('minus').click()");await b.frames(22);writeFileSync(`${out}/system-${P}-day${DAYN}.jpg`,await b.shot());
say(bad?'RESULT FAIL '+bad:'RESULT PASS');writeFileSync(`${out}/moonpick-${P}-day${DAYN}.txt`,L.join('\n')+'\n');await b.close();process.exit(0);
