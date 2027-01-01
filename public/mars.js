// Positions of every body in one week of the ephemeris. (The name dates from the first system shown.)
// Cubic Hermite in km from the center named in the file. Use Blood's f64 difference/dot
// primitive before translating to the much larger solar coordinates.
// states: x, y, z, vx, vy, vz per row; seconds count from the first row.
export function position(math,states,step,seconds){
 const last=states.length/6-1;
 if(!Number.isFinite(seconds)||seconds<0||seconds>last*step)
  throw new RangeError("Time outside ephemeris");
 const i=Math.min(Math.floor(seconds/step),last-1);
 if(seconds===last*step)return [...states.subarray(6*last,6*last+3)]; // The next week starts here.
 const a=6*i,b=a+6,t=seconds/step-i,u=1-t;
 return [0,1,2].map(k=>states[a+k]+math.sky_relative(
  states[b+k],states[a+k+3],states[b+k+3],states[a+k],0,0,t*t*(1+2*u),step*t*u*u,-step*t*t*u));
}

// Everything the viewer shows, in the order of the files: center, solutions of the body and of
// its center, and rotation frame. A body without a frame has no rotation here and must carry none.
// km bounds the distance from the center, with a margin around periapsis and apoapsis. It only
// catches swapped tracks and never enters a position.
const AU=149597870.7;
export const bodies=new Map([
 [199,{name:'Mercury',center:10,target:'DE441',source:'DE441',km:[.3*AU,.47*AU],frame:'IAU_MERCURY'}],
 [299,{name:'Venus',center:10,target:'DE441',source:'DE441',km:[.71*AU,.735*AU],frame:'IAU_VENUS'}],
 [399,{name:'Earth',center:10,target:'DE441',source:'DE441',km:[.98*AU,1.02*AU],frame:'ITRF93'}],
 [301,{name:'Moon',center:399,target:'DE441',source:'DE441',km:[350000,412000],frame:'MOON_ME'}],
 [499,{name:'Mars',center:10,target:'mar099',source:'DE441',km:[1.37*AU,1.68*AU],frame:'IAU_MARS'}],
 [401,{name:'Phobos',center:499,target:'mar099',source:'mar099',km:[9100,9650],bend:.002}],
 [402,{name:'Deimos',center:499,target:'mar099',source:'mar099',km:[23300,23600]}],
 ...[
  [599,'Jupiter','jup365_merged','jup365_merged',[4.9,5.5],[
   [501,'Io',415000,430000],[502,'Europa',655000,690000],[503,'Ganymede',1060000,1080000],[504,'Callisto',1860000,1905000]]],
  [699,'Saturn','sat441l','DE441',[8.9,10.2],[
   [601,'Mimas',180000,191000],[602,'Enceladus',234000,242000],[603,'Tethys',291000,298000],[604,'Dione',373000,381000],
   [605,'Rhea',523000,531000],[606,'Titan',1180000,1265000],[608,'Iapetus',3440000,3680000]]],
  [799,'Uranus','ura184_merged','ura184_merged',[18.2,20.2],[
   [705,'Miranda',128500,131500],[701,'Ariel',189500,192500],[702,'Umbriel',263000,269000],
   [703,'Titania',433000,440000],[704,'Oberon',578000,589000]]],
  // Nereid's orbit is very eccentric: 1.40 to 9.63 million km over the year from the epoch,
  // in hourly Horizons rows. It has no IAU rotation model.
  [899,'Neptune','nep098_merged','nep098_merged',[29.7,30.5],[[801,'Triton',353000,356500],[802,'Nereid',1350000,9700000]]]
 ].flatMap(([id,name,target,sun,au,moons])=>[
  [id,{name,center:10,target,source:sun,km:au.map(x=>x*AU),frame:'IAU_'+name.toUpperCase()}],
  ...moons.map(([moon,title,...km])=>[moon,{name:title,center:id,target,source:target,km,
   frame:title==='Nereid'?undefined:'IAU_'+title.toUpperCase()}])])
]);
export const WEEK=604800,WEEKS=13,DURATION=WEEK*WEEKS;

