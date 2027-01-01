// Weekly ephemeris files: load, verify, keep, and one clock over all of them.
// Nothing here extrapolates. A time without verified data is refused, with the reason.
import {positionSampler,WEEK,WEEKS,DURATION} from './mars.js?v=week1';
import {orientationSampler} from './orientation.js?v=week1';
import {load} from './load.js?v=stall1';
import {digest} from './sha256.js?v=week1';
import {DAY,longDay} from './time.js?v=week1';

// The manifest is pinned here and pins every weekly file. acquisition/ephemeris.py prints it.
export const MANIFEST='5936577aad213aeee484cd17cdcf67a984fdf8727161c2b05784ec2a2668f566';
const FOLDER='ephemeris/';
export const COVERAGE=longDay(0)+' to '+longDay(DURATION/DAY)+' 00:00 TDB';

// A week owns its first instant, not its last. The last week also owns the end of coverage.
export const weekOf=seconds=>Math.min(Math.floor(seconds/WEEK),WEEKS-1);
const inside=seconds=>typeof seconds==='number'&&seconds>=0&&seconds<=DURATION;

const get=(url,signal)=>load(url,{signal,cache:'no-cache'}); // Never a stale copy: the hashes are pinned.

// One week's rows with the manifest's description of each body. No values are checked here.
export function unpack(manifest,index,bytes){
 const all=new Float64Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/8);
 let at=0;
 const take=count=>all.subarray(at,at+=count);
 const {bodies,weeks,...shared}=manifest;
 const tracks=bodies.map(body=>{
  const states=take((WEEK/body.step+1)*6);
  return {...body,states,...body.orientation&&{orientation:{...body.orientation,states:take((WEEK/body.orientation.step+1)*4)}}};
 });
 if(at!==all.length)throw Error('Incompatible file length');
 return {...shared,index,start:index*WEEK,end:(index+1)*WEEK,tracks};
}

// Position and orientation of one unpacked week, each refusing what it cannot trust.
export function weekSampler(math,week){
 const positions=positionSampler(math,week),orientations=orientationSampler(math,week);
 return {start:week.start,end:week.end,paths:positions.paths,sample:t=>({positions:positions.sample(t),orientations:orientations.sample(t)})};
}

export async function openEphemeris(math,{read=get,pin=MANIFEST,subtle}={}){
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('This device stores numbers in an unsupported order');
 const raw=await read(FOLDER+'manifest.json');
 if(await digest(raw,subtle)!==pin)throw Error('The ephemeris manifest is damaged or from another version');
 const manifest=JSON.parse(new TextDecoder().decode(raw));
 if(manifest.weeks?.length!==WEEKS||manifest.duration!==DURATION||manifest.week!==WEEK)throw Error('Incompatible ephemeris manifest');
 const held=new Map(); // Week number: {promise, controller, sampler once verified}
 let around=-1; // Week whose neighbors were last asked for.

 async function fetchWeek(index,signal){
  const {file,bytes:size,sha256}=manifest.weeks[index],bytes=await read(FOLDER+file,signal);
  if(bytes.length!==size||await digest(bytes,subtle)!==sha256)throw Error(file+' is damaged');
  return weekSampler(math,unpack(manifest,index,bytes));
 }
 function hold(index){
  let entry=held.get(index);
  if(entry)return entry.promise;
  const controller=new AbortController();
  entry={controller};
  held.set(index,entry);
  entry.promise=fetchWeek(index,controller.signal).then(sampler=>{
   if(held.get(index)!==entry)throw new DOMException('No longer needed','AbortError');
   entry.sampler=sampler;
  }).catch(error=>{
   if(held.get(index)===entry)held.delete(index); // The next request tries again.
   throw error;
  });
  entry.promise.catch(()=>{}); // Reported to whoever waits for it, if anyone does.
  return entry.promise;
 }
 function drop(wanted){
  for(const [index,{controller}] of held)if(!wanted.includes(index)){held.delete(index);controller.abort()}
 }
 const need=seconds=>{if(!inside(seconds))throw new RangeError('No data at this time. Coverage: '+COVERAGE)};
 return {
  manifest,duration:DURATION,
  held:()=>[...held.keys()].sort((a,b)=>a-b),
  ready:seconds=>inside(seconds)&&!!held.get(weekOf(seconds))?.sampler,
  // Makes room first, so that at most three weeks exist, also while one arrives: the week
  // on screen (shown), the one asked for, and nothing else.
  async load(seconds,shown=seconds){
   need(seconds);
   const index=weekOf(seconds);
   if(!held.get(index)?.sampler){drop([index,weekOf(shown)]);around=-1}
   await hold(index);
  },
  // Keeps the week of this time and its neighbors, and fetches the neighbors. One that fails
  // is not asked for again until the clock needs it or comes to another week.
  surround(seconds,failed){
   const index=weekOf(seconds),near=[index-1,index,index+1].filter(i=>i>=0&&i<WEEKS&&i!==failed);
   if(index===around)return;
   around=index;
   drop(near);near.forEach(hold);
  },
  // Every body's path over a TDB day, relative to its center. A day never crosses a week.
  paths(day){
   const sampler=held.get(weekOf(day*DAY))?.sampler;
   if(!sampler)throw Error('Week not loaded');
   return sampler.paths(day);
  },
  sample(seconds){
   need(seconds);
   const sampler=held.get(weekOf(seconds))?.sampler;
   if(!sampler)throw Error('Week not loaded');
   return sampler.sample(seconds);
  }
 };
}

// The one clock. It moves only to times whose week is verified, and keeps the last such time
// otherwise. changed() runs after every change; moved(seconds) places the bodies.
export function createClock(ephemeris,{moved,changed=()=>{}}){
 const {duration}=ephemeris;
 let seconds=0,playing=false,waiting=null,problem='',ticket=0;
 function move(to){
  seconds=to;waiting=null;
  moved(to);
  if(to===duration)playing=false;
  ephemeris.surround(to);
  changed();
 }
 // Resolves to true once the clock is there; to false if a newer request came first or the data failed.
 async function reach(to){
  const mine=++ticket;
  problem='';
  if(ephemeris.ready(to)){move(to);return true}
  waiting=to;changed();
  try{await ephemeris.load(to,seconds)}
  catch(error){
   if(mine!==ticket)return false;
   const first=weekOf(to)*WEEK/DAY;
   waiting=null;playing=false;
   problem=`No data for ${longDay(first)} to ${longDay(first+6)}: ${error.message}. The clock stays at the last valid time. Try again with Play or by choosing the date.`;
   ephemeris.surround(seconds,weekOf(to)); // Not the failed one, so that a retry asks afresh.
   changed();
   return false;
  }
  if(mine!==ticket)return false;
  move(to);
  return true;
 }
 return {
  get seconds(){return seconds},
  get playing(){return playing},
  get waiting(){return waiting}, // The time being loaded, or null.
  get problem(){return problem},
  // A new time chosen by the user. Pauses. Refuses times outside coverage.
  seek(to){
   if(!inside(to))throw new RangeError('No data at this time. Coverage: '+COVERAGE);
   playing=false;
   return reach(to);
  },
  play(on){
   if(playing===on)return;
   playing=on;
   if(!on&&waiting!==null){ticket++;waiting=null}
   if(on&&seconds===duration)reach(0);
   else{problem='';changed()}
  },
  // Playback. Waits, still playing, at a week that has not arrived.
  advance(by){
   if(playing&&waiting===null)reach(Math.min(duration,seconds+by));
  }
 };
}
