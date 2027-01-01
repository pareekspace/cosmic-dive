// Science check, step 2: ask the shipped modules and sky.wasm. Usage: node sample.mjs PUBLIC PLAN.json OUT.json
// The loader reads the served files from disk; everything else is the shipped code, unchanged.
import {readFileSync,writeFileSync} from 'node:fs';import {pathToFileURL} from 'node:url';
const [,,pub,plan,out]=process.argv,at=f=>pathToFileURL(pub+'/'+f).href;
const {openEphemeris,weekSampler,unpack,createClock,COVERAGE}=await import(at('ephemeris.js'));
const time=await import(at('time.js'));
const {instance}=await WebAssembly.instantiate(readFileSync(pub+'/sky.wasm'),{});const math=instance.exports;
const read=async f=>new Uint8Array(readFileSync(pub+'/'+f));
const E=await openEphemeris(math,{read}),P=JSON.parse(readFileSync(plan)),D=E.duration,W=604800;
const cache=new Map();
async function at_(t){if(!cache.has(t)){if(!E.ready(t))await E.load(t);const s=E.sample(t);cache.set(t,s)}return cache.get(t)}
// Epochs in time order, so that weeks load once.
for(const t of [...new Set([...P.cases,...P.axes,...P.spice].map(c=>c.t))].sort((a,b)=>a-b))await at_(t);
const center=Object.fromEntries(E.manifest.bodies.map(b=>[b.id,b.center]));
// The viewer adds a moon's offset to its planet, so the parent-relative position is asked from positionSampler's own primitive.
const {position}=await import(at('mars.js'));
const weeks=E.manifest.weeks.map((w,i)=>unpack(E.manifest,i,new Uint8Array(readFileSync(pub+'/ephemeris/'+w.file))));
const vel=(s,h,t)=>{const n=s.length/6-1,i=Math.min(Math.floor(t/h),n-1),u=t/h-i,a=6*i,b=a+6;return [0,1,2].map(k=>6*u*(1-u)*(s[b+k]-s[a+k])/h+(1-4*u+3*u*u)*s[a+3+k]+(3*u*u-2*u)*s[b+3+k])};
const res={cases:[],axes:[],spice:[],checks:{}};
for(const c of P.cases){
 const i=Math.min(Math.floor(c.t/W),12),tr=weeks[i].tracks.find(t=>t.id===c.id),s=c.t-i*W;
 const pos=c.kind==='sun'||center[c.id]===10?[...cache.get(c.t).positions.get(c.id)]:position(math,tr.states,tr.step,s);
 const r={pos,vel:c.kind==='sun'?null:vel(tr.states,tr.step,s)};
 if(c.kind==='seam'&&c.t>0&&c.t<D){const p=weeks[i-1].tracks.find(t=>t.id===c.id);r.before=position(math,p.states,p.step,W);r.beforeSampler=[...weekSampler(math,weeks[i-1]).sample(c.t).positions.get(c.id)];r.sampler=[...weekSampler(math,weeks[i]).sample(c.t).positions.get(c.id)];
  const q=weekSampler(math,weeks[i-1]).sample(c.t).orientations.get(c.id),n=weekSampler(math,weeks[i]).sample(c.t).orientations.get(c.id);if(n)r.turn=Math.max(...n.map((v,k)=>Math.abs(v-q[k])))}
 res.cases.push(r)}
for(const k of ['axes','spice'])for(const c of P[k])res[k].push(cache.get(c.t).orientations.get(c.id));
const refuse=async f=>{try{await f();return 'ACCEPTED'}catch(e){return e.name+': '+e.message}};
const bad=[-1e-6,-1,-86400,D+1e-6,D+1,D+86400,NaN,Infinity,-Infinity,'0',null,undefined];
await E.load(0);res.checks.sample={};res.checks.load={};res.checks.week={};
for(const t of bad){res.checks.sample[String(t)+' '+typeof t]=await refuse(()=>E.sample(t));res.checks.load[String(t)+' '+typeof t]=await refuse(()=>E.load(t));
 if(typeof t==='number')res.checks.week[t]=await refuse(()=>weekSampler(math,weeks[t>0?12:0]).sample(t))}
let moved=[];const clock=createClock(E,{moved:t=>moved.push(t)});
res.checks.clock={before:await refuse(()=>clock.seek(-1)),after:await refuse(()=>clock.seek(D+1)),moved:moved.length};
await clock.seek(D-5);clock.play(true);clock.advance(1e6);await new Promise(r=>setTimeout(r,300));res.checks.clock.end=[clock.seconds===D,clock.playing];
res.checks.text={COVERAGE,start:time.textUTC(0),end:time.textUTC(D),offset:time.TDB_UTC};
const eps=[0,D];for(const t of eps){await E.load(t);res.checks['bodies at '+t]=[E.sample(t).positions.size,E.sample(t).orientations.size]}
// Gaia rows chosen by gaia.py come through the same WASM export.
if(P.gaia)res.gaia=P.gaia.map(([ra,dec,plx])=>[0,1,2].map(k=>math.sky_xyz(ra,dec,plx,k)));
writeFileSync(out,JSON.stringify(res));console.log('sampled',res.cases.length,res.axes.length,res.spice.length,'gaia',res.gaia?.length);