// Every step must agree with its own velocities: within 0.1% by the trapezoid rule, which is off by
// up to 0.02% for these orbits, and by 0.16% for Phobos, which turns 8 degrees per step.
// Rejects reversed time, exchanged rows and wrong units.
function moving(states,step,{km:[near,far],bend=.001}){
 for(let i=0;i<states.length;i+=6){
  const r=Math.hypot(states[i],states[i+1],states[i+2]);
  if(!(r>near&&r<far))return false;
  if(i===0)continue;
  let error=0,moved=0;
  for(let k=0;k<3;k++){
   const d=states[i+k]-states[i+k-6];
   moved+=d*d;error+=(d-step*(states[i+k-3]+states[i+k+3])/2)**2;
  }
  if(!(error<bend*bend*moved))return false;
 }
 return states.every(Number.isFinite);
}

// One week: the manifest's description of each body with that week's rows.
// Returns heliocentric km for all bodies at the same second of the whole coverage.
export function positionSampler(math,week){
 const {start,end,tracks}=week??{};
 if(week?.signature?.source!=='NASA/JPL Horizons API'||week.signature.version!=='1.2'||
    week.frame!=='ICRF'||week.units!=='km, km/s'||week.correction!=='NONE'||week.epochJD_TDB!==2461403.5||
    week.time!=='TDB seconds from epoch'||week.week!==WEEK||week.duration!==DURATION||
    week.interpolation?.position!=='cubic Hermite'||!Number.isInteger(start/WEEK)||start<0||end!==start+WEEK||end>DURATION||
    !Array.isArray(tracks)||tracks.length!==bodies.size||tracks.map(t=>t?.id).join()!==[...bodies.keys()].join())
  throw Error('Incompatible ephemeris');
 for(const t of tracks){
  const body=bodies.get(t.id);
  if(t.name!==body.name||t.center!==body.center||t.targetSolution!==body.target||t.centerSolution!==body.source||
     ![600,1200,1800].includes(t.step)||t.raw!==`cache/jpl/13w-${t.id}-${t.center}-${t.step/60}m.json`||!/^[a-f0-9]{64}$/.test(t.sha256)||
     typeof t.url!=='string'||!t.url.startsWith('https://ssd.jpl.nasa.gov/api/horizons.api?')||
     !['COMMAND=%27'+t.id+'%27','CENTER=%27500%40'+t.center+'%27','STEP_SIZE='+t.step/60+'m','REF_PLANE=FRAME','REF_SYSTEM=ICRF','TIME_TYPE=TDB','VEC_CORR=NONE','OUT_UNITS=KM-S']
      .every(part=>t.url.split('?')[1].split('&').includes(part))||
     !(t.states instanceof Float64Array)||t.states.length!==(WEEK/t.step+1)*6||!moving(t.states,t.step,body))
   throw Error('Incompatible positions of '+body.name);
  // Sizes and surfaces of the moons that are not in the snapshot.
  if(t.center!==10&&t.center!==399&&!(Array.isArray(t.axesKm)&&t.axesKm.length===3&&t.axesKm.every(v=>Number.isFinite(v)&&v>0)&&
     (t.center===499||t.radiusSource==='NAIF pck00011.tpc, IAU 2015'&&t.surface==='neutral.png')))
   throw Error('Incompatible dimensions of '+body.name);
 }
 return {
  start,end,
  // Path of each body from its own center over a TDB day of this week: 145 points, 600 s apart.
  paths:day=>new Map(tracks.map(t=>[t.id,Array.from({length:145},(_,i)=>position(math,t.states,t.step,day*86400+i*600-start))])),
  sample(seconds){
   const result=new Map();
   for(const t of tracks){
    // A center always comes before its satellites.
    const own=position(math,t.states,t.step,seconds-start),parent=result.get(t.center);
    result.set(t.id,parent?parent.map((v,k)=>v+own[k]):own);
   }
   return result;
  }
 };
}
