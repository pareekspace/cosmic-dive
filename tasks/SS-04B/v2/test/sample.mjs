// Dumps production matrices (real sampler + real sky.wasm) at 481 epochs, plus negative and sign tests.
import {readFileSync,writeFileSync} from 'node:fs';
const root=process.argv[2],pub=process.argv[3]??root+'/public',out=process.argv[4];
const {orientationSampler}=await import('data:text/javascript;base64,'+readFileSync(pub+'/orientation.js').toString('base64'));
const {instance:{exports:math}}=await WebAssembly.instantiate(readFileSync(root+'/public/sky.wasm'),{});
const grid=JSON.parse(readFileSync(pub+'/orientation.json'));
const s=orientationSampler(math,grid);
const dump={};for(let i=0;i<=480;i++)for(const [id,m] of s.sample(i*180))(dump[id]??=[]).push(m);
// off-grid seconds for the orthonormality and rate checks
const extra={};for(let i=0;i<=5000;i++){const t=86400*((i*.6180339887498949)%1);for(const [id,m] of s.sample(t))(extra[id]??=[]).push([t,...m])}
if(out)writeFileSync(out,JSON.stringify({dump,extra}));
if(process.argv[5]==='negative'){
 let n=0,bad=[];
 const rej=(name,f,type=Error)=>{n++;try{f()}catch(e){if(e instanceof type)return;bad.push(name+' threw '+e);return}bad.push('ACCEPTED '+name)};
 const mut=(name,f)=>rej(name,()=>{const g=structuredClone(grid);f(g);orientationSampler(math,g)});
 for(const t of [NaN,Infinity,-Infinity,-1e-12,-5e-324,86400.0000000001,86400+2**-36,1e300,undefined,null,'','600',[600],600n,new Date(5)])rej('time '+String(t),()=>s.sample(t),t===600n?Error:RangeError);
 for(const t of [0,-0,86400,86399.999999])s.sample(t);
 const N=grid.tracks.length;
 const conj=q=>[-q[0],-q[1],-q[2],q[3]],mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 for(let i=0;i<N;i++){
  const nm=grid.tracks[i].name,T=g=>g.tracks[i];
  mut(nm+' missing',g=>g.tracks.splice(i,1));
  mut(nm+' null track',g=>g.tracks[i]=null);
  mut(nm+' states missing',g=>delete T(g).states);
  mut(nm+' one state missing at start',g=>T(g).states.shift());
  mut(nm+' first dropped, last repeated',g=>{T(g).states.shift();T(g).states.push(T(g).states.at(-1))});
  mut(nm+' time reversed',g=>T(g).states.reverse());
  mut(nm+' all q negated on alternate rows',g=>T(g).states=T(g).states.map((q,k)=>k%2?q.map(x=>-x):q));
  mut(nm+' one row sign flipped',g=>T(g).states[100]=T(g).states[100].map(x=>-x));
  mut(nm+' last row sign flipped',g=>T(g).states[144]=T(g).states[144].map(x=>-x));
  mut(nm+' conjugated (body to ICRF)',g=>T(g).states=T(g).states.map(conj));
  mut(nm+' flipped pole (180 about X)',g=>T(g).states=T(g).states.map(q=>mul([1,0,0,0],q)));
  mut(nm+' one component flipped',g=>T(g).states=T(g).states.map(([x,y,z,w])=>[x,y,-z,w]));
  mut(nm+' non-unit 1e-9',g=>T(g).states[3]=T(g).states[3].map(x=>x*(1+1e-9)));
  mut(nm+' NaN',g=>T(g).states[144][3]=NaN);
  mut(nm+' string',g=>T(g).states[1][0]=String(T(g).states[1][0]));
  mut(nm+' frame of another body',g=>T(g).frame=g.tracks[(i+1)%N].frame);
  mut(nm+' ICRF frame',g=>T(g).frame='ICRF');
  mut(nm+' wrong id',g=>T(g).id=g.tracks[(i+1)%N].id);
  mut(nm+' every 2nd row (half rate)',g=>T(g).states=T(g).states.map((q,k)=>T(g).states[k>>1]));
  mut(nm+' ecliptic-frame states',g=>{const e=23.4392911*Math.PI/360;T(g).states=T(g).states.map(q=>mul(q,[Math.sin(e),0,0,Math.cos(e)]))});
  mut(nm+' 1 percent rate error',g=>{T(g).states=T(g).states.map((q,k)=>{const a={399:360.9856,301:13.17636,499:350.892,199:6.1385,299:-1.48137,599:870.536,699:810.794,799:-501.16,899:541.14}[T(g).id]*.01*k*600/86400*Math.PI/360;return mul([0,0,Math.sin(a),Math.cos(a)],q)})});
  for(let j=0;j<i;j++)mut(nm+' exchanged with '+grid.tracks[j].name,g=>[g.tracks[i].states,g.tracks[j].states]=[g.tracks[j].states,g.tracks[i].states]);
 }
 // Informational: constant offsets a plausibility test cannot see.
 const info=[];for(let i=0;i<N;i++){const g=structuredClone(grid);g.tracks[i].states=g.tracks[i].states.map(q=>mul([0,0,1,0],q));let ok=true;try{orientationSampler(math,g)}catch{ok=false}info.push(g.tracks[i].name+' longitude +180: '+(ok?'accepted':'rejected'))}
 console.log('negative cases',n,'failures',JSON.stringify(bad));console.log('known limit of shape checks:',info.join('; '));
}
