// Independent SS-02 check. Run from the project root: node tasks/SS-02/v2/retest/numeric.mjs
// Expected values: parsed here from raw cache/jpl text. Position under test: real mars.js + sky.wasm.
// Velocity under test: Lagrange derivative through four runtime position samples per 600 s segment,
// centre-relative form (runtime position() per track), so it does not repeat the page's analytic formula.
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const src=fs.readFileSync('public/mars.js','utf8');
const {systemSampler,position}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const {instance}=await WebAssembly.instantiate(fs.readFileSync('public/sky.wasm'),{});
const math=instance.exports,grid=JSON.parse(fs.readFileSync('public/earth.json'));
const S=systemSampler(math,grid);let fails=0;
const ok=(c,m)=>{if(!c)fails++;console.log((c?'ok   ':'FAIL ')+m)};
function raw(t,c,m){
 const text=JSON.parse(fs.readFileSync(`cache/jpl/${t}-${c}-${m}m.json`)).result;
 for(const s of [`(${t})`,'DE441','ICRF','KM-S','GEOMETRIC'])if(!text.includes(s))throw Error(`${t}/${c} lacks ${s}`);
 return text.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map((l,i)=>{
  const f=l.split(',');const s=Math.round((+f[0]-2461403.5)*86400);
  if(s!==i*m*60)throw Error('epoch '+l);return {s,p:f.slice(2,5).map(Number),v:f.slice(5,8).map(Number)}});
}
const d=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
const E=grid.planet.states,M=grid.tracks[0].states;
// one-sided-safe derivative inside the segment containing s
function slope(st,s){
 const i=Math.min(Math.floor(s/600),143),lo=i*600,hi=lo+600,f=x=>position(math,st,600,x);
 // the segment is a cubic: 4 samples define its derivative exactly; use Lagrange differentiation
 const X=[0,200,400,600].map(x=>lo+x),Y=X.map((x,k)=>f(k===3&&hi<86400?hi:x)); // knots are shared values
 return [0,1,2].map(c=>X.reduce((sum,xj,j)=>{let q=0;
  for(let m=0;m<4;m++)if(m!==j){let r=1/(xj-X[m]);for(let l=0;l<4;l++)if(l!==j&&l!==m)r*=(s-X[l])/(xj-X[l]);q+=r}
  return sum+(Y[j][c]-Y[0][c])*q},0));
}
const st=a=>({n:a.length,max:Math.max(...a),rms:Math.sqrt(a.reduce((x,y)=>x+y*y,0)/a.length)});
const show=(n,a,lim)=>{const p=st(a.map(x=>x.p)),v=st(a.map(x=>x.v));
 ok(p.max<=lim&&v.max<=.01,`${n} n=${p.n} pos mm max ${p.max.toPrecision(6)} rms ${p.rms.toPrecision(6)} (<=${lim}) | vel mm/s max ${v.max.toPrecision(4)} rms ${v.rms.toPrecision(4)} (<=0.01)`)};
const pred={ '399/10':s=>[S.sample(s).get(399),slope(E,s)],
 '301/399':s=>{const r=S.sample(s),a=r.get(399);return [r.get(301).map((x,k)=>x-a[k]),slope(M,s)]},
 '301/10':s=>{const a=slope(E,s),b=slope(M,s);return [S.sample(s).get(301),a.map((x,k)=>x+b[k])]}};
