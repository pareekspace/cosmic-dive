// All 13 weekly files and the engine that reads them: withheld Horizons vectors and axes, edges
// and seams, damaged files, races and UTC. Agreement with the same solutions tests software only.
import {openEphemeris,createClock,unpack,weekSampler,weekOf} from './ephemeris.js?v=week1';
import {positionSampler,position,WEEK,WEEKS} from './mars.js?v=week1';
import {orientationSampler} from './orientation.js?v=week1';
import {sha256,digest} from './sha256.js?v=week1';
import {toUTC,fromUTC,textUTC,dayOf,dateOf,dayFrom,TDB_UTC} from './time.js?v=week1';
import {openWeek,mathOf,json,read,mm,stats,velocity,arcsec,cross,shape,seeded,edits,refuser,check,bodies,DURATION,DAY,MANIFEST} from './verify-tools.js?v=week1';

// Limits fixed by SS-02, SS-04A and SS-05, in mm and mm/s from the body's own center.
const limits={199:[1,.01],299:[1,.01],399:[1,.01],301:[10,.01],499:[1],401:[20000],402:[200],599:[3,.02],699:[5,.03],799:[8,.04],899:[10,.05],
 501:[837],502:[85.1],503:[10],504:[10],601:[5100],602:[1320],603:[439],604:[129],605:[24.1],606:[10],608:[10],
 701:[89.7],702:[17.5],703:[10],704:[10],705:[620],801:[10],802:[10]};
const halfRMS=new Set([199,299,599,699,799,899]); // SS-04A also limits the RMS, to half.
const ARC=.01,MATRIX=1e-12,ROWS=299,STEP=26340;
const bits=v=>[...new BigUint64Array(Float64Array.from(v).buffer)].join();
const same=({positions,orientations})=>[...positions,...orientations].map(([id,v])=>id+':'+bits(v)).join(';');
const report=document.querySelector('pre'),out={};

async function refused(run,expected,name){
 let error;
 try{await run()}catch(e){error=e}
 check(error,'Accepted '+name);check(expected.test(error.message),name+' stopped by '+error);
}

