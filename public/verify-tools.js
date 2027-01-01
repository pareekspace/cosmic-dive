// Shared by the check pages: the real weekly files, comparison with references, damaged
// copies, and the explorer's clock. Agreement with the same solution tests software only.
import {openEphemeris,unpack,weekSampler,MANIFEST} from './ephemeris.js?v=week1';
import {bodies,DURATION} from './mars.js?v=week1';
import {DAY,dayOf,dateOf,dayFrom,clockText} from './time.js?v=week1';

export const check=(ok,message)=>{if(!ok)throw Error(message)};
export const json=async url=>(await fetch(url,{cache:'no-store'})).json();
export const read=async(url,signal)=>{
 const response=await fetch(url,{cache:'no-store',signal});
 if(!response.ok)throw Error('Unavailable: '+url);
 return new Uint8Array(await response.arrayBuffer());
};
export const mathOf=async()=>(await WebAssembly.instantiateStreaming(fetch('sky.wasm',{cache:'no-store'}))).instance.exports;
export const flat=rows=>Float64Array.from(rows.flat());

// The viewer's own path to a week: pinned manifest, file and sampler.
export async function openWeek(math,index=0){
 const ephemeris=await openEphemeris(math,{read}),{manifest}=ephemeris;
 const week=unpack(manifest,index,await read('ephemeris/'+manifest.weeks[index].file)),sampler=weekSampler(math,week);
 return {ephemeris,manifest,week,...sampler,track:id=>week.tracks.find(t=>t.id===id)};
}

export const norm=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0);
export const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
export const mm=(a,b)=>1e6*Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const stats=v=>({n:v.length,max:v.reduce((a,b)=>Math.max(a,b),0),rms:Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length)});
export const rows=m=>[m.slice(0,3),m.slice(3,6),m.slice(6,9)];
// The Frobenius norm of A - B is 2 sqrt(2) sin(angle/2); unlike acos of the trace it resolves small angles.
export const arcsec=(a,b)=>2*Math.asin(Math.min(1,Math.hypot(...a.map((x,k)=>x-b[k]))/Math.sqrt(8)))*648000/Math.PI;
export function shape(m){ // Departure from a proper rotation.
 const r=rows(m);
 let error=Math.abs(dot(cross(r[0],r[1]),r[2])-1);
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)error=Math.max(error,Math.abs(dot(r[i],r[j])-(i===j)));
 return error;
}
// Diagnostic derivative of the cubic only. Positions come from the viewer's own code.
export function velocity({states,step},s){
 const i=Math.min(states.length/6-2,Math.floor(s/step)),u=s/step-i,a=6*i,b=a+6;
 return [0,1,2].map(k=>6*u*(1-u)*(states[b+k]-states[a+k])/step+(1-4*u+3*u*u)*states[a+k+3]+(3*u*u-2*u)*states[b+k+3]);
}
// Distinct seeded choices from a list.
export function seeded(pool,count,seed=20261229){
 const left=[...pool];
 return Array.from({length:count},()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return left.splice(Math.floor(seed/2**32*left.length),1)[0];
 });
}

// Damaged copies of a week. The viewer's own message is required: an accidental exception is
// not a refusal, and a fault that changes nothing is an error in the test.
export function refuser(week){
 const text=w=>JSON.stringify(w,(k,v)=>v instanceof Float64Array?[v.length,...new BigUint64Array(v.slice().buffer)].join():v===undefined?'none':v);
 const before=text(week);
 let count=0;
 const refuse=(run,name)=>{
  let error;
  try{run()}catch(e){error=e}
  check(error,'Accepted '+name);check(/^Incompatible /.test(error.message),name+' stopped by '+error);
  count++;
 };
 return {refuse,count:()=>count,fault(name,change,reader){
  const copy=structuredClone(week);
  change(copy,copy.tracks);
  check(text(copy)!==before,name+' changed nothing');
  refuse(()=>reader(copy),name);
 }};
}
// Edits of flat rows of n numbers.
export const edits={
 reversed:(v,n)=>Float64Array.from({length:v.length},(_,i)=>v[v.length-n-(i-i%n)+i%n]),
 mapped:(v,n,f)=>flat(Array.from({length:v.length/n},(_,i)=>f([...v.subarray(n*i,n*i+n)],i))),
 swapped(v,n,i,j){const out=v.slice();out.set(v.subarray(n*i,n*i+n),n*j);out.set(v.subarray(n*j,n*j+n),n*i);return out},
 set(v,at,x){const out=v.slice();out[at]=x;return out}
};

// The explorer's clock in a test frame. Times are TDB seconds from the start of coverage.
export function clockIn(w,tick){
 const d=w.document,$=id=>d.getElementById(id),fire=(id,type)=>$(id).dispatchEvent(new w.Event(type));
 // Render the controls for text and layout checks. Loading tests also attach before startup.
 if(w.nextFrame&&d.body.classList.contains('clean')){
  d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'c'}));
  check(!d.body.classList.contains('clean'),'Clock controls visible');
 }
 const now=()=>dayFrom($('date').value)*DAY+ +$('elapsed').value;
 const shown=(t,where)=>{
  const day=dayOf(t,DURATION);
  check($('date').value===dateOf(day)&&+$('elapsed').value===t-day*DAY&&$('clock').textContent===clockText(t-day*DAY),
   where+': '+$('date').value+' '+$('elapsed').value+' '+$('clock').textContent+', expected '+t);
 };
 function choose(t){
  const date=dateOf(dayOf(t,DURATION));
  if($('date').value!==date){$('date').value=date;fire('date','change')}
 }
 function slide(t){
  $('elapsed').value=t-dayOf(t,DURATION)*DAY;fire('elapsed','input');tick();shown(t,'Slider');
 }
 async function until(ready,what){
  for(let i=0;i<400&&!ready();i++)await new Promise(r=>setTimeout(r,10));
  check(ready(),what+': '+$('status').textContent);
 }
 return {now,shown,until,
  // Within the weeks in memory, at once.
  scrub(t){choose(t);slide(t)},
  // Any time: waits for its week.
  async reach(t){
   choose(t);
   await until(()=>$('date').value===dateOf(dayOf(t,DURATION))&&$('status').hidden,'Reach '+t);
   slide(t);
  },
  // Stops at the end of coverage, and starts again from its beginning.
  async endpoint(name){
   await this.reach(DURATION-1);
   $('play').click();tick();tick();
   shown(DURATION,name+' endpoint');
   check($('play').textContent.startsWith('Replay'),name+' replay offered');
   $('play').click();
   await until(()=>$('date').value===dateOf(0)&&$('status').hidden,name+' replay');
   shown(0,name+' replay');
   tick();shown(60,name+' replay');
   $('play').click();
   check($('play').textContent.startsWith('Play'),name+' pause');
  }
 };
}
export {bodies,DURATION,DAY,MANIFEST};
