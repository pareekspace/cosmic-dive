// node perf.mjs <temp> <out> <run>: frame intervals, script and GPU time per drawn frame. Run it alone.
import {writeFileSync} from 'node:fs';import {execSync} from 'node:child_process';import {start,log} from './app.mjs';
const [T,out,k]=process.argv.slice(2),{say,need,end}=log(),q=(v,p)=>[...v].sort((a,b)=>a-b)[Math.max(0,Math.ceil(p*v.length)-1)];
const b=await start(T,{gpu:true});say('run',k,await b.run('navigator.userAgent'),'1280x800 at 2x, GPU timer',await b.run('!!S.timer'));await b.sleep(1500);
const raw={};
async function part(name,act){await b.run('S.frames=[];S.gpu=[];S.on=true');await act();const r=await b.run('S.on=false,({f:S.frames,g:S.gpu})');raw[name]=r;
 const i=r.f.map(x=>x[0]),drawn=r.f.filter(x=>x[2]),s=drawn.map(x=>x[1]),f=v=>v.toFixed(2);
 need(i.length>=600&&drawn.length>=.5*i.length,`${name}: only ${i.length} frames, ${drawn.length} drawn`);
 say(`${name}: ${i.length} frames, ${drawn.length} drawn | interval ms p50 ${f(q(i,.5))} p95 ${f(q(i,.95))} p99 ${f(q(i,.99))} max ${f(q(i,1))} | script ms p50 ${f(q(s,.5))} p95 ${f(q(s,.95))} max ${f(q(s,1))} | GPU ms n ${r.g.length} p50 ${f(q(r.g,.5)??NaN)} p95 ${f(q(r.g,.95)??NaN)} max ${f(q(r.g,1)??NaN)}`);
 need(q(i,.95)<=20,name+' interval p95 over 20 ms');need(q(i,1)<=100,name+' interval over 100 ms')}
// Drag in a circle and zoom in and out, one step per frame.
const move=ms=>b.run(`new Promise(done=>{const c=document.getElementById('space'),P=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x,clientY:y}));c.setPointerCapture=()=>{};let n=0;const t0=performance.now();P('pointerdown',640,400);
 (function step(){n++;P('pointermove',640+150*Math.sin(n/40),400+60*Math.sin(n/55));c.dispatchEvent(new WheelEvent('wheel',{deltaY:40*Math.cos(n/60),cancelable:true}));if(performance.now()-t0<${ms})requestAnimationFrame(step);else{P('pointercancel',0,0);done(1)}})()})`);
const fly=async f=>{await f();await b.sleep(4700)};
await part('flights',async()=>{for(let i=0;i<2;i++){await fly(()=>b.click('local'));await fly(()=>b.click('stellar'));await fly(()=>b.find('Proxima Centauri'));await fly(()=>b.click('home'))}});
await part('drag and zoom, Earth',()=>move(10800));
await fly(()=>b.find('Saturn'));await part('drag and zoom, Saturn',()=>move(10800));
await fly(()=>b.click('stellar'));await part('drag and zoom, stars',()=>move(10800));
await fly(()=>b.find('Saturn'));await b.set('speed','600');await b.click('play');await part('playback x600, Saturn, with drag',()=>move(10800));await b.click('play');
await b.set('speed','86400');await b.click('play');const d0=await b.date();await part('playback x86400 across seams, Saturn',()=>b.sleep(16500));const d1=await b.date();await b.click('play');
say('played',d0,'to',d1);need((Date.parse(d1.slice(0,10))-Date.parse(d0.slice(0,10)))/864e5>=14,'fewer than two seams');
const heap=await b.run('performance.memory.usedJSHeapSize');say('JS heap bytes',heap);need(heap<150e6,'heap');
// Resident memory by process type, macOS. Shared pages are counted in each: do not add them up.
const rss={};for(const l of execSync('ps -axo rss=,command=',{maxBuffer:1e8}).toString().split('\n'))if(l.includes('--user-data-dir='+T+'/profile-')){const k=l.match(/--type=([\w-]+)/)?.[1]??'browser';rss[k]=Math.round((rss[k]??0)+parseInt(l)/1024)}
say('process memory, MiB (recorded, no limit)',JSON.stringify(rss));
need(!(await b.run('S.gl.getError()')),'GL error');writeFileSync(`${out}/perf-${k}.txt`,end());writeFileSync(`${out}/perf-${k}.json`,JSON.stringify(raw));await b.close();process.exit(0);
