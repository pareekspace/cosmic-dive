// Node (V8) only: NOT browser FPS. Usage: node --expose-gc tasks/SS-06A/bench.mjs CACHE_DIR
// Real 601 rows fill every position track (size and arithmetic, not positions, are being tested);
// quaternions are synthetic uniform spins. Uses the real public/sky.wasm.
import {readFileSync} from 'node:fs';import {gzipSync,gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';
const {instance:{exports:m}}=await WebAssembly.instantiate(readFileSync('public/sky.wasm'),{});
const POS={600:17,1200:3,1800:9},ORI={600:2,1800:2,3600:24};
const src=JSON.parse(readFileSync(process.argv[2]+'/dense-601-10m.json')).result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map(l=>l.split(',').slice(2,8).map(Number));
const MB=x=>(x/1e6).toFixed(3),tracks=[];
for(const [s,n] of Object.entries(POS))for(let i=0;i<n;i++)tracks.push({w:6,step:+s});
for(const [s,n] of Object.entries(ORI))for(let i=0;i<n;i++)tracks.push({w:4,step:+s,rate:1+i*.3});
tracks.forEach((t,i)=>t.id=i);
function values(t,days,start=0){
 const n=days*86400/t.step+1,a=[];                       // both seam knots stored in both chunks
 for(let i=0;i<n;i++){const s=(start*86400+i*t.step);
  if(t.w===6)a.push(...src[(s/600+t.id*1777)%52560])  // distinct dates per track, so gzip cannot reuse them
  else{const h=s/86400*t.rate*Math.PI,c=Math.cos(.4),d=Math.sin(.4);a.push(d*Math.cos(h),d*Math.sin(h),c*Math.sin(h),c*Math.cos(h))}}
 return a;
}
const med=(f,n)=>{const r=[];for(let i=0;i<n;i++){const t=performance.now();f();r.push(performance.now()-t)}r.sort((a,b)=>a-b);return `median ${r[n>>1].toFixed(3)} p95 ${r[Math.floor(n*.95)].toFixed(3)} max ${r[n-1].toFixed(3)} ms`};
let week;
for(const days of [1,7,28]){
 const v=tracks.map(t=>values(t,days,30)),bin=new Float64Array(v.flat()),buf=Buffer.from(bin.buffer),js=Buffer.from(JSON.stringify(v));
 console.log(`${days} d chunk: binary ${MB(buf.length)} MB gzip ${MB(gzipSync(buf).length)} | JSON ${MB(js.length)} gzip ${MB(gzipSync(js).length)} | files/yr ${Math.ceil(365/days)}`);
 console.log('  JSON.parse',med(()=>JSON.parse(js),15),'| sha256+finite scan',med(()=>{createHash('sha256').update(buf).digest();const a=new Float64Array(buf.buffer,buf.byteOffset,buf.length/8);for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i]))throw 0},15));
 if(days===7)week=bin;
}
const total=tracks.reduce((s,t)=>s+(365*86400/t.step+1)*t.w*8,0);
console.log('year: positions',MB(tracks.filter(t=>t.w===6).reduce((s,t)=>s+(365*86400/t.step+1)*48,0)),'orientation',MB(tracks.filter(t=>t.w===4).reduce((s,t)=>s+(365*86400/t.step+1)*32,0)),'total',MB(total),'MB; uniform 600 s would be',MB(52561*(29*48+28*32)));
let o=0;for(const t of tracks){t.o=o;t.n=7*86400/t.step+1;o+=t.n*t.w}
function frame(a,sec){let x=0;
 for(const t of tracks){const i=Math.min(Math.floor(sec/t.step),t.n-2),q=sec/t.step-i,u=1-q,A=t.o+i*t.w,B=A+t.w;
  if(t.w===6)for(let k=0;k<3;k++)x+=a[A+k]+m.sky_relative(a[B+k],a[A+k+3],a[B+k+3],a[A+k],0,0,q*q*(1+2*u),t.step*q*u*u,-t.step*q*q*u);
  else for(let k=0;k<9;k++)x+=m.sky_orientation(a[A],a[A+1],a[A+2],a[A+3],a[B],a[B+1],a[B+2],a[B+3],q,k);}
 return x}
for(let i=0;i<3000;i++)frame(week,i*200.5);
for(let r=0;r<5;r++){const t=performance.now();for(let i=0;i<5000;i++)frame(week,(i*7919.37)%604800);console.log(`run ${r+1}: 29 positions + 28 matrices, random seek: ${((performance.now()-t)/5).toFixed(1)} microseconds/frame`)}
console.log('single frames',med(()=>frame(week,Math.random()*604800),20000));
globalThis.gc?.();const h0=process.memoryUsage();const keep=[1,2,3].map(()=>new Float64Array(week));globalThis.gc?.();const h1=process.memoryUsage();
console.log('3 weekly chunks: heap +',MB(h1.heapUsed-h0.heapUsed),'arrayBuffers +',MB(h1.arrayBuffers-h0.arrayBuffers),'MB',keep.length);
const js=JSON.stringify(tracks.map(t=>values(t,7)));globalThis.gc?.();const h2=process.memoryUsage().heapUsed,p=JSON.parse(js);globalThis.gc?.();console.log('1 weekly chunk as parsed JSON arrays: heap +',MB(process.memoryUsage().heapUsed-h2),'MB',p.length);
