// Production samplers against separately queried Horizons vectors and body-fixed axes.
// Agreement with the same solution tests software, not physical accuracy.
import {position,positionSampler} from './mars.js?v=week1';
import {orientationSampler} from './orientation.js?v=week1';
import {openWeek,mathOf,json,norm,dot,cross,mm as diff,stats,rows,arcsec,shape,velocity,refuser,edits,check} from './verify-tools.js?v=week1';

const rejects=(run,type=Error)=>{try{run()}catch(e){return e instanceof type&&e}return false};
// Fixed limits in mm, tasks/SS-05A/README.md: parent-relative, and the parent's own limit
// that is added for the Sun-centered comparison. Arcseconds and matrix error below.
const limits={501:837,502:85.1,503:10,504:10,
 601:5100,602:1320,603:439,604:129,605:24.1,606:10,608:10,
 701:89.7,702:17.5,703:10,704:10,705:620,801:10,802:10},parents={599:3,699:5,799:8,899:10};
// Solution of the Sun in the Sun-centered queries, where it is not the satellites' own.
const suns={699:'DE441'};
// Only Nereid may lack axes: it has no IAU rotation model.
const unturned=new Set([802]);
// The only one that orbits against its planet's spin.
const retrograde=new Set([801]);
const ARC=.01,MATRIX=1e-12,DAY=86400;

