// dayone.mjs <candidate root> <baseline root>: first day, production samplers of both, at 1,000 times.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const [C,B]=process.argv.slice(2),js=(r,f)=>JSON.parse(fs.readFileSync(r+'/public/'+f)),imp=(r,f)=>import(pathToFileURL(r+'/public/'+f).href+'?v=week1'),W=async r=>(await WebAssembly.instantiate(fs.readFileSync(r+'/public/sky.wasm'),{})).instance.exports;
const n=await imp(C,'ephemeris.js'),e=await n.openEphemeris(await W(C),{read:async f=>new Uint8Array(fs.readFileSync(C+'/public/'+f))});await e.load(0);
const m=await imp(B,'mars.js'),o=await imp(B,'orientation.js'),w=await W(B);console.log('baseline exports',Object.keys(m).join(),'|',Object.keys(o).join());
const snap=js(B,'horizons.json').bodies,sys=[m.systemSampler(w,js(B,'earth.json')),m.systemSampler(w,js(B,'mars.json')),...m.planetSystems(w,js(B,'planets.json'),snap,m.satelliteFiles.map(f=>js(B,f)))];
const os=o.orientationSampler(w,js(B,'orientation.json'),...(o.orientationSampler.length>2?[m.satelliteFiles.map(f=>js(B,f))]:[])),old=os.sample?os:{sample:os};
const P={},A={};for(let i=0;i<1000;i++){const t=i*86400/999,s=e.sample(t);for(const S of sys)for(const [id,v] of S.sample(t))P[id]=Math.max(P[id]??0,1e6*Math.hypot(...v.map((x,k)=>x-s.positions.get(id)[k])));
 for(const [id,v] of old.sample(t))A[id]=Math.max(A[id]??0,2*Math.asin(Math.hypot(...v.map((x,k)=>x-s.orientations.get(id)[k]))/Math.sqrt(8))*648000/Math.PI)}
console.log('position difference mm',JSON.stringify(Object.fromEntries(Object.entries(P).map(([k,v])=>[k,+v.toPrecision(3)]))));console.log('rotation difference arcsec',JSON.stringify(Object.fromEntries(Object.entries(A).map(([k,v])=>[k,+v.toPrecision(3)]))));
