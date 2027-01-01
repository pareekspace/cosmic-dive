// Local HTTP load, verify and seam check in Node. NOT browser timing. Usage: node tasks/SS-06A/load.mjs CACHE_DIR EMPTY_DIR
import {readFileSync,writeFileSync} from 'node:fs';import {spawn} from 'node:child_process';import {position} from '../../public/mars.js';
const [,,H,D]=process.argv,{instance:{exports:m}}=await WebAssembly.instantiate(readFileSync('public/sky.wasm'),{});
const rows=JSON.parse(readFileSync(H+'/dense-601-10m.json')).result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map(l=>l.split(',').slice(2,8).map(Number));
// Seam: week 0 at its end against week 1 at its start, both storing the shared knot.
let worst=0,exact=0;for(let w=0;w<51;w++){const a=rows.slice(w*1008,(w+1)*1008+1),b=rows.slice((w+1)*1008,(w+2)*1008+1),e=position(m,a,600,604800),s=position(m,b,600,0);
 const d=Math.hypot(...e.map((v,k)=>v-s[k]));worst=Math.max(worst,d);if(s.every((v,k)=>v===b[0][k]))exact++}
console.log('601 seams: later chunk exact at',exact,'of 51; earlier chunk differs by at most',worst*1e6,'mm');
const f=new Float64Array(157220);for(let i=0;i<f.length;i++)f[i]=rows[i%52000][i%6];
writeFileSync(D+'/week.bin',new Uint8Array(f.buffer));
const srv=spawn('python3',['-m','http.server','8791','--bind','127.0.0.1','--directory',D],{stdio:'ignore'});
try{
 let ok;for(let i=0;i<50&&!ok;i++){await new Promise(r=>setTimeout(r,100));ok=await fetch('http://127.0.0.1:8791/week.bin').then(r=>r.ok,()=>0)}
 const hex=async b=>Buffer.from(await crypto.subtle.digest('SHA-256',b)).toString('hex'),good=await hex(f.buffer);
 for(let r=0;r<3;r++){const T=[];for(let i=0;i<60;i++){const t=performance.now(),b=await(await fetch('http://127.0.0.1:8791/week.bin?'+i,{cache:'no-store'})).arrayBuffer();
  if(b.byteLength!==f.byteLength||await hex(b)!==good||!new Float64Array(b).every(Number.isFinite))throw 0;T.push(performance.now()-t)}
  T.sort((a,b)=>a-b);console.log(`run ${r+1}: fetch+hash+scan of ${f.byteLength} bytes: median ${T[30].toFixed(1)} p95 ${T[57].toFixed(1)} max ${T[59].toFixed(1)} ms`)}
 const bad=new Uint8Array(f.buffer.slice(0));bad[99999]^=1;console.log('one flipped bit detected:',await hex(bad)!==good,'| still finite:',new Float64Array(bad.buffer).every(Number.isFinite));
}finally{srv.kill()}