function verify(math,real,grids,refs){
 const {week,sample,track:find,end}=real,{fault,refuse,count}=refuser(week),report={identicalKnots:0};
 const load=w=>positionSampler(math,w),turn=w=>orientationSampler(math,w);
 const place=t=>sample(t).positions,axesAt=t=>sample(t).orientations;
 for(const [name,read] of Object.entries({positions:load,rotation:turn})){
  refuse(()=>read(null),'no week: '+name);refuse(()=>read({...week,tracks:null}),'no bodies: '+name);
  refuse(()=>read({...week,tracks:week.tracks.filter(t=>t.center<100)}),'no satellites: '+name);
  refuse(()=>read({...week,tracks:[...week.tracks,week.tracks.at(-1)]}),'a repeated satellite: '+name);
 }
 // Planet centers must not depend on the satellites, bit for bit.
 const planets=week.tracks.filter(t=>t.center===10);
 for(let s=0;s<=DAY;s+=97)for(const t of planets)check(place(s).get(t.id).every((v,k)=>v===position(math,t.states,t.step,s)[k]),'Planet moved: '+t.id);
 for(const t of [-1,-1e-9,end+.001,end+1,NaN,Infinity,-Infinity,null,undefined,'0'])check(rejects(()=>sample(t),RangeError),'Accepted time '+t);
 for(const [name,change] of Object.entries({
  frame:x=>x.frame='ECLIPTIC',units:x=>x.units='AU',epoch:x=>x.epochJD_TDB++,correction:x=>x.correction='LT',time:x=>x.time='UTC',
  source:x=>x.signature.source='other',version:x=>x.signature.version='2',method:x=>x.interpolation.position='linear'}))fault(name,change,load);
 for(const [name,change] of Object.entries({
  epoch:x=>x.epochJD_TDB++,time:x=>x.time='UTC',direction:x=>x.rotation.direction='body-fixed to ICRF',order:x=>x.rotation.order='w, x, y, z',none:x=>delete x.rotation}))
   fault('orientation '+name,change,turn);

 grids.forEach((grid,g)=>{
  const ref=refs[g],parentId=grid.parent,planet=find(parentId),tracks=week.tracks.filter(t=>t.center===parentId);
  check(['frame','epochJD_TDB','correction','units','time'].every(k=>week[k]===ref[k])&&ref.parent===parentId&&ref.step===180&&
   ref.references.map(r=>r.id).join()===tracks.map(t=>t.id).join(),'Reference grid');
  tracks.forEach(own=>{
   const {id,name}=own,at=(t,x=id)=>t.find(b=>b.id===x),other=tracks[(tracks.indexOf(own)+1)%tracks.length].id;
   const s=change=>t=>at(t).states=change(at(t).states);
   for(const [edit,change] of Object.entries({
    missing:t=>t.splice(t.indexOf(at(t)),1),duplicated:t=>t[t.indexOf(at(t,other))]=structuredClone(at(t)),renamed:t=>at(t).name='Moon',unknown:t=>at(t).id=999,
    wrongParent:t=>at(t).center=10,barycenter:t=>at(t).center=Math.floor(parentId/100),wrongTarget:t=>at(t).targetSolution='DE441',wrongCenter:t=>at(t).centerSolution='DE440',
    exchanged:t=>[at(t).states,at(t,other).states]=[at(t,other).states,at(t).states],reversed:s(v=>edits.reversed(v,6)),
    mirrored:s(v=>edits.mapped(v,6,r=>r.map((x,k)=>k<3?-x:x))),rows:s(v=>edits.swapped(v,6,50,51)),short:s(v=>v.slice(6)),long:s(v=>Float64Array.from([...v,...v.slice(-6)])),
    shortRow:s(v=>v.slice(1)),nan:s(v=>edits.set(v,46,NaN)),plainArray:s(v=>[...v]),noStates:t=>delete at(t).states,step:t=>at(t).step=at(t).step===600?1200:600,
    velocityUnits:s(v=>edits.mapped(v,6,r=>r.map((x,k)=>k<3?x:x*1000))),axes:t=>at(t).axesKm[1]=0,noAxes:t=>delete at(t).axesKm,radiusSource:t=>at(t).radiusSource='<b>unknown</b>',surface:t=>delete at(t).surface,
    url:t=>at(t).url=at(t).url.replace('500%40','%40'),raw:t=>at(t).raw=at(t,other).raw,hash:t=>at(t).sha256=''}))fault(name+' '+edit,(x,t)=>change(t),load);
   if(unturned.has(id)){
    const still={...find(501).orientation,frame:'IAU_'+name.toUpperCase(),states:Float64Array.from({length:676},(_,i)=>+(i%4===3))};
    for(const [edit,value] of Object.entries({borrowed:find(other).orientation,still,empty:{},none:null}))
     fault(name+' invented rotation '+edit,(x,t)=>at(t).orientation=value,turn);
    return;
   }
   // Another moon with the same number of rows, from another planet if this one has none.
   const {length}=own.orientation.states,donor=t=>[...t.filter(o=>o.center===parentId),...t.filter(o=>o.axesKm)].find(o=>o.id!==id&&o.orientation?.states.length===length)?.orientation;
   const q=change=>t=>at(t).orientation.states=change(at(t).orientation.states);
   for(const [edit,change] of Object.entries({
    missing:t=>t.splice(t.indexOf(at(t)),1),noOrientation:t=>delete at(t).orientation,frame:t=>at(t).orientation.frame='ICRF',model:t=>delete at(t).orientation.model,
    exchanged:t=>[at(t).orientation,at(t,other).orientation]=[at(t,other).orientation,at(t).orientation],
    ...donor(week.tracks)&&{exchangedStates:t=>{const a=at(t).orientation,b=donor(t);[a.states,b.states]=[b.states,a.states]}},
    reversed:q(v=>edits.reversed(v,4)),frozen:q(v=>edits.mapped(v,4,()=>[...v.subarray(0,4)])),
    inverse:q(v=>edits.mapped(v,4,([x,y,z,w])=>[-x,-y,-z,w])),sign:q(v=>edits.mapped(v,4,(r,i)=>i===50?r.map(x=>-x):r)),
    order:q(v=>edits.mapped(v,4,([x,y,z,w])=>[w,x,y,z])),norm:q(v=>edits.mapped(v,4,(r,i)=>i===9?r.map(x=>x*1.000001):r)),nan:q(v=>edits.set(v,29,NaN)),
    short:q(v=>v.slice(4)),long:q(v=>Float64Array.from([...v,...v.slice(-4)]))}))fault(name+' orientation '+edit,(x,t)=>change(t),turn);
  });

  // Spin axis of a body, along its rotation: the pole, reversed for a negative spin.
  const spin=id=>{const [a,b]=[0,600].map(t=>rows(axesAt(t).get(id))),s=Math.sign(dot(b[0],a[1])-dot(b[1],a[0]));return a[2].map(v=>v*s)};
  const normal=(a,b)=>{const n=cross(a,b);return n.map(v=>v/norm(n))};
  const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*180/Math.PI;
  const row0=[...planet.states.subarray(0,6)],sun=normal(row0.slice(0,3),row0.slice(3));
  for(const r of ref.references){
   const track=find(r.id),{states,name,id,step}=track,old=grid.tracks.find(t=>t.id===id),mm=limits[id],sunLimit=mm+parents[parentId];
   check(['name','center','targetSolution','centerSolution'].every(k=>r[k]===track[k])&&r.states.length===481&&r.direct.states.length===481&&
    r.direct.center===10&&r.direct.sunSolution===suns[parentId]&&planet.centerSolution===(suns[parentId]??track.targetSolution)&&r.midpoints.length===144&&r.knots.length===145,name+' reference');
   check([track,r].every(x=>!!x.orientation===!unturned.has(id))&&r.orientation?.frame===track.orientation?.frame,name+' lacks axes, or has invented ones');
   const hashes=[track,old,...week.rotation.kernels,r,r.direct,...(r.orientation?.sources??[])].map(s=>s.sha256);
   check(new Set(hashes).size===hashes.length,name+' reference shares a response with the production grid');
   // Kept knots are the source values. A longer step leaves former knots between them, within the limit.
   const kept=r.knots.map((row,i)=>[row,i*600]).filter(([,t])=>t%step===0),former=r.knots.map((row,i)=>[row,i*600]).filter(([,t])=>t%step);
   check(kept.length===DAY/step+1&&kept.every(([row,t])=>row.every((v,k)=>v===old.states[t/600][k]&&v===states[6*t/step+k])&&position(math,states,step,t).every((v,k)=>v===row[k])),name+' knots are not the source values');
   report.identicalKnots+=kept.length;
   const relative=(s,row)=>[diff(position(math,states,step,s),row),diff(velocity(track,s),row.slice(3))];
   const group=(set,limit)=>{
    const [mm,mm_s]=[0,1].map(k=>stats(set.map(e=>e[k])));
    check(set.length,name+' empty group');
    check(mm.max<=limit,`${name} ${mm.max} mm, limit ${limit}`);
    return {position_mm:mm,velocity_mm_s:mm_s};
   };
   const every=r.states.map((row,i)=>relative(i*180,row)),middle=r.midpoints.map((row,i)=>relative((i+.5)*600,row));
   // The viewer's own sum of planet and offset, against the moon queried directly from the Sun.
   const direct=r.direct.states.map((row,i)=>{
    const v=velocity(planet,i*180),o=velocity(track,i*180);
    return [diff(place(i*180).get(id),row),diff(v.map((x,k)=>x+o[k]),row.slice(3))];
   });
   const knot=(_,i)=>i*180%step===0,withheld=(_,i)=>!knot(_,i);
   // From the Sun, the planet's own step counts too.
   const both=(_,i)=>i*180%step===0&&i*180%planet.step===0,apart=(_,i)=>!both(_,i);
   const result={step,limit_mm:mm,knots:group(every.filter(knot),0),...former.length&&{formerKnots:group(former.map(([row,t])=>relative(t,row)),mm)},midpoints:group(middle,mm),withheld:group(every.filter(withheld),mm),
    sun_limit_mm:sunLimit,sunKnots:group(direct.filter(both),parents[parentId]),sunEndpoints:group([direct[0],direct.at(-1)],parents[parentId]),sunWithheld:group(direct.filter(apart),sunLimit)};
   if(r.orientation){
    const seen=r.orientation.axes.map(a=>{const x=a.slice(0,3),z=a.slice(3);return [...x,...cross(z,x),...z]});
    check(seen.length===481&&seen.every(a=>shape(a)<1e-9),name+' reference axes');
    const at=t=>axesAt(t).get(id),turnKnot=(_,i)=>i*180%track.orientation.step===0,errors=seen.map((a,i)=>arcsec(at(i*180),a));
    const axes=result.arcsec={knots:stats(errors.filter(turnKnot)),withheld:stats(errors.filter((_,i)=>!turnKnot(_,i))),endpoints:stats([errors[0],errors.at(-1)])};
    for(const [set,{max}] of Object.entries(axes))check(max<=ARC,name+' '+set+' '+max+' arcsec');
    let worst=0;
    for(let s=0;s<=86400;s+=30)worst=Math.max(worst,shape(at(s)));
    check(worst<=MATRIX,name+' matrix error '+worst);
    result.matrixError=worst;
    // The comparison must notice a one second error and an inverted matrix.
    check(Math.min(...seen.slice(0,-1).map((a,i)=>arcsec(at(i*180+1),a)))>ARC&&
     Math.min(...seen.map((a,i)=>{const [x,y,z]=rows(at(i*180));return arcsec([0,1,2].flatMap(k=>[x[k],y[k],z[k]]),a)}))>ARC,name+' comparison is blind');
   }
   check(Math.max(...r.states.slice(0,-1).map((row,i)=>-diff(position(math,states,step,i*180+1),row)))<-sunLimit,name+' position comparison is blind');
   // Direction of the orbit, from the reference and from the viewer's own positions.
   const offset=t=>{const p=place(t);return p.get(id).map((v,k)=>v-p.get(parentId)[k])};
   const known=normal(r.states[0].slice(0,3),r.states[0].slice(3)),moved=normal(offset(0),offset(600)),axis=spin(parentId);
   check(angle(known,moved)<.1&&angle(known,normal(offset(600),offset(0)))>179,name+' orbits the wrong way');
   const orbit=result.orbit_deg={toPlanetSpin:angle(moved,axis),toPlanetOrbit:angle(moved,sun)};
   check((orbit.toPlanetSpin>90)===retrograde.has(id),name+' sense of motion '+orbit.toPlanetSpin);
   if(parentId===799)check(orbit.toPlanetOrbit>90,name+' orbit is not tilted '+orbit.toPlanetOrbit);
   // All of these but Nereid keep one side to their planet, so they spin the way they orbit.
   if(!unturned.has(id))check((orbit.toOwnSpin=angle(moved,spin(id)))<3,name+' spin and orbit '+orbit.toOwnSpin);
   report[name]=result;
  }
 });
 return {refused:count(),...report};
}
const output=document.querySelector('pre');
try{
 const files=[599,699,799,899].map(id=>`satellites-${id}.json`),math=await mathOf();
 const [real,grids,refs]=await Promise.all([openWeek(math),...['','check-'].map(p=>Promise.all(files.map(f=>json(p+f))))]);
 output.textContent='PASS\n'+JSON.stringify(verify(math,real,grids,refs),null,1);
}catch(e){output.textContent='FAIL '+e.message+'\n'+e.stack;console.error(e)}
