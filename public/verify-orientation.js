// Production sampler against separately queried Horizons body axes. Agreement
// with the same source tests software, not the physical accuracy of the models.
import {orientationSampler} from './orientation.js?v=week1';
import {openWeek,mathOf,json,dot,rows,arcsec,shape,stats,seeded as choose,refuser,edits,check as assert} from './verify-tools.js?v=week1';

const LIMIT=.01,MATRIX=1e-12; // Arcseconds; orthonormality and determinant.
const transpose=m=>[0,3,6,1,4,7,2,5,8].map(k=>m[k]);
const rejects=(run,type=Error)=>{try{run()}catch(e){return e instanceof type}return false};

// Independent JS conversion, used only to build deliberately wrong samplers.
const matrix=([x,y,z,w])=>[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)];
function lerp({states,step},seconds){
 const i=Math.min(Math.floor(seconds/step),states.length/4-2),t=seconds/step-i,n=4*i;
 const q=[0,1,2,3].map(k=>(1-t)*states[n+k]+t*states[n+4+k]),r=Math.hypot(...q);
 return matrix(q.map(x=>x/r));
}

function verify(math,{week,start,end,...real},grid,ref){
 const sample=t=>real.sample(t).orientations;
 assert(ref.epochJD_TDB===week.epochJD_TDB&&ref.inertial==='ICRF'&&week.frame==='ICRF'&&ref.correction==='NONE'&&
  ref.time===week.time&&ref.step===180&&start===0&&end===604800&&ref.earthOrientation.file===week.earthOrientation.file,'Reference metadata');
 assert(ref.references.map(r=>r.id+r.frame).join()==='399ITRF93,301MOON_ME,499IAU_MARS,199IAU_MERCURY,299IAU_VENUS,599IAU_JUPITER,699IAU_SATURN,799IAU_URANUS,899IAU_NEPTUNE','Reference bodies');
 const turning=week.tracks.filter(t=>t.orientation);
 const hashes=[...turning.flatMap(t=>t.orientation.sources??[]),...week.rotation.kernels,...ref.references.flatMap(t=>t.sources)].map(s=>s.sha256);
 assert(hashes.length===33&&new Set(hashes).size===33,'Reference shares a source with the production data: '+hashes.length);

 for(const t of [-1,-1e-9,end+.001,end+1,Infinity,-Infinity,NaN,undefined,null,'0'])
  assert(rejects(()=>sample(t),RangeError),'Accepted invalid TDB seconds: '+t);
 const {fault,refuse,count}=refuser(week),load=w=>orientationSampler(math,w);
 const of=(t,id)=>t.find(x=>x.id===id).orientation,flip=(v,i)=>edits.mapped(v,4,(q,n)=>n===i?q.map(x=>-x):q);
 for(const [name,change] of Object.entries({
  missingBody:(g,t)=>t.pop(),extraBody:(g,t)=>t.push(t[0]),noTracks:g=>delete g.tracks,inertial:g=>g.frame='ecliptic',correction:g=>g.correction='LT',
  time:g=>g.time='UTC seconds from epoch',epoch:g=>g.epochJD_TDB=2461404.5,start:g=>g.start=300,span:g=>g.end+=3600,
  direction:g=>g.rotation.direction='body-fixed to ICRF',order:g=>g.rotation.order='w, x, y, z',rotation:g=>delete g.rotation,kernels:g=>g.rotation.kernels.pop(),
  kernelHash:g=>g.rotation.kernels[0].sha256='',method:g=>g.interpolation.rotation='linear',
  eop:g=>delete g.earthOrientation,eopName:g=>g.earthOrientation.file='latest',longRange:g=>delete g.earthOrientation.longRangeFrom,
  // Bodies without a rotation model must stay without one.
  ...Object.fromEntries([401,402,802].map(id=>['invented '+id,(g,t)=>t.find(x=>x.id===id).orientation=structuredClone(of(t,499))]))}))fault(name,change,load);
 // Each body on its own, and every pair of bodies exchanged.
 turning.forEach(({id,name},i)=>{
  const own=(change)=>(g,t)=>change(of(t,id),t);
  const s=(change)=>own(o=>{o.states=change(o.states)}),count=week.tracks.find(t=>t.id===id).orientation.states.length/4;
  for(const [edit,change] of Object.entries({
   missing:(g,t)=>t.splice(t.findIndex(x=>x.id===id),1),repeated:(g,t)=>t.push(t.find(x=>x.id===id)),id:(g,t)=>t.find(x=>x.id===id).id=10,
   none:(g,t)=>delete t.find(x=>x.id===id).orientation,frame:own(o=>o.frame='ICRF'),noFrame:own(o=>delete o.frame),model:own(o=>delete o.model),step:own(o=>o.step=300),
   looseMargin:own(o=>o.margin=.5),loosePole:own(o=>o.within_deg=5),noTable:own(o=>delete o.expected),shortTable:own(o=>o.expected.pop()),
   reversed:s(v=>edits.reversed(v,4)),mirrored:s(v=>edits.mapped(v,4,([x,y,z,w])=>[-x,-y,-z,w])),wrongOrder:s(v=>edits.mapped(v,4,([x,y,z,w])=>[w,x,y,z])),
   sign:s(v=>flip(v,50)),jump:s(v=>edits.swapped(v,4,50,60)),frozen:s(v=>edits.mapped(v,4,()=>[...v.subarray(0,4)])),
   short:s(v=>v.slice(4)),shortRow:s(v=>v.slice(1)),long:s(v=>Float64Array.from([...v,...v.slice(-4)])),noStates:own(o=>o.states=null),plainArray:s(v=>[...v]),
   nan:s(v=>edits.set(v,29,NaN)),norm:s(v=>edits.mapped(v,4,(q,n)=>n===9?q.map(x=>x*1.000001):q)),zero:s(v=>edits.mapped(v,4,(q,n)=>n?q:[0,0,0,0])),
   last:s(v=>flip(v,count-1))
  }))fault(name+' '+edit,change,load);
  for(let j=0;j<i;j++)fault(name+' and '+turning[j].name+' exchanged',(g,t)=>{const a=of(t,id),b=of(t,turning[j].id);[a.states,b.states]=[b.states,a.states]},load);
 });
 refuse(()=>load(null),'a missing week');

 // The same seeded choice of 32 distinct withheld times as the Earth check.
 let state=20261229;
 const random=()=>(state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32;
 const seeded=choose(Array.from({length:481},(_,i)=>i).filter(i=>i*180%600),32);
 let same=0;

 const bodies=ref.references.map(({id,name,axes})=>{
  assert(axes.length===481&&axes.every(a=>a.length===9&&a.every(Number.isFinite)&&shape(a)<1e-9),name+' reference axes');
  const at=t=>sample(t).get(id),track=turning.find(t=>t.id===id).orientation,{step}=track;
  // Earth comes from the same axes as before: its quaternions are unchanged. The others now come
  // from the kernel that used to check them.
  if(id===399)for(const [i,row] of grid.tracks.find(t=>t.id===id).states.entries())if(i*600%step===0){
   assert(row.every((v,k)=>v===track.states[4*i*600/step+k]),name+' knot changed '+i);same++;
  }
  const compare=run=>axes.map((a,i)=>arcsec(run(i*180),a));
  const errors=compare(at);
  const pick=test=>stats(errors.filter((_,i)=>test(i)));
  const groups={knots:pick(i=>i*180%step===0),formerKnots:pick(i=>i*180%600===0&&i*180%step!==0),endpoints:pick(i=>i===0||i===480),withheld:pick(i=>i*180%600!==0),seeded:pick(i=>seeded.includes(i))};
  assert(groups.knots.n+groups.formerKnots.n===49&&groups.knots.n>=25&&groups.withheld.n===432&&groups.seeded.n===32,'Group sizes');
  for(const [group,{max}] of Object.entries(groups))assert(max<=LIMIT,name+' '+group+' '+max+' arcsec');

  let worst=0;
  for(let i=0;i<=480;i++)worst=Math.max(worst,shape(at(i*180)));
  for(let i=0;i<2000;i++)worst=Math.max(worst,shape(at(random()*86400)));
  assert(worst<=MATRIX,name+' matrix error '+worst);

  // Degrees per hour about +Z over each step: the later X axis against the earlier X and Y.
  const rates=Array.from({length:144},(_,i)=>{
   const [x,y]=rows(at(i*600)),[next]=rows(at((i+1)*600));
   return Math.atan2(dot(next,y),dot(next,x))*180/Math.PI*6;
  });
  const [expected,tolerance]={399:[15.0411,.0002],301:[.549,.01],499:[14.6205,.0002],
   199:[.255771,.0002],299:[-.0617237,.0002],599:[36.272333,.0002],699:[33.783079,.0002],799:[-20.881671,.0002],899:[22.547491,.0002]}[id];
  assert(rates.every(r=>Math.abs(r/expected-1)<tolerance),name+' spin '+[Math.min(...rates),Math.max(...rates)]);

  // Deliberate mistakes that the comparison must catch.
  const {states}=track,reordered=edits.mapped(states,4,([x,y,z,w])=>[w,x,y,z]);
  // Interpolate it anyway, to show that the comparison would catch it too.
  const wrong=t=>{
   const i=Math.min(Math.floor(t/step),states.length/4-2);
   return Array.from({length:9},(_,k)=>math.sky_orientation(...reordered.slice(4*i,4*i+8),t/step-i,k));
  };
  const mistakes={
   normalizedLerp:Math.max(...compare(t=>lerp(track,t))),
   transposed:Math.min(...compare(t=>transpose(at(t)))),
   wrongOrder:Math.min(...compare(wrong)),
   oneSecondLate:Math.min(...axes.slice(0,-1).map((a,i)=>arcsec(at(i*180+1),a)))
  };
  for(const [mistake,error] of Object.entries(mistakes)){
   // The Moon, Mercury and Venus turn little per step, so lerp and slerp agree there.
   if([301,199,299].includes(id)&&mistake==='normalizedLerp')continue;
   assert(error>LIMIT,name+' comparison missed '+mistake+': '+error);
  }
  return {id,name,arcsec:groups,matrixError:worst,degreesPerHour:[Math.min(...rates),Math.max(...rates)],mistakes_arcsec:mistakes};
 });
 return {result:'PASS',limit_arcsec:LIMIT,limit_matrix:MATRIX,refused:count(),identicalEarthKnots:same,seeded,bodies};
}

const report=document.querySelector('pre');
try{
 const math=await mathOf(),[real,grid,ref]=await Promise.all([openWeek(math),json('orientation.json'),json('check-orientation.json')]);
 report.textContent=JSON.stringify(verify(math,real,grid,ref),null,2);
}catch(e){report.textContent='FAIL '+e;throw e}