// Published vectors (FIPS 180-4 examples), then the browser's own digest at every padding length.
async function hashing(){
 const text=new TextEncoder(),known=[['','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['abc','ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
  ['abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq','248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'],
  ['a'.repeat(1e6),'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0']];
 for(const [message,hash] of known)check(sha256(text.encode(message))===hash&&await digest(text.encode(message),null)===hash,'SHA-256 of '+message.slice(0,9));
 check(crypto.subtle,'crypto.subtle is missing here');
 let compared=0;
 for(const size of [...Array(130).keys(),65535,65536,1300000]){
  const bytes=new Uint8Array(size).map((_,i)=>i*31+size);
  check(sha256(bytes)===await digest(bytes,crypto.subtle),'SHA-256 of '+size+' bytes');compared++;
 }
 return {published:known.length,againstBrowser:compared};
}

function withheld(math,weeks,reference){
 const at=t=>weeks[weekOf(t)],worst={};
 const rows={position:0,offKnot:0,direct:0,axes:0,kernel:0};
 check(reference.references.map(r=>r.id).join()===[...bodies.keys()].join(),'Reference bodies');
 const used=new Set(weeks[0].week.tracks.flatMap(t=>[t.sha256,...(t.orientation?.sources??[]).map(s=>s.sha256)]));
 for(const r of reference.references){
  const {id,name,relative,direct,axes,kernel}=r,[limit,speed]=limits[id],own=weeks.map(w=>w.track(id)),{step}=own[0];
  check(r.center===own[0].center&&own.every(t=>t.limit_mm===limit&&t.limit_mm_s===speed),name+' limits');
  for(const s of [relative,direct,...axes?.sources??[]].filter(Boolean))check(s.sha256&&!used.has(s.sha256),name+' reference shares a response with the data');
  // The body from its own center, with the viewer's own cubic.
  check(relative.states.length===ROWS&&relative.step===STEP&&relative.first+(ROWS-1)*STEP===DURATION,name+' withheld coverage');
  const errors=relative.states.map((row,i)=>{
   const t=relative.first+i*STEP,w=weekOf(t),s=t-w*WEEK;
   return {t,off:s%step!==0,mm:mm(position(math,own[w].states,step,s),row),mm_s:mm(velocity(own[w],s),row.slice(3)),
    way:mm(position(math,own[w].states,step,Math.max(0,s-1)),row)};
  });
  const off=errors.filter(e=>e.off),subset=seeded(off,32),result=out[name]={limit_mm:limit,rows:ROWS,offKnot:off.length};
  check(off.length>=199&&new Set(off.map(e=>weekOf(e.t))).size===WEEKS,name+' withheld rows off a knot: '+off.length);
  for(const [set,list] of Object.entries({all:errors,offKnot:off,seeded:subset,end:errors.slice(-1)})){
   const p=stats(list.map(e=>e.mm)),v=stats(list.map(e=>e.mm_s));
   check(p.max<=limit&&(!halfRMS.has(id)||p.rms<=limit/2),`${name} ${set} ${p.max} mm, RMS ${p.rms}, limit ${limit}`);
   check(!speed||v.max<=speed&&(!halfRMS.has(id)||v.rms<=speed/2),`${name} ${set} ${v.max} mm/s, limit ${speed}`);
   result[set]={mm:p.max,rms:p.rms,mm_s:v.max};
  }
  result.ratio=result.all.mm/limit;
  // The comparison must notice a clock that is one second late.
  check(Math.min(...errors.map(e=>e.way))>limit,name+' position comparison is blind');
  rows.position+=ROWS;rows.offKnot+=off.length;
  if(r.center!==10){
   // The viewer's own sum of planet and offset, against the satellite queried from the Sun.
   check(direct.states.length===ROWS&&direct.first===0,name+' Sun-centered coverage');
   const total=limit+limits[r.center][0],sums=stats(direct.states.map((row,i)=>mm(at(i*STEP).sample(i*STEP).positions.get(id),row)));
   check(sums.max<=total,`${name} from the Sun ${sums.max} mm, limit ${total}`);
   result.sun={limit_mm:total,mm:sums.max,rms:sums.rms};rows.direct+=ROWS;
  }else check(!direct,name+' has an unexpected table');
  if(!own[0].orientation){check(!axes,name+' axes');continue}
  // Reference rows are +X and +Z; +Y was requested once per system and checked when the file was made.
  const known=axes.states.map(a=>{const x=a.slice(0,3),z=a.slice(3);return [...x,...cross(z,x),...z]});
  const turns=known.map((a,i)=>{
   const t=axes.first+i*axes.step,m=at(t).sample(t).orientations.get(id);
   check(shape(a)<1e-9&&shape(m)<=MATRIX,name+' axes at '+t);
   return {t,off:t%own[0].orientation.step!==0,arc:arcsec(m,a),late:t<DURATION-1?arcsec(at(t+1).sample(t+1).orientations.get(id),a):Infinity};
  });
  const between=turns.filter(e=>e.off),angles=stats(turns.map(e=>e.arc));
  check(between.length>=24&&new Set(between.map(e=>weekOf(e.t))).size===WEEKS,name+' withheld axes: '+between.length);
  check(angles.max<=ARC,name+' '+angles.max+' arcsec');
  check(Math.min(...turns.map(e=>e.late))>ARC,name+' axis comparison is blind');
  result.arcsec={rows:turns.length,offKnot:between.length,max:angles.max,rms:angles.rms};rows.axes+=turns.length;
  if(kernel){
   const list=kernel.states.map((a,i)=>arcsec(at(i*STEP).sample(i*STEP).orientations.get(id),[...a.slice(0,3),...cross(a.slice(3),a.slice(0,3)),...a.slice(3)]));
   const last=(list.length-1)*STEP;
   check(kernel.until===88*DAY&&last<kernel.until&&last+STEP>=kernel.until&&list.length>=280,'Earth kernel coverage');
   check(stats(list).max<=kernel.limit_arcsec&&kernel.limit_arcsec===.1,'Earth against ITRF93 kernel '+stats(list).max);
   result.kernel_arcsec={rows:list.length,max:stats(list).max,note:'27 to 30 Mar 2027 has only the same-source check'};rows.kernel+=list.length;
  }
 }
 return rows;
}

function edges(weeks){
 let seams=0,outside=0,turned=0;
 for(let i=1;i<WEEKS;i++){
  const t=i*WEEK,[a,b]=[weeks[i-1],weeks[i]],[p,q]=[a.sample(t),b.sample(t)];
  for(const {id,name} of a.week.tracks){
   const [x,y]=[a,b].map(w=>w.track(id));
   check(bits(p.positions.get(id))===bits(q.positions.get(id)),name+' jumps at '+t);
   check(bits(x.states.slice(-6))===bits(y.states.slice(0,6)),name+' velocity jumps at '+t);
   // Both sides of the seam, a second away, agree with the velocity there.
   const v=[...y.states.subarray(3,6)],before=position(MATH,x.states,x.step,WEEK-1),after=position(MATH,y.states,y.step,1);
   check(mm(after.map((n,k)=>n-before[k]),v.map(n=>2*n))<1000,name+' velocity across '+t);
   if(!x.orientation)continue;
   // The same quaternion with the same sign.
   check(bits(x.orientation.states.slice(-4))===bits(y.orientation.states.slice(0,4)),name+' quaternion at '+t);
   const m=p.orientations.get(id),n=q.orientations.get(id);
   check(m.every((e,k)=>Math.abs(e-n[k])<=MATRIX),name+' turns at '+t);turned++;
  }
  for(const s of [t-1e-6,t+WEEK+1e-6]){let e;try{b.sample(s)}catch(x){e=x}check(e instanceof RangeError,'Week '+i+' answered '+s);outside++}
  seams++;
 }
 check(seams===12&&turned===12*26,'Seams '+seams+', rotations '+turned);
 return {seams,seamRotations:turned,outside};
}
let MATH;

async function access(math,manifest,weeks){
 const engine=await openEphemeris(math,{read}),result={};
 for(const t of [-1,-1e-9,DURATION+1e-3,DURATION+1,NaN,Infinity,null,undefined,'0']){
  await refused(()=>engine.load(t),/^No data at this time\. Coverage: 29 Dec 2026 to 30 Mar 2027/,'time '+t);
  await refused(async()=>engine.sample(t),/^No data at this time/,'sample '+t);
 }
 await refused(async()=>engine.sample(0),/not loaded/,'a week that is not loaded');
 // A direct load of the week, against the engine at seeded times, in any order.
 const times=[0,DURATION,...seeded(Array.from({length:DURATION/60},(_,i)=>i*60+7),32)];
 let most=0;
 for(const t of times){
  await engine.load(t);
  check(same(engine.sample(t))===same(weeks[weekOf(t)].sample(t)),'Seek differs at '+t);
  engine.surround(t);most=Math.max(most,engine.held().length);
  check(engine.held().every(i=>Math.abs(i-weekOf(t))<=1),'Held '+engine.held()+' at '+t);
 }
 result.seeks=times.length;
 // Playback from week to week, and back: only the week shown and its neighbors stay.
 for(const i of [0,1,2,3,4,5,4,3]){
  await engine.load(i*WEEK+9,i*WEEK);engine.surround(i*WEEK+9);
  check(engine.held().join()===[i-1,i,i+1].filter(n=>n>=0).join(),'Held '+engine.held()+' in week '+i);
  await until(()=>engine.held().every(n=>engine.ready(n*WEEK)),'Neighbors of week '+i); // So that the next step needs no load.
 }
 // Evicted and loaded again: the same bits.
 await engine.load(1234);const before=same(engine.sample(1234));engine.surround(1234);
 await engine.load(6*WEEK);engine.surround(6*WEEK);
 check(!engine.held().includes(0)&&!engine.ready(1234),'Week 0 is still held');
 await engine.load(1234);check(same(engine.sample(1234))===before,'Week 0 differs after its return');
 const bytes=manifest.weeks.map(w=>w.bytes),three=Math.max(...bytes.slice(1).map((_,i)=>bytes[i]+bytes[i+1]+(bytes[i+2]??0)));
 check(most===3&&three<=4e6&&Math.max(...bytes)<=1.3e6,'Memory '+most+' weeks, '+three+' bytes');
 const start=(await read('ephemeris/manifest.json')).length+bytes[0];
 check(start<=1.5e6,'Startup '+start);
 return {...result,held:most,heldBytes:three,weekBytes:bytes[0],startupBytes:start};
}

// Trails and arcs: one TDB day at 600 s. On the first day they are those of the earlier tasks.
function trails(weeks,old){
 let days=0,points=0;
 for(let d=0;d<91;d++){
  const w=weeks[weekOf(d*DAY)],paths=w.paths(d);
  check(paths.size===29&&[...paths.values()].every(p=>p.length===145),'Trails of day '+d);
  for(const i of [0,71,144]){
   const {positions}=w.sample(d*DAY+i*600);
   for(const [id,path] of paths){
    const c=w.track(id).center,own=positions.get(id).map((v,k)=>c===10?v:v-positions.get(c)[k]);
    check(mm(own,path[i])<1,'Trail of '+id+' on day '+d+' at '+i); // Only the rounding of a sum far from the Sun.
   }
  }
  days++;
 }
 const first=weeks[0].paths(0);
 for(const {id,name,states} of old){
  check(states.length===145,name+' fixture');
  states.forEach((row,i)=>{const e=mm(row,first.get(id)[i]);check(e<=limits[id][0],name+' first trail '+e+' mm at '+i);points++});
 }
 check(days===91&&points===29*145,'Trail cases '+days+', '+points);
 return {days,pointsOfTheFirstDay:points};
}

// Damaged files behind the unchanged manifest, with the browser's digest and with the one in JS.
async function faults(math,weeks,manifest){
 const raw=await read('ephemeris/manifest.json'),files=await Promise.all([0,1].map(i=>read('ephemeris/'+manifest.weeks[i].file)));
 const edited=change=>{const bytes=files[0].slice(),week=unpack(manifest,0,bytes);change(id=>week.tracks.find(t=>t.id===id));return bytes};
 const reversed=t=>t.states.set(edits.mapped(edits.reversed(t.states,6),6,r=>r.map((v,k)=>k<3?v:-v)));
 const damage={
  missing:()=>{throw Error('Unavailable: ephemeris/week-00.bin')},
  truncated:()=>files[0].slice(0,-8),empty:()=>new Uint8Array(),longer:()=>{const b=new Uint8Array(files[0].length+8);b.set(files[0]);return b},
  'one flipped bit':()=>{const b=files[0].slice();b[b.length>>1]^=1;return b},'last bit':()=>{const b=files[0].slice();b[b.length-1]^=128;return b},
  "another week's file":()=>files[1].slice(),
  'reversed orbit of the Moon':()=>edited(of=>reversed(of(301))),'reversed orbit of Io':()=>edited(of=>reversed(of(501))),
  // Turns 1% too fast from the first row on, about its own pole.
  'Moon rate error of 1%':()=>edited(of=>{
   const {states,step}=of(301).orientation;
   for(let i=0;i<states.length;i+=4){
    const a=.01*13.17636*Math.PI/180*i/4*step/DAY/2,[x,y,z,w]=states.subarray(i,i+4),s=Math.sin(a),c=Math.cos(a);
    states.set([c*x+s*y,c*y-s*x,c*z-s*w,c*w+s*z],i);
   }
  })
 };
 const list={};
 for(const [name,make] of Object.entries(damage)){
  for(const subtle of [undefined,null]){
   const engine=await openEphemeris(math,{subtle,read:async url=>url.endsWith('week-00.bin')?make():read(url)});
   await refused(()=>engine.load(0),name==='missing'?/^Unavailable/:/^week-00\.bin is damaged/,name);
   check(!engine.ready(0)&&!engine.held().includes(0),name+' was kept');
   await engine.load(WEEK);check(engine.ready(WEEK),'Another week after '+name);
  }
  // Without the hash: does the content alone give it away? Reported only.
  if(name!=='missing'){
   let seen='the hash only';
   try{weekSampler(math,unpack(manifest,0,make()))}catch(e){seen='the hash, and '+e.message}
   list[name]='refused by '+seen;
  }else list[name]='refused';
 }
 // The manifest itself.
 const text=new TextDecoder().decode(raw),altered=(from,to)=>{const s=text.replace(from,to);check(s!==text,'Manifest edit '+from);return new TextEncoder().encode(s)};
 const flipped=raw.slice();flipped[raw.length>>1]^=1;
 for(const [name,bytes] of Object.entries({'manifest with a flipped bit':flipped,'manifest with a wrong solution':altered('"mar099"','"mar097"'),'truncated manifest':raw.slice(0,-1)}))for(const subtle of [undefined,null]){
  await refused(()=>openEphemeris(math,{subtle,read:async url=>url.endsWith('manifest.json')?bytes:read(url)}),/^The ephemeris manifest is damaged/,name);
  list[name]='refused';
 }
 // Even if the pin were updated with it, the viewer refuses a wrong solution.
 const wrong=altered('"mar099"','"mar097"'),engine=await openEphemeris(math,{pin:sha256(wrong),read:async url=>url.endsWith('manifest.json')?wrong:read(url)});
 await refused(()=>engine.load(0),/^Incompatible positions of Mars/,'a pinned manifest with a wrong solution');
 list['wrong solution in a pinned manifest']='refused';
 // Another week's rotation in place of this one: the expected poles follow the date.
 const neighbors={601:0,603:0,705:0},tried={...neighbors};
 for(let i=0;i<WEEKS;i++)for(const j of [i-1,i+1])if(j>=0&&j<WEEKS)for(const id of [601,603,705]){
  const own=weeks[i],week={...own.week,tracks:own.week.tracks.map(t=>t.id===id?{...t,orientation:{...t.orientation,states:weeks[j].track(id).orientation.states}}:t)};
  tried[id]++;
  try{orientationSampler(math,week)}catch(e){check(/^Incompatible orientation/.test(e.message),e);neighbors[id]++}
 }
 check(tried[601]===24&&neighbors[601]===24,'Mimas accepts a neighboring week: '+neighbors[601]+' of '+tried[601]+' refused');
 list['rotation of a neighboring week refused']=`Mimas ${neighbors[601]}, Tethys ${neighbors[603]}, Miranda ${neighbors[705]} of 24`;
 // Today's tables, held fixed, would refuse the end of coverage.
 let fixed=0;
 for(const id of [601,603,705]){
  const own=weeks[12],week={...own.week,tracks:own.week.tracks.map(t=>t.id===id?{...t,orientation:{...t.orientation,expected:t.orientation.expected.map((_,i,all)=>all[0])}}:t)};
  await refused(async()=>orientationSampler(math,week),/^Incompatible orientation/,'a fixed pole of '+id);fixed++;
 }
 list['poles fixed at the first date']='refuse correct data at the end: '+fixed;
 return list;
}

// Reads that finish only when told to.
function slow(){
 const waiting=[];
 return {waiting,signals:waiting.signals=[],read(url,signal){
  if(url.endsWith('manifest.json'))return read(url);
  return new Promise((resolve,reject)=>{
   const entry={index:+url.match(/\d+/)[0],signal,finish:async()=>resolve(await read(url)),fail:()=>reject(Error('Unavailable: '+url))};
   waiting.push(entry);
   signal.addEventListener('abort',()=>{entry.aborted=true;reject(new DOMException('Aborted','AbortError'))});
  });
 }};
}
const pause=(ms=30)=>new Promise(r=>setTimeout(r,ms));
async function until(ready,what){for(let i=0;i<300&&!ready();i++)await pause(10);check(ready(),what)}

async function races(math){
 const net=slow(),engine=await openEphemeris(math,{read:net.read}),done=[],moves=[];
 const next=index=>net.waiting.find(e=>e.index===index&&!e.aborted&&!e.over);
 const finish=async index=>{await until(()=>next(index),'Week '+index+' was not asked for');const e=next(index);e.over=true;await e.finish();await pause()};
 const fail=async index=>{await until(()=>next(index),'Week '+index+' was not asked for');const e=next(index);e.over=true;e.fail();await pause()};
 const first=engine.load(0);await finish(0);await first;
 const clock=createClock(engine,{moved:t=>{engine.sample(t);moves.push(t)}});
 // A newer seek cancels an older one, whichever file arrives first.
 const old=clock.seek(5*WEEK+100),new_=clock.seek(9*WEEK+200);
 const five=net.waiting.find(e=>e.index===5);
 check(five.aborted&&clock.waiting===9*WEEK+200&&clock.seconds===0,'The older seek goes on');
 five.finish();await finish(9);
 check(await old===false&&await new_===true&&clock.seconds===9*WEEK+200&&moves.join()===''+(9*WEEK+200),'Newer seek: '+moves);
 done.push('newer seek cancels older');
 // Back to a loaded week while another is on its way.
 const away=clock.seek(2*WEEK),back=clock.seek(9*WEEK+300);
 check(await back&&clock.seconds===9*WEEK+300,'Return');
 if(next(2))await finish(2);
 check(await away===false&&clock.seconds===9*WEEK+300&&clock.waiting===null,'A cancelled seek moved the clock');
 done.push('cancelled seek cannot move the clock');
 // Playback reaches a week that has not arrived: it holds the last valid time, still playing.
 const end=10*WEEK;
 clock.seek(end-30);clock.play(true);clock.advance(60);
 check(clock.seconds===end-30&&clock.waiting===end+30&&clock.playing,'Playback passed the seam without data');
 clock.advance(60);clock.advance(60);clock.advance(12); // Also a step that ends before the seam.
 check(clock.seconds===end-30&&clock.waiting===end+30,'Playback moved while waiting');
 await finish(10);
 check(clock.seconds===end+30&&clock.waiting===null&&clock.playing,'Playback did not go on: '+clock.seconds);
 clock.advance(60);check(clock.seconds===end+90,'Playback stalled');
 done.push('playback waits at a seam and goes on');
 // The next week fails in the background: this one plays on, then asks again at the seam.
 await fail(11);
 clock.advance(60);check(clock.seconds===end+150&&!clock.problem&&clock.playing,'A background failure disturbed playback');
 clock.seek(11*WEEK-30);clock.play(true);clock.advance(60);
 check(clock.waiting===11*WEEK+30,'The failed week was not asked for again');
 await fail(11);
 check(clock.seconds===11*WEEK-30&&!clock.playing&&clock.waiting===null&&/^No data for 16 Mar 2027 to 22 Mar 2027: Unavailable/.test(clock.problem),'Failure at the seam: '+clock.problem);
 clock.advance(60);check(clock.seconds===11*WEEK-30,'The clock ran without data');
 done.push('failure of the next week while this one plays, then a stop at the seam');
 clock.play(true);check(clock.problem==='','Old problem still shown');clock.advance(60);await finish(11);
 check(clock.seconds===11*WEEK+30&&clock.playing,'Retry after a failure');
 done.push('retry after failure');
 // Pausing while waiting stays paused, and the late file does not move the clock.
 clock.seek(12*WEEK-30);clock.play(true);clock.advance(60);clock.play(false);
 if(next(12))await finish(12);
 check(clock.seconds===12*WEEK-30&&!clock.playing&&clock.waiting===null,'Pause while waiting');
 done.push('pause while waiting');
 // The end of coverage, and replay.
 clock.seek(DURATION-30);clock.play(true);clock.advance(60);
 check(clock.seconds===DURATION&&!clock.playing,'End of coverage');
 clock.advance(60);check(clock.seconds===DURATION,'Extrapolated');
 clock.play(true);await finish(0);check(clock.seconds===0&&clock.playing,'Replay');
 done.push('end of coverage and replay');
 for(const t of [-1,DURATION+1,NaN]){let e;try{clock.seek(t)}catch(x){e=x}check(e instanceof RangeError&&clock.seconds===0,'Clock took '+t)}
 check(done.length===7,'Races '+done.length);
 return done;
}

function times(manifest){
 const {samples,tdbMinusUtc}=manifest.utc;
 // Horizons: both ends of coverage and the first of each month.
 check(tdbMinusUtc===TDB_UTC&&samples.length===7&&samples.every(([,v])=>Math.abs(v-TDB_UTC)<.002),'TDB-UTC '+samples);
 for(const [t,text] of [[0,'28 Dec 2026 23:58:50'],[DURATION,'29 Mar 2027 23:58:50'],
  // A day boundary in UTC, from both sides, and the new year.
  [69.184,'29 Dec 2026 00:00:00'],[69.183,'28 Dec 2026 23:59:59'],[3*DAY+69.184,'1 Jan 2027 00:00:00'],[3*DAY+69.183,'31 Dec 2026 23:59:59'],
  [manifest.earthOrientation.longRangeFrom,'26 Mar 2027 00:00:00']])check(textUTC(t)===text,t+' s is '+textUTC(t));
 let trips=0;
 for(const t of [0,DURATION,...seeded(Array.from({length:DURATION},(_,i)=>i+.25),1000)]){check(Math.abs(fromUTC(toUTC(t))-t)<5.1e-4,'Round trip '+t);trips++}
 check(dayOf(DURATION,DURATION)===90&&dateOf(90)==='2027-03-29'&&dayOf(DAY,DURATION)===1&&dayOf(DAY-1e-6,DURATION)===0,'Days');
 for(let d=0;d<91;d++)check(dayFrom(dateOf(d))===d&&weekOf(d*DAY)===weekOf((d+1)*DAY-1),'Day '+d+' crosses a week');
 check(dayFrom('2026-12-28')===-1&&dayFrom('2027-03-30')===91&&isNaN(dayFrom(''))&&isNaN(dayFrom('2027-02-30')),'Dates outside coverage');
 return {horizonsSamples:samples.length,roundTrips:trips,days:91};
}

// Counts of cases are checked in each part, and all must have run.
try{
 const math=MATH=await mathOf(),reference=await json('check-ephemeris.json'),weeks=[];
 const [earth,mars,planets,...moons]=await Promise.all(['earth','mars','planets',...[599,699,799,899].map(i=>'satellites-'+i)].map(f=>json(f+'.json')));
 const old=[earth.planet,mars.planet,...planets.planets,...[earth,mars,...moons].flatMap(g=>g.tracks)];
 for(let i=0;i<WEEKS;i++)weeks.push(await openWeek(math,i));
 const {manifest,week}=weeks[0];
 check(['epochJD_TDB','frame','units','correction','time','duration'].every(k=>reference[k]===week[k]),'Reference grid');
 const result={hashing:await hashing(),withheldRows:withheld(math,weeks,reference),edges:edges(weeks),access:await access(math,manifest,weeks),
  faults:await faults(math,weeks,manifest),trails:trails(weeks,old),races:await races(math),utc:times(manifest)};
 const {position:p,offKnot,direct,axes,kernel}=result.withheldRows;
 check(p===29*ROWS&&direct===21*ROWS&&axes===ROWS+25*144&&offKnot>=6000&&kernel>=280,'Withheld rows '+JSON.stringify(result.withheldRows));
 report.textContent='PASS\n'+JSON.stringify({manifest:MANIFEST,...result,bodies:out},null,1);
}catch(e){report.textContent='FAIL '+e.message+'\n'+e.stack;console.error(e)}
