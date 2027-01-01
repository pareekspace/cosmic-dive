// node supplement.mjs <temp> <out>: tester's additions, run alone after the suite. Closes gaps in perf.mjs, stress.mjs and slow.mjs.
import {writeFileSync} from 'node:fs';import {start,log} from './app.mjs';
const [T,out]=process.argv.slice(2),{say,need,end}=log(),q=(v,p)=>[...v].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*v.length)-1)],f=v=>v===undefined?'none':v.toFixed(2);
let b;const clean=async what=>{const gl=await b.run('[...S.errors,S.gl.getError()].filter(Boolean)'),x=b.log.filter(l=>!/favicon/.test(l));say(what,'| GL errors',JSON.stringify(gl),'| console',JSON.stringify(x).slice(0,400));need(!gl.length,what+' GL errors');return x};
const move=ms=>b.run(`new Promise(done=>{const c=document.getElementById('space'),P=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x,clientY:y}));c.setPointerCapture=()=>{};let n=0;const t0=performance.now();P('pointerdown',640,400);
 (function step(){n++;P('pointermove',640+150*Math.sin(n/40),400+60*Math.sin(n/55));c.dispatchEvent(new WheelEvent('wheel',{deltaY:40*Math.cos(n/60),cancelable:true}));if(performance.now()-t0<${ms})requestAnimationFrame(step);else{P('pointercancel',0,0);done(1)}})()})`);
// 1. Drag and zoom during playback at all three places and both speeds, and steady views. Three runs.
for(let k=1;k<=3;k++){
 b=await start(T,{gpu:true});await b.sleep(1500);
 const part=async(name,act)=>{await b.run('S.frames=[];S.gpu=[];S.on=true');await act();const r=await b.run('S.on=false,({f:S.frames,g:S.gpu})'),i=r.f.map(x=>x[0]),s=r.f.filter(x=>x[2]).map(x=>x[1]);
  say(`run ${k} ${name}: ${i.length} frames, ${s.length} drawn | interval p95 ${f(q(i,.95))} p99 ${f(q(i,.99))} max ${f(q(i,1))} | script p95 ${f(q(s,.95))} max ${f(q(s,1))} | GPU p95 ${f(q(r.g,.95))} max ${f(q(r.g,1))}`);
  need(i.length>=600,name+' frames');need(q(i,.95)<=20&&q(i,1)<=100,name+' over the limit')};
 for(const [place,go] of [['Earth',()=>b.click('home')],['Saturn',()=>b.find('Saturn')],['stars',()=>b.click('stellar')]]){
  await go();await b.sleep(4900);await part(place+' steady, paused',()=>b.sleep(10800));
  for(const speed of ['600','86400']){await b.set('speed',speed);const d=await b.date();await b.click('play');await part(`${place} drag and zoom x${speed}`,()=>move(10800));await b.click('play');say('  clock',d,'to',await b.date())}
 }
 await clean('run '+k);await b.close();
}
// 2. GL and console errors of the 13-week playback itself (stress.mjs closes that browser unchecked).
b=await start(T);await b.find('Io');await b.sleep(4900);await b.run('S.watch=true');await b.set('speed','86400');await b.click('play');await b.until("document.getElementById('play').textContent.startsWith('Replay')",200000);
say('13 weeks end',await b.date());need(!(await clean('13 weeks')).length,'console in playback');await b.close();
// 3. Console and GL after a missing, truncated and altered week.
for(const kind of ['missing','truncated','altered']){
 b=await start(T,{before:`{const F=window.fetch.bind(window);window.fault='${kind}';window.fetch=async(u,o)=>{if(!fault||!String(u).endsWith('week-01.bin'))return F(u,o);if(fault==='missing')return new Response('',{status:404});const a=new Uint8Array(await (await F(u,o)).arrayBuffer());if(fault==='truncated')return new Response(a.slice(0,a.length>>1));a[5000]^=1;return new Response(a)}}`});
 await b.run('S.watch=true');await b.set('speed','86400');await b.click('play');await b.until("!document.getElementById('status').hidden",20000);await b.run('fault=null');await b.click('play');await b.until("document.getElementById('date').value>='2027-01-06'",8000);
 const x=await clean(kind);need(x.every(l=>/week-01\.bin|No data for 5 Jan/.test(l)),kind+' other console errors');await b.close()}
// 4. How far out does the scale test get? Distance from the ruler, light years. 260 pc = 848 ly.
b=await start(T,{quick:true});await b.find('Phobos');await b.frames(30);await b.run(`new Promise(d=>{let n=125;(function g(){document.getElementById('space').dispatchEvent(new WheelEvent('wheel',{deltaY:130,cancelable:true}));if(--n)requestAnimationFrame(g);else d(1)})()})`);await b.frames(60);
const ly=await b.run("(()=>{const [a,z]=document.getElementById('ruler').children;return parseFloat(a.textContent.replace(/,/g,''))/parseFloat(z.style.width)*innerHeight*1.13})()");say('farthest distance',ly.toFixed(1),'ly, 260 pc is 848.0');need(Math.abs(ly-848)<9,'not at 260 pc');await clean('scale');await b.close();
writeFileSync(out+'/supplement.txt',end());process.exit(0);
