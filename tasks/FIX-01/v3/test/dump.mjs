// dump.mjs <root> <out.json>: what the production engine gives at chosen times (loaded through openEphemeris).
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const [root,out]=process.argv.slice(2),pub=root+'/public/',imp=f=>import(pathToFileURL(pub+f).href+'?v=week1');
const {openEphemeris,unpack,weekSampler,weekOf}=await imp('ephemeris.js'),{position,WEEK}=await imp('mars.js');
const {instance:{exports:math}}=await WebAssembly.instantiate(fs.readFileSync(pub+'sky.wasm'),{});
const read=async f=>new Uint8Array(fs.readFileSync(pub+f));
const e=await openEphemeris(math,{read}),m=e.manifest,D=7862400,ids=m.bodies.map(b=>b.id);
let x=987654321;const rnd=()=>(x=(x*48271)%2147483647)/2147483647;
const T={rel:Array.from({length:299},(_,i)=>13080+i*26340),sun:Array.from({length:299},(_,i)=>i*26340),axes:Array.from({length:144},(_,i)=>i*54660),
 seed:Array.from({length:400},()=>rnd()*D).sort((a,b)=>a-b).concat([0,D])};
const weeks=await Promise.all(m.weeks.map(async(w,i)=>{const u=unpack(m,i,await read('ephemeris/'+w.file));weekSampler(math,u);return u}));
const R={T,rel:{},sunp:{},ori:{},relknots:{}};
for(const id of ids)R.rel[id]=T.rel.map(t=>{const w=weekOf(t),k=weeks[w].tracks.find(b=>b.id===id);return [...position(math,k.states,k.step,t-w*WEEK)]});
for(const set of ['sun','axes','seed'])for(const t of T[set]){
 await e.load(t);const s=e.sample(t);
 if(set!=='axes')for(const id of ids)((R.sunp[set]??={})[id]??=[]).push([...s.positions.get(id)]);
 for(const [id,o] of s.orientations)((R.ori[set]??={})[id]??=[]).push([...o]);
}
fs.writeFileSync(out,JSON.stringify(R));console.log('times',Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v.length])),'bodies',ids.length,'turning',Object.keys(R.ori.seed).length);