// my own seeds, different generator and seed from the project's
let z=836658599;const rnd=()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return (z>>>0)/2**32};
for(const [t,c,m] of [[399,10,3],[301,399,3],[301,10,3],[399,10,5],[301,399,5]]){
 const k=t+'/'+c,rows=raw(t,c,m).map(r=>{const [p,v]=pred[k](r.s);return {s:r.s,p:1e6*d(p,r.p),v:1e6*d(v,r.v)}});
 const off=rows.filter(r=>r.s%600),lim=t===399?1:10,tag=`${k} ${m}m `;
 show(tag+'all',rows,lim);show(tag+'endpoints',[rows[0],rows.at(-1)],1);
 show(tag+'knots',rows.filter(r=>r.s%600===0),1);show(tag+'withheld',off,lim);
 const pool=off.slice(),pick=[];while(pick.length<40)pick.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);
 show(tag+'seeded40',pick,lim);
}
// published grid is a faithful copy of the raw rows
for(const [t,c,tr] of [[399,10,grid.planet],[301,399,grid.tracks[0]]]){
 const r=raw(t,c,5);ok(tr.states.every((x,i)=>JSON.stringify(x)===JSON.stringify([...r[2*i].p,...r[2*i].v])),`${t}/${c} 145 published knots equal raw rows`);
 ok(createHash('sha256').update(fs.readFileSync(tr.raw)).digest('hex')===tr.sha256,tr.raw+' hash');}
const bary=JSON.stringify(E[0].slice(0,3));console.log('Earth at start',bary);
const mr=1/81.3005690741906,off0=Math.hypot(...M[0].slice(0,3))*mr/(1+mr);console.log('a barycentre (ID 3) mix-up would shift Earth by',off0.toFixed(1),'km; observed max is',st(raw(399,10,3).map(r=>1e6*d(S.sample(r.s).get(399),r.p))).max,'mm');
const sep=raw(301,399,3).map(r=>{const q=S.sample(r.s),a=q.get(399);return d(q.get(301),a)});console.log('separation km',Math.min(...sep),Math.max(...sep));
// continuity across knots, 1 ms either side
let jump=0;for(let i=1;i<144;i++){const a=S.sample(i*600-1e-3).get(301),b=S.sample(i*600+1e-3).get(301);jump=Math.max(jump,Math.abs(d(a,b)-2e-3*Math.hypot(...slope(E,i*600).map((x,k)=>x+slope(M,i*600)[k]))))}
ok(jump<1e-6,'no jump at 143 interior knots, max excess '+jump+' km');
const rejects=(f,type)=>{try{f();return false}catch(e){return !type||e instanceof type}};
for(const s of [-1,-1e-9,86400.000001,86401,1e12,NaN,Infinity,-Infinity,undefined,null,'x','60'])ok(rejects(()=>S.sample(s),RangeError),'rejects time '+String(s)+' ('+typeof s+')');
ok(!rejects(()=>S.sample(0))&&!rejects(()=>S.sample(86400)),'accepts 0 and 86400');
const bad={planetNull:g=>g.planet=null,barycentre:g=>g.planet.id=3,noTracks:g=>delete g.tracks,emptyTracks:g=>g.tracks=[],dup:g=>g.tracks.push(structuredClone(g.tracks[0])),
 moonCentre:g=>g.tracks[0].center=3,moonId:g=>g.tracks[0].id=302,moonName:g=>g.tracks[0].name='Luna',earthCentre:g=>g.planet.center=0,shortP:g=>g.planet.states.pop(),shortM:g=>g.tracks[0].states.pop(),
 longM:g=>g.tracks[0].states.push(g.tracks[0].states[0]),nullNum:g=>g.tracks[0].states[70][1]=null,strNum:g=>g.planet.states[9][0]='1',nan:g=>g.planet.states[9][4]=NaN,row5:g=>g.planet.states[9].pop(),rowNull:g=>g.planet.states[9]=null,
 frame:g=>g.frame='ECLIPJ2000',units:g=>g.units='AU',epoch:g=>g.epochJD_TDB+=1,step:g=>g.step=300,solution:g=>g.solution='DE440',corr:g=>g.correction='LT',noStates:g=>delete g.planet.states};
for(const [n,f] of Object.entries(bad)){const g=structuredClone(grid);f(g);ok(rejects(()=>systemSampler(math,g)),'rejects corrupt grid: '+n)}
// Informational: finite but wrong values are structurally valid
{const g=structuredClone(grid);g.tracks[0].states[70][0]*=-1;console.log('info finite sign flip rejected at runtime:',rejects(()=>systemSampler(math,g)))}
console.log(fails?`RESULT FAIL ${fails}`:'RESULT PASS');process.exitCode=fails?1:0;
