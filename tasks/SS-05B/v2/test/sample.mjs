// node sample.mjs <root> <baseline> <out.json>: production sampler + real sky.wasm dump, baseline identity, negative tests.
import {readFileSync,writeFileSync} from 'node:fs';
const [root,base,out]=process.argv.slice(2);
const mod=async(r,f)=>import('data:text/javascript;base64,'+Buffer.from(readFileSync(`${r}/public/${f}`,'utf8')+'\n//'+r).toString('base64'));
const J=(r,f)=>JSON.parse(readFileSync(`${r}/public/${f}`));
const wasm=async r=>(await WebAssembly.instantiate(readFileSync(r+'/public/sky.wasm'),{})).instance.exports;
let seed=20261231;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function load(r,withMoons){
 const M=await mod(r,'mars.js'),O=await mod(r,'orientation.js'),math=await wasm(r),snap=J(r,'horizons.json');
 const systems=['mars.json','earth.json'].map(f=>{const g=J(r,f);return {...M.systemSampler(math,g),planet:g.planet,tracks:g.tracks}});
 const moons=withMoons?M.satelliteFiles.map(f=>J(r,f)):undefined;
 systems.push(...M.planetSystems(math,J(r,'planets.json'),snap.bodies,moons));
 return {M,O,math,snap,systems,moons,orient:moons?O.orientationSampler(math,J(r,'orientation.json'),moons):O.orientationSampler(math,J(r,'orientation.json'))};
}
const N=await load(root,true),B=await load(base,true);
// 1. dump
const jup=N.systems.find(s=>s.planet.id===699),times=[];for(let t=0;t<=86400;t+=60)times.push(t);
const extra=Array.from({length:5000},()=>rnd()*86400);
const dump={times,extra,rel:{},sun:{},mat:{},matExtra:{}};
for(const tr of jup.tracks){dump.rel[tr.id]=times.map(t=>[...N.M.position(N.math,tr.states,600,t)]);dump.sun[tr.id]=times.map(t=>[...jup.sample(t).get(tr.id)]);
 dump.mat[tr.id]=times.map(t=>[...N.orient.sample(t).get(tr.id)]);dump.matExtra[tr.id]=extra.map(t=>[...N.orient.sample(t).get(tr.id)])}
dump.parent=times.map(t=>[...jup.sample(t).get(699)]);
writeFileSync(out,JSON.stringify(dump));
// 2. baseline identity
let n=0,diff=0;const ids=new Set(),oids=new Set();
for(const t of [...times,...extra,1e-9,86399.999999999]){
 B.systems.forEach((s,i)=>{const a=s.sample(t),b=N.systems[i].sample(t);for(const [id,v] of a){ids.add(id);const w=b.get(id);n++;if(!w||v.length!==w.length||v.some((x,k)=>!Object.is(x,w[k])))diff++}});
 const a=B.orient.sample(t),b=N.orient.sample(t);for(const [id,m] of a){oids.add(id);n++;const w=b.get(id);if(!w||m.some((x,k)=>!Object.is(x,w[k])))diff++}}
