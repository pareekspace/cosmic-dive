// The first weekly file against separately queried DE441 vectors, not orbit uncertainty.
// earth.json, the day audited in SS-02, is a fixture here: the viewer no longer reads it.
import {positionSampler} from './mars.js?v=week1';
import {openWeek,mathOf,json,norm,stats,velocity,refuser,seeded,edits,check as assert} from './verify-tools.js?v=week1';
const subtract=(a,b)=>a.map((v,k)=>v-b[k]);

function summary(rows){
 return {n:rows.length,position_mm:stats(rows.map(r=>r.distance)),velocity_mm_s:stats(rows.map(r=>r.speed))};
}

function check(math,{week,start,end,sample,track},grid,ref){
 for(const data of [week,grid,ref])
  assert(data.frame==='ICRF'&&data.epochJD_TDB===2461403.5&&data.units==='km, km/s'&&data.correction==='NONE','Wrong frame, units or epoch');
 const planet=track(399),moon=track(301);
 assert([planet,moon].every(t=>t.targetSolution==='DE441'&&t.centerSolution==='DE441')&&[grid,ref].every(g=>g.solution==='DE441'),'Wrong solution');
 assert(start===0&&end===604800&&grid.step===600&&ref.step===180&&
  ref.references.map(r=>r.id+'/'+r.center).join()==='399/10,301/399,301/10','Unexpected coverage or references');
 for(const seconds of [-1,604801,Infinity,NaN]){
  let rejected=false;
  try{sample(seconds)}catch(e){rejected=e instanceof RangeError}
  assert(rejected,'Accepted invalid TDB seconds: '+seconds);
 }
 const {fault,count}=refuser(week),load=w=>positionSampler(math,w);
 const p=t=>t.find(x=>x.id===399),m=t=>t.find(x=>x.id===301);
 for(const [name,change] of Object.entries({
  barycenter:(g,t)=>p(t).id=3, missing:(g,t)=>t.splice(t.indexOf(m(t)),1), duplicate:(g,t)=>t.push(m(t)),
  center:(g,t)=>m(t).center=10, missingID:(g,t)=>delete m(t).id,
  short:(g,t)=>p(t).states=p(t).states.slice(0,-6), velocity:(g,t)=>m(t).states=edits.set(m(t).states,23,NaN),
  units:g=>g.units='au', frame:g=>g.frame='ecliptic', step:(g,t)=>p(t).step=0,
  solution:(g,t)=>p(t).targetSolution='unknown', correction:g=>g.correction='LT',
  epoch:g=>g.epochJD_TDB=2461404.5, planetName:(g,t)=>p(t).name='Mars',
  moonName:(g,t)=>m(t).name='Phobos', shortRow:(g,t)=>m(t).states=m(t).states.slice(0,-1),
  planetCenter:(g,t)=>p(t).center=0, repeated:(g,t)=>t[t.indexOf(m(t))]=structuredClone(p(t)),
  start:g=>g.start=300, otherWeek:g=>{g.start+=300;g.end+=300}, span:g=>g.duration=86400
 }))fault('corrupt input: '+name,change,load);

 function compare({id,center},row,seconds){
  assert(row.length===6&&row.every(Number.isFinite),'Bad reference row');
  const {positions}=sample(seconds);
  const xyz=center===399?subtract(positions.get(301),positions.get(399)):positions.get(id);
  const earthV=velocity(planet,seconds),moonV=velocity(moon,seconds);
  const v=id===399?earthV:center===399?moonV:earthV.map((x,k)=>x+moonV[k]);
  const distance=1e6*norm(subtract(xyz,row.slice(0,3))),speed=1e6*norm(subtract(v,row.slice(3)));
  const limit=id===399||seconds%moon.step===0?1:10;
  assert(distance<=limit&&speed<=.01,
   id+'/'+center+' at '+seconds+' s: '+distance+' mm, '+speed+' mm/s');
  return {distance,speed};
 }
 const inputs=[grid.planet,...grid.tracks].map(day=>{
  assert(day.states.length===145&&day.checks.length===144,'Incomplete input grid');
  const own=track(day.id),kept=day.states.map((row,i)=>[row,i*grid.step]).filter(([,t])=>t%own.step===0);
  assert(kept.length===86400/own.step+1&&kept.every(([row,t])=>row.every((x,k)=>x===own.states[6*t/own.step+k])),day.name+' knots changed');
  return {id:day.id,center:day.center,identicalKnots:kept.length,
   formerKnots:summary(day.states.map((row,i)=>compare(day,row,i*grid.step))),
   midpoints:summary(day.checks.map((row,i)=>compare(day,row,(i+.5)*grid.step)))};
 });

 const indices=seeded(Array.from({length:481},(_,i)=>i).filter(i=>i*ref.step%grid.step!==0),32);
 const direct=ref.references.map(table=>{
  assert(table.states.length===481,'Incomplete direct table');
  const rows=table.states.map((row,i)=>compare(table,row,i*ref.step));
  const pick=test=>summary(rows.filter((_,i)=>test(i*ref.step%moon.step===0,i)));
  const result={id:table.id,center:table.center,all:summary(rows),endpoints:summary([rows[0],rows.at(-1)]),
   shared:pick(knot=>knot),withheld:pick(knot=>!knot),seeded:summary(indices.map(i=>rows[i]))};
  assert(result.shared.n===49&&result.withheld.n===432&&indices.length===32,'Group sizes');
  return result;
 });
 const relative=ref.references[1].states.map((_,i)=>{
  const {positions}=sample(i*ref.step);
  return subtract(positions.get(301),positions.get(399));
 });
 const range=relative.map(norm);
 const unit=v=>v.map(x=>x/norm(v));
 assert(Math.min(...range)>340000&&Math.max(...range)<420000&&
  norm(subtract(unit(relative[0]),unit(relative.at(-1))))>.1,'Implausible lunar separation or motion');
 return {pass:true,refused:count(),indices,inputs,direct,separation_km:[Math.min(...range),Math.max(...range)]};
}

const report=document.querySelector('pre');
try{
 const math=await mathOf(),[real,grid,ref]=await Promise.all([openWeek(math),json('earth.json'),json('check-earth.json')]);
 report.textContent='PASS\n'+JSON.stringify(check(math,real,grid,ref),null,2);
}catch(e){report.textContent='FAIL '+e;throw e}
