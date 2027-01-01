// The first weekly file against separately queried vectors of the first day, in SS-04A's limits.
import {positionSampler} from './mars.js?v=week1';
import {openWeek,mathOf,json,stats,velocity,refuser,edits,norm,mm as diff,check} from './verify-tools.js?v=week1';

const limits={199:[1,.01],299:[1,.01],599:[3,.02],699:[5,.03],799:[8,.04],899:[10,.05]};
function compare({sample,track},ref,indices){
 const p=track(ref.id),[mm,speed]=limits[p.id];
 check(['id','name','center','targetSolution'].every(k=>ref[k]===p[k])&&ref.sunSolution===p.centerSolution&&
  ref.states.length===481&&ref.midpoints.length===144&&ref.knots.length===145,p.name+' reference');
 function row(s,state){
  const xyz=sample(s).positions.get(p.id);
  return {s,mm:diff(xyz,state),mm_s:diff(velocity(p,s),state.slice(3)),radial_mm:1e6*Math.abs(norm(xyz)-norm(state.slice(0,3)))};
 }
 function summary(set,rows,exact=false){
  const result={count:rows.length};
  for(const key of ['mm','mm_s','radial_mm']){
   const {max,rms}=stats(rows.map(r=>r[key]));
   const budget=exact?(key==='radial_mm'?(p.id<500?.1:2):0):key==='mm_s'?speed:mm;
   check(rows.length&&max<=budget&&rms<=(exact?budget:budget/2),[p.name,set,key,max,rms].join(' '));
   result[key]={max,rms,worst_s:rows.find(r=>r[key]===max).s};
  }
  return result;
 }
 const old=ref.knots.map((r,i)=>[r,i*600]),kept=old.filter(([,s])=>s%p.step===0),former=old.filter(([,s])=>s%p.step);
 check(kept.length===86400/p.step+1&&former.length===145-kept.length,p.name+' knots');
 for(const [r,s] of kept)check(r.every((v,k)=>p.states[6*s/p.step+k]===v),p.name+' raw knot '+s);
 const knots=kept.map(([r,s])=>row(s,r)),between=former.map(([r,s])=>row(s,r));
 const mid=ref.midpoints.map((r,i)=>row(300+600*i,r));
 const all=ref.states.map((r,i)=>row(i*180,r));
 const withheld=all.filter(r=>r.s%600);
 const distinct=[...new Map([...mid,...withheld,...between].map(r=>[r.s,r])).values()];
 check(distinct.length===528+former.length&&withheld.length===432,p.name+' coverage');
 return {step:p.step,start:knots[0],end:knots.at(-1),knots:summary('knots',knots,true),
  shared:summary('shared',all.filter(r=>!(r.s%p.step)),true),...between.length&&{formerKnots:summary('former knots',between)},
  midpoints:summary('midpoints',mid),withheld:summary('withheld',withheld),subset:summary('subset',indices.map(i=>all[i])),
  distinctWithheld:summary('distinct',distinct)};
}
async function run(){
 const math=await mathOf(),[real,refs]=await Promise.all([openWeek(math),json('check-planets.json')]),{week,sample}=real,{indices}=refs;
 check(refs.step===180&&refs.references.length===6&&['frame','epochJD_TDB','correction','units'].every(k=>week[k]===refs[k]),'Reference grid');
 check(indices.length===32&&new Set(indices).size===32&&indices.every(i=>Number.isInteger(i)&&i>0&&i<480&&i%10),'Subset');
 for(const s of [-1,week.end+1,NaN,Infinity,null,'0']){
  let error;
  try{sample(s)}catch(e){error=e}
  check(error instanceof RangeError,'Accepted time '+s);
 }
 const {fault,count}=refuser(week),load=w=>positionSampler(math,w),at=(t,id)=>t.find(x=>x.id===id);
 const swap=(t,a,b)=>[at(t,a).states,at(t,b).states]=[at(t,b).states,at(t,a).states];
 for(const [name,change] of Object.entries({
  fewer:(g,t)=>t.pop(),reversedOrder:(g,t)=>t.reverse(),frame:g=>g.frame='ECLIPTIC',week:g=>g.week=86400,
  epoch:g=>g.epochJD_TDB++,correction:g=>g.correction='LT',units:g=>g.units='AU',time:g=>g.time='UTC',
  interpolation:g=>g.interpolation.position='linear',beforeStart:g=>{g.start-=g.week;g.end-=g.week},source:g=>g.signature.source='other'}))fault(name,change,load);
 for(const {id,name} of refs.references)for(const [edit,change] of Object.entries({
  repeated:t=>t[t.indexOf(at(t,id))]=structuredClone(at(t,499)),step:t=>at(t,id).step=300,exchanged:t=>swap(t,id,id===199?299:199),
  short:t=>at(t,id).states=at(t,id).states.slice(6),nan:t=>at(t,id).states=edits.set(at(t,id).states,62,NaN),
  reversed:t=>at(t,id).states=edits.reversed(at(t,id).states,6),rows:t=>at(t,id).states=edits.swapped(at(t,id).states,6,50,52),
  velocityUnits:t=>at(t,id).states=edits.mapped(at(t,id).states,6,r=>r.map((v,k)=>k<3?v:v*86400)),
  center:t=>at(t,id).center=0,sun:t=>at(t,id).centerSolution=id===699?'sat441l':'DE440',target:t=>at(t,id).targetSolution='mar099',name:t=>at(t,id).name='Pluto'}))
   fault(name+' '+edit,(g,t)=>change(t),load);
 const report={refused:count(),indices};
 for(const ref of refs.references)report[ref.name]=compare(real,ref,indices);
 return report;
}
const output=document.querySelector('pre');
run().then(report=>output.textContent='PASS\n'+JSON.stringify(report,null,2))
 .catch(e=>{output.textContent='FAIL '+e.message+'\n'+e.stack;console.error(e)});