console.log(`baseline identity: ${n} vectors and matrices at ${times.length+extra.length+2} times, positions ${[...ids].join()}, orientations ${[...oids].join()}; differing ${diff}`);
console.log('unrotated in candidate:',[401,402,10].map(i=>i+':'+N.orient.sample(0).has(i)).join(' '),'; new ids:',[...N.systems.flatMap(s=>[s.planet.id,...s.tracks.map(t=>t.id)])].filter(i=>!ids.has(i)).join());
// 3. negative
const {M,O,math,snap}=N,planets=J(root,'planets.json'),orientation=J(root,'orientation.json');let cases=0;const bad=[];
const refuse=(name,f,type=Error)=>{cases++;try{f()}catch(e){if(!(e instanceof type))bad.push(name+' threw '+e);return}bad.push('ACCEPTED '+name)};
// The viewer starts only if BOTH readers accept, so a fault must be refused by at least one; the reader is recorded.
const viewer=g=>{M.planetSystems(math,planets,snap.bodies,g);O.orientationSampler(math,orientation,g)};
const mut=(name,f)=>refuse(name,()=>{const g=structuredClone(N.moons);f(g[1],g[1].tracks,g);viewer(g)});
const mapS=(t,f)=>{t.states=t.states.map(f)};
viewer(structuredClone(N.moons));
refuse('null files',()=>viewer(null));refuse('empty list',()=>viewer([]));refuse('undefined entry',()=>viewer([undefined]));refuse('duplicated file',()=>viewer([N.moons[1],N.moons[1]]));
for(const [k,f] of Object.entries({units_m:g=>g.units='m, m/s',units_missing:g=>delete g.units,frame:g=>g.frame='B1950',parent:g=>g.parent=6,parentName:g=>g.parentName='Saturn Barycenter',time_UT:g=>g.time='UT seconds from epoch',epoch:g=>g.epochJD_TDB=2461402.5,step_300:g=>g.step=300,step_text:g=>g.step='600',correction:g=>g.correction='LT+S',signature:g=>delete g.signature,no_tracks:g=>g.tracks=null}))mut('file '+k,f);
refuse('Saturn file missing',()=>viewer([N.moons[0]]));refuse('Jupiter file missing',()=>viewer([N.moons[1]]));mut('files exchanged parents',(g,t,a)=>[a[0].parent,a[1].parent]=[a[1].parent,a[0].parent]);mut('moon of the other planet',(g,t,a)=>t[1]=a[0].tracks[1]);
const names=N.moons[1].tracks.map(t=>t.name);
names.forEach((nm,i)=>{
 mut(nm+' missing',(g,t)=>t.splice(i,1));mut(nm+' null',(g,t)=>t[i]=null);
 for(let j=0;j<i;j++){mut(`${nm}/${names[j]} states swapped`,(g,t)=>[t[i].states,t[j].states]=[t[j].states,t[i].states]);
  mut(`${nm}/${names[j]} ids swapped`,(g,t)=>[t[i].id,t[j].id]=[t[j].id,t[i].id]);
  mut(`${nm}/${names[j]} ids and names swapped`,(g,t)=>{[t[i].id,t[j].id]=[t[j].id,t[i].id];[t[i].name,t[j].name]=[t[j].name,t[i].name]});
  mut(`${nm}/${names[j]} orientation swapped`,(g,t)=>[t[i].orientation,t[j].orientation]=[t[j].orientation,t[i].orientation])}
 for(const c of [6,10,0,599,'699',undefined])mut(nm+' center '+c,(g,t)=>t[i].center=c);
 mut(nm+' Sun-centered states',(g,t)=>mapS(t[i],(r,k)=>r.map((v,a)=>v+planets.planets.find(p=>p.id===699).states[k][a])));
 for(const s of ['sat427l','SAT441L','jup365_merged','DE441',undefined]){mut(nm+' target solution '+s,(g,t)=>t[i].targetSolution=s);mut(nm+' center solution '+s,(g,t)=>t[i].centerSolution=s)}
 mut(nm+' truncated end',(g,t)=>t[i].states.pop());mut(nm+' truncated start',(g,t)=>t[i].states.shift());mut(nm+' half',(g,t)=>t[i].states.length=72);mut(nm+' empty',(g,t)=>t[i].states=[]);
 mut(nm+' shifted one step, end repeated',(g,t)=>{t[i].states.shift();t[i].states.push(t[i].states.at(-1))});mut(nm+' row gap',(g,t)=>{t[i].states.splice(70,1);t[i].states.push(t[i].states.at(-1))});
 mut(nm+' reversed',(g,t)=>t[i].states.reverse());mut(nm+' reversed with velocities negated is a different motion (epoch 1 a.m. reversed)',(g,t)=>{t[i].states.reverse();mapS(t[i],r=>r.map((v,k)=>k<3?v:-v));t[i].orientation.states.reverse()});
 for(const [r,c] of [[0,0],[144,5],[70,3],[71,2]])for(const v of [NaN,Infinity,-Infinity,null,undefined,'1'])mut(`${nm} ${String(v)} at ${r},${c}`,(g,t)=>t[i].states[r][c]=v);
 mut(nm+' metres',(g,t)=>mapS(t[i],r=>r.map(v=>v*1000)));mut(nm+' AU, AU/d',(g,t)=>mapS(t[i],r=>r.map((v,k)=>v/149597870.7*(k<3?1:86400))));mut(nm+' km/day',(g,t)=>mapS(t[i],r=>r.map((v,k)=>k<3?v:v*86400)));
 mut(nm+' velocity 1% off',(g,t)=>mapS(t[i],r=>r.map((v,k)=>k<3?v:v*1.01)));mut(nm+' 5-minute rows',(g,t)=>{const full=t[i].states;t[i].states=full.map((_,k)=>[...M.position(math,full,600,k*300),...full[k>>1].slice(3)])});
 mut(nm+' wrong orientation frame',(g,t)=>t[i].orientation.frame='IAU_MOON');mut(nm+' no orientation',(g,t)=>delete t[i].orientation);mut(nm+' orientation reversed',(g,t)=>t[i].orientation.states.reverse());mut(nm+' orientation inverted',(g,t)=>t[i].orientation.states=t[i].orientation.states.map(([x,y,z,w])=>[-x,-y,-z,w]));mut(nm+' orientation NaN',(g,t)=>t[i].orientation.states[144][0]=NaN);mut(nm+' orientation truncated',(g,t)=>t[i].orientation.states.pop());
 mut(nm+' bad hash',(g,t)=>t[i].sha256='x');mut(nm+' other raw',(g,t)=>t[i].raw='cache/jpl/601-10-3m.json');mut(nm+' other query',(g,t)=>t[i].url=t[i].url.replace('500@699','500@6'));mut(nm+' radii NaN',(g,t)=>t[i].axesKm[2]=NaN);mut(nm+' radius source markup',(g,t)=>t[i].radiusSource='<img src=x>');
});
for(const t of [NaN,Infinity,-Infinity,-1e-12,-5e-324,86400.00000000001,86400+1e-6,1e300,undefined,null,'','600',[600],{}]){refuse('position time '+String(t),()=>jup.sample(t),RangeError);refuse('orientation time '+String(t),()=>N.orient.sample(t),RangeError)}
for(const t of [0,-0,86400,86399.999999999])jup.sample(t);
console.log('negative cases',cases,'not refused',JSON.stringify(bad));
// informational limits of shape checks
const info=(name,f)=>{const g=structuredClone(N.moons);f(g[1].tracks);let ok=true;try{viewer(g)}catch{ok=false}console.log('informational:',name,ok?'accepted':'refused')};
for(const km of [1,10,100])info('Mimas single knot X off by '+km+' km',t=>t[0].states[70][0]+=km);
info('Mimas states advanced 600 s, consistent',t=>{const s=t[0].states,l=s.at(-1);t[0].states=[...s.slice(1),l.map((v,k)=>k<3?v+600*l[k+3]:v)]});
