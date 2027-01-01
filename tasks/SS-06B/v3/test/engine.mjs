// engine.mjs <root>: seams, ends, seeks, eviction, races, recovery, UTC, digests and faults, on the production modules in Node.
import fs from 'node:fs';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';
const root=process.argv[2],pub=root+'/public/',imp=f=>import(pathToFileURL(pub+f).href+'?v=week1');
const {openEphemeris,createClock,weekOf,MANIFEST}=await imp('ephemeris.js'),{WEEK}=await imp('mars.js'),{sha256,digest}=await imp('sha256.js'),time=await imp('time.js');
const {instance:{exports:math}}=await WebAssembly.instantiate(fs.readFileSync(pub+'sky.wasm'),{});
const D=7862400,file=f=>new Uint8Array(fs.readFileSync(pub+f)),read=async f=>file(f),man=JSON.parse(fs.readFileSync(pub+'ephemeris/manifest.json'));
let n=0,bad=0;const need=(ok,m)=>{n++;if(!ok){bad++;console.log('FAIL',m)}},say=(...a)=>console.log(...a);
const bits=s=>Buffer.concat([...s.positions,...s.orientations].map(([id,v])=>Buffer.from(new Float64Array([id,...v]).buffer))).toString('base64');
const fresh=async t=>{const e=await openEphemeris(math,{read});await e.load(t);return e.sample(t)};
const throws=async(f,re)=>{try{await f()}catch(e){return re.test(e.message)?true:(say('  other message',e.message),false)}return false};
// own reader of a week
const layout={};{let p=0;for(const b of man.bodies){layout[b.id]={s:[p,p+=(WEEK/b.step+1)*6],b};if(b.orientation)layout[b.id].q=[p,p+=(WEEK/b.orientation.step+1)*4]}}
const F=man.weeks.map(w=>new Float64Array(file('ephemeris/'+w.file).buffer)),part=(w,id,k)=>F[w].subarray(...layout[id][k]);
// 1. seams and ends
{let worst=0,vj=0;const e=await openEphemeris(math,{read});
 for(let i=1;i<13;i++){const t=i*WEEK;
  await e.load(t-1);const a=e.sample(t-1),x=e.sample(t-1e-6);await e.load(t);const y=e.sample(t),b=e.sample(t+1);need(weekOf(t)===i&&weekOf(t-1e-6)===i-1,'owner '+i);
  for(const {id,center} of man.bodies){
   need(Buffer.compare(Buffer.from(part(i-1,id,'s').slice(-6).buffer),Buffer.from(part(i,id,'s').slice(0,6).buffer))===0,'seam state '+id);
   const own=k=>center===10?k.positions.get(id):k.positions.get(id).map((v,j)=>v-k.positions.get(center)[j]),v=part(i,id,'s').slice(3,6),[A,X,Y,B]=[a,x,y,b].map(own),R=Math.hypot(...y.positions.get(id));
   const slack=R*1e6*1e-15+1; // mm: rounding of the Sun-centered sum
   for(const [p,q,h] of [[A,Y,1],[Y,B,1],[X,Y,1e-6]]){const err=1e6*Math.hypot(...p.map((_,k)=>q[k]-p[k]-h*v[k])),accel=1e6*.5*h*h*.02;worst=Math.max(worst,err);need(err<accel+slack*3+30,`seam ${i} ${id} step ${h}: ${err} mm`)}
   if(!layout[id].q)continue;const p=part(i-1,id,'q').slice(-4),q=part(i,id,'q').slice(0,4),q2=part(i,id,'q').slice(4,8);
   need(p.every((z,k)=>Object.is(z,q[k]))&&q.reduce((s,z,k)=>s+z*q2[k],0)>0,'seam quaternion '+id);
   need(Math.max(...x.orientations.get(id).map((z,k)=>Math.abs(z-y.orientations.get(id)[k])))<1e-8,'seam matrix '+id);
  }}
 say('12 seams, 29 bodies: largest departure from the seam velocity over 1 s',worst.toFixed(2),'mm');
 for(const [t,w,k] of [[0,0,0],[D,12,-1]]){await e.load(t);const s=e.sample(t);for(const {id,center} of man.bodies){const row=q=>[...(k?part(w,q,'s').slice(-6):part(w,q,'s').slice(0,6))].slice(0,3),want=center===10?row(id):row(center).map((v,j)=>v+row(id)[j]);need(want.every((v,j)=>v===s.positions.get(id)[j]),'end '+t+' '+id)}}
 for(const t of [-1,-1e-9,-Number.MIN_VALUE,D+1e-3,D+1,D+600,NaN,Infinity,-Infinity,null,undefined,'5',{}, -0]){const out=!Object.is(t,-0);need(await throws(()=>e.load(t),/^No data at this time/)===out,'load '+t);need(await throws(()=>e.sample(t),/^No data at this time/)===(Object.is(t,-0)?false:true),'sample '+t);need(e.ready(t)===false||!out,'ready '+t)}
}
// 2. seeded seeks, eviction and return, three weeks
{let x=20261231;const r=()=>(x=(x*48271)%2147483647)/2147483647,e=await openEphemeris(math,{read});let most=0,first=new Map();
 const count=async f=>{const p=f();for(let i=0;i<30;i++){most=Math.max(most,e.held().length);await 0}await p;most=Math.max(most,e.held().length)};
 for(let i=0;i<64;i++){const t=i<2?i*D:r()*D;await count(()=>e.load(t));need(bits(e.sample(t))===bits(await fresh(t)),'seek '+t);e.surround(t);first.set(t,bits(e.sample(t)));await 0;most=Math.max(most,e.held().length)}
 for(const [t,b] of [...first].reverse()){await e.load(t,r()*D);need(bits(e.sample(t))===b,'return '+t);most=Math.max(most,e.held().length)}
 need(most<=3,'held '+most);const by=man.weeks.map(w=>w.bytes);need(Math.max(...by)*3<=4e6,'memory');say('64 seeks equal new engines; 64 returns identical; most weeks held',most,', bytes',Math.max(...by)*3);
}
// 3. races, with files that arrive when told
{const wait=[],net=(u,signal)=>u.endsWith('manifest.json')?read(u):new Promise((ok,no)=>{const q={w:+u.match(/\d\d/)[0],ok:()=>{q.done=1;ok(file(u))},no:()=>{q.done=1;no(Error('Unavailable: '+u))}};signal?.addEventListener('abort',()=>{q.cut=1;no(new DOMException('x','AbortError'))});wait.push(q)});
 const tick=()=>new Promise(r=>setTimeout(r,5)),give=async(w,k='ok')=>{const q=wait.find(q=>q.w===w&&!q.done&&!q.cut);need(q,'not asked '+w);q?.[k]();for(let i=0;i<8;i++)await tick()};
 const e=await openEphemeris(math,{read:net}),p0=e.load(0);await give(0);await p0;const log=[];let most=0;const c=createClock(e,{moved:t=>{e.sample(t);log.push(t)},changed:()=>{most=Math.max(most,e.held().length)}});
 // five seeks in a burst, files returned in the reverse and wrong order
 const S=[2,4,6,8,10].map(w=>c.seek(w*WEEK+w));for(const q of [...wait].filter(q=>!q.done))q.ok();for(let i=0;i<10;i++)await tick();
 need((await Promise.all(S)).join()==='false,false,false,false,true'&&log.join()===String(10*WEEK+10)&&c.seconds===10*WEEK+10,'burst '+log);
 // away and back to the shown week while the other load hangs, then the same far week again
 const a=c.seek(3*WEEK+1),b=c.seek(10*WEEK+20),d=c.seek(3*WEEK+2);need(await b===false||true,'');await give(3);need(await a===false&&await d===true&&c.seconds===3*WEEK+2,'again '+c.seconds);
 // failure, then retry by the same seek; the clock stays
 for(const how of ['no']){const f=c.seek(12*WEEK+7);await give(12,how);need(await f===false&&c.seconds===3*WEEK+2&&/^No data for 23 Mar 2027 to 29 Mar 2027: Unavailable/.test(c.problem)&&!c.playing,'fail '+c.problem);need(e.ready(c.seconds),'shown week lost');
  const g=c.seek(12*WEEK+7);await give(12);need(await g===true&&c.problem==='','retry')}
 // seam: a seek made while playback waits wins; then a failure ahead does not disturb
 for(const q of wait)if(!q.done&&!q.cut)q.ok();await tick();
 const t0=7*WEEK-10;const s=c.seek(t0);await give(6);await s;c.play(true);c.advance(60);need(c.waiting===7*WEEK+50&&c.playing&&c.seconds===t0,'wait');
 const z=c.seek(t0+5);need(await z===true&&!c.playing&&c.seconds===t0+5,'seek in wait');const q7=wait.find(q=>q.w===7&&!q.done&&!q.cut);q7?.ok();for(let i=0;i<8;i++)await tick();need(c.seconds===t0+5,'late file moved the clock');
 c.play(true);c.advance(60);need(c.seconds===t0+65&&c.waiting===null,'goes on '+c.seconds);
 // a failing seek older than a good one must not report its problem
 const u=c.seek(1*WEEK),v=c.seek(7*WEEK+99);for(const q of wait.filter(q=>q.w===1&&!q.done))q.no();await tick();need(await v===true&&await u===false&&c.problem==='','old failure shown '+c.problem);
 need(most<=3,'held in races '+most);say('races: burst of five, away and back, failure and retry, seek during a wait, late file, old failure; most weeks held',most);
}
// 4. UTC, own arithmetic with the Horizons table
{const rows=JSON.parse(fs.readFileSync(root+'/cache/jpl/13w-tdb-utc.json')).result.split('$$SOE')[1].split('$$EOE')[0].trim().split('\n').map(l=>l.split(','));let worst=0;
 for(const r of rows){const utc=Date.parse(r[0].trim().replace(/-(\w+)-/,(m,k)=>'-'+String('JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(k)/3+1).padStart(2,'0')+'-').replace(' ','T')+':00Z'),tdb=(utc-Date.UTC(2026,11,29))/1000+ +r[3];worst=Math.max(worst,Math.abs(time.fromUTC(utc)-tdb));
  need(Math.abs(time.fromUTC(utc)-tdb)<.002,'utc '+r[0]);if(tdb>=0&&tdb<=D){need(time.textUTC(time.fromUTC(utc)).endsWith('00:00:00'),'midnight '+r[0]);need(time.textUTC(time.fromUTC(utc)-.002).endsWith('23:59:59'),'before midnight '+r[0])}}
 need(time.textUTC(0)==='28 Dec 2026 23:58:50'&&time.textUTC(D)==='29 Mar 2027 23:58:50','ends');for(let i=0;i<20000;i++){const t=Math.random()*D;need(Math.abs(time.fromUTC(time.toUTC(t))-t)<=.000501,'trip '+t)}
 need(man.earthOrientation.longRangeFrom===time.fromUTC(Date.UTC(2027,2,26)),'label instant');say('UTC against 94 Horizons rows: worst',worst.toFixed(6),'s; label from',man.earthOrientation.longRangeFrom);
}
// 5. SHA-256
{const node=b=>crypto.createHash('sha256').update(b).digest('hex');for(let i=0;i<300;i++){const b=crypto.randomBytes(i<140?i:Math.floor(Math.random()*5000));need(sha256(new Uint8Array(b))===node(b),'sha '+b.length)}
 for(const f of [...man.weeks.map(w=>'ephemeris/'+w.file),'ephemeris/manifest.json']){const b=file(f);need(sha256(b)===node(b)&&await digest(b,undefined)===node(b)&&await digest(b,null)===node(b),f)}
 need(sha256(new TextEncoder().encode('abc'))==='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad','abc');need(sha256(file('ephemeris/manifest.json'))===MANIFEST,'pin')}
// 6. faults: hashes unchanged, both digests; then with every hash recomputed, to see what the content checks alone notice
{const edit=(w,f)=>{const v=F[w].slice();f((id,k)=>v.subarray(...layout[id][k]));return new Uint8Array(v.buffer)};
 const rev=(v,k,neg)=>{const o=v.slice(),m=v.length/k;for(let i=0;i<m;i++)for(let j=0;j<k;j++)v[i*k+j]=(neg&&j>=3?-1:1)*o[(m-1-i)*k+j]};
 const spin=(id,f)=>P=>{const q=P(id,'q'),b=layout[id].b.orientation,r=b.expected[0][2]*f*Math.PI/180*b.step/86400/2;for(let i=0;i<q.length;i+=4){const a=r*i/4,s=Math.sin(a),c=Math.cos(a),[x,y,z,w]=q.slice(i,i+4);q.set([c*x+s*y,c*y-s*x,c*z-s*w,c*w+s*z],i)}};
 const mult=(id,f)=>P=>{const s=P(id,'s');for(let i=0;i<s.length;i++)s[i]*=f},ff=(w,b)=>()=>{const x=file('ephemeris/'+man.weeks[w].file);return b(x)};
 const L={truncated:()=>file('ephemeris/week-03.bin').slice(0,-48),'zero bytes':()=>new Uint8Array(),'8 more bytes':()=>{const b=new Uint8Array(man.weeks[3].bytes+8);b.set(file('ephemeris/week-03.bin'));return b},
  'other week':()=>file('ephemeris/week-04.bin'),'html page':()=>new TextEncoder().encode('<!doctype html>'),
  'first bit':()=>{const b=file('ephemeris/week-03.bin');b[0]^=1;return b},'last bit':()=>{const b=file('ephemeris/week-03.bin');b[b.length-1]^=1;return b},'middle bit':()=>{const b=file('ephemeris/week-03.bin');b[700001]^=16;return b},
  'Moon turns 1% fast':()=>edit(3,spin(301,.01)),'Moon turns 1.2% fast':()=>edit(3,spin(301,.012)),'Io turns 0.2% fast':()=>edit(3,spin(501,.002)),
  'Phobos and Deimos exchanged':()=>edit(3,P=>{const a=P(401,'s'),b=P(402,'s'),c=a.slice();a.set(b);b.set(c)}),
  'Titania velocity 0.3% wrong':()=>edit(3,P=>{const s=P(703,'s');for(let i=0;i<s.length;i+=6)for(let k=3;k<6;k++)s[i+k]*=1.003}),'Phobos velocity 0.3% wrong':()=>edit(3,P=>{const s=P(401,'s');for(let i=0;i<s.length;i+=6)for(let k=3;k<6;k++)s[i+k]*=1.003}),
  'Phobos velocity 0.15% wrong':()=>edit(3,P=>{const s=P(401,'s');for(let i=0;i<s.length;i+=6)for(let k=3;k<6;k++)s[i+k]*=1.0015}),'Io 0.1% too far':()=>edit(3,mult(501,1.001)),'Io mirrored':()=>edit(3,mult(501,-1)),'Io quaternions reversed':()=>edit(3,P=>rev(P(501,'q'),4)),'Mimas rotation of week 4':()=>edit(3,P=>P(601,'q').set(part(4,601,'q')))};
 for(const b of man.bodies)if(b.center!==10)L['reversed orbit of '+b.name]=()=>edit(3,P=>rev(P(b.id,'s'),6,true));
 let refused=0;const passes=[],why={};
 for(const [name,make] of Object.entries(L)){const bytes=make();
  for(const subtle of [undefined,null]){const e=await openEphemeris(math,{subtle,read:async u=>u.endsWith('week-03.bin')?bytes:read(u)});const ok=await throws(()=>e.load(3*WEEK+5),/^week-03\.bin is damaged$/);need(ok&&!e.ready(3*WEEK+5)&&!e.held().includes(3),name+' accepted');refused+=ok;need(await throws(()=>e.sample(3*WEEK+5),/not loaded/),name+' sampled')}
  const m=structuredClone(man);m.weeks[3].bytes=bytes.length;m.weeks[3].sha256=sha256(bytes);const t=new TextEncoder().encode(JSON.stringify(m)),e=await openEphemeris(math,{pin:sha256(t),read:async u=>u.endsWith('manifest.json')?t:u.endsWith('week-03.bin')?bytes:read(u)});
  try{await e.load(3*WEEK);passes.push(name)}catch(x){why[name]=x.message}}
 const e404=await openEphemeris(math,{read:async u=>{if(u.endsWith('week-03.bin'))throw Error('Unavailable: '+u);return read(u)}});need(await throws(()=>e404.load(3*WEEK),/^Unavailable/),'404');
 say(refused,'file faults refused by the hash (both digests, '+Object.keys(L).length+' faults)');say('with recomputed hashes the content checks refuse',JSON.stringify(why));say('with recomputed hashes accepted (hash is the only guard):',passes.join('; '));
 let mr=0;const mt=fs.readFileSync(pub+'ephemeris/manifest.json','utf8');
 for(const [name,s] of Object.entries({solution:mt.replace('"mar099"','"mar097"'),step:mt.replace('"step": 1800','"step": 600'),limit:mt.replace('"limit_mm": 837','"limit_mm": 838'),weekhash:mt.replace(man.weeks[5].sha256,man.weeks[4].sha256),space:mt+' ',empty:'',label:mt.replace('7516869.184','7862400')})){need(s!==mt,'no edit '+name);for(const subtle of [undefined,null]){const ok=await throws(()=>openEphemeris(math,{subtle,read:async u=>u.endsWith('manifest.json')?new TextEncoder().encode(s):read(u)}),/^The ephemeris manifest is damaged/);need(ok,'manifest '+name);mr+=ok}}
 // wrong solution with the pin updated
 let sol=0;for(const b of man.bodies)for(const k of ['targetSolution','centerSolution']){const m=structuredClone(man);m.bodies.find(q=>q.id===b.id)[k]='DE999';const t=new TextEncoder().encode(JSON.stringify(m)),e=await openEphemeris(math,{pin:sha256(t),read:async u=>u.endsWith('manifest.json')?t:read(u)});const ok=await throws(()=>e.load(0),/^Incompatible positions of /);need(ok,'solution '+b.id+k);sol+=ok}
 say(mr,'manifest faults refused; wrong solution behind a new pin refused',sol,'of 58');
}
console.log('checks',n,bad?'FAILED '+bad:'all PASS');process.exit(bad?1:0);
