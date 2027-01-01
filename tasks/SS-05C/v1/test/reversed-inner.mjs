// node reversed-inner.mjs <root>: does the loader accept a time-reversed orbit of the Moon, Phobos and Deimos?
import {readFileSync} from 'node:fs';
const r=process.argv[2],M=await import('data:text/javascript;base64,'+readFileSync(r+'/public/mars.js').toString('base64')),math=(await WebAssembly.instantiate(readFileSync(r+'/public/sky.wasm'),{})).instance.exports;
for(const f of ['earth.json','mars.json']){const g=JSON.parse(readFileSync(`${r}/public/${f}`));g.tracks.forEach((t,i)=>{const c=structuredClone(g),x=c.tracks[i];x.states=x.states.reverse().map(q=>q.map((v,k)=>k<3?v:-v));let ok='accepted';try{M.systemSampler(math,c)}catch(e){ok='refused: '+e.message}console.log(t.name,'reversed orbit, consistent',ok)})}
