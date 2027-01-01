// node stress.mjs <temp> <out> moons|scale|navigation|play|hour|data
import {writeFileSync,readFileSync} from 'node:fs';import {start,log} from './app.mjs';
const [T,out,mode]=process.argv.slice(2),{say,need,end}=log();let b;
// The sphere in focus: distance from the camera in radii, and px off the point the camera looks at.
const focus="(()=>{const s=S.spheres.reduce((a,s)=>!a||Math.hypot(s[0],s[1])/s[2]<=Math.hypot(a[0],a[1])/a[2]?s:a,null);return s&&[s[2],s[3]*Math.hypot(s[0],s[1])/s[2]]})()";
const wheel=(dy,n)=>b.run(`new Promise(done=>{let n=${n};(function f(){document.getElementById('space').dispatchEvent(new WheelEvent('wheel',{deltaY:${dy},cancelable:true}));if(--n)requestAnimationFrame(f);else done(1)})()})`);
if(mode==='moons'){
 b=await start(T);await b.run('S.watch=true');await b.set('speed','600');
 for(const name of ['Phobos','Deimos','Mimas','Miranda','Nereid']){
  await b.find(name);await b.sleep(4800);await wheel(-130,25);await b.sleep(1500);await b.click('play');
  const v=await b.run(`new Promise(done=>{const v=[];S.each=()=>{const f=${focus};if(f)v.push(f);if(v.length>=300){S.each=null;done(v)}}})`);await b.click('play');
  const off=Math.max(...v.map(x=>x[1])),z=v.map(x=>x[0]),jump=Math.max(...v.slice(1).map((x,i)=>Math.abs(x[1]-v[i][1])));
  say(`${name}: ${v.length} frames at ${z[0].toFixed(4)} radii, most off center ${off.toExponential(2)} px, largest step ${jump.toExponential(2)} px, distance range ${(Math.max(...z)-Math.min(...z)).toExponential(2)} radii`);
  need(await b.text('title')===name,name+' lost');need(z[0]<1.06,name+' not at the nearest zoom');need(off<.5,name+' off center');need(jump<.5,name+' jitters');need(Math.max(...z)-Math.min(...z)<1e-3,name+' distance changes');
 }
}
if(mode==='scale'){
 b=await start(T,{quick:true});await b.run('S.watch=true');await b.find('Phobos');await b.frames(30);await wheel(-130,30);await b.frames(60);
 const look=async()=>({f:await b.run(focus),ruler:await b.run("document.querySelector('#ruler span').textContent"),title:await b.text('title')});const first=await look();say('nearest',JSON.stringify(first));need(first.f?.[0]<1.06,'start');
 for(let i=0;i<10;i++){await wheel(130,125);await b.frames(60);const far=await look();need(/ly|pc/.test(far.ruler)&&!/NaN|Infinity/.test(far.ruler),'far '+JSON.stringify(far));if(!i)say('farthest',JSON.stringify(far));
  await wheel(-130,130);await b.frames(60);const near=await look();need(near.ruler===first.ruler&&near.title==='Phobos'&&Math.abs(near.f[0]-first.f[0])<1e-4&&near.f[1]<.5,`return ${i}: ${JSON.stringify(near)}`)}
}
if(mode==='navigation'){
 b=await start(T,{quick:true});const names=JSON.parse(readFileSync('public/ephemeris/manifest.json')).bodies.map(x=>x.name),rows=[];need(names.length===29,'bodies');
 for(let k=1;k<=10;k++){
  for(const [i,n] of names.entries()){await b.find(n);await b.frames(6);need(await b.text('title')===n,'arrival '+n);
   if(i%7===0){await b.click('trails');await b.set('scale',k%2?'true':'enhanced');await b.set('speed',['1','60','3600'][i%3]);await b.run("document.querySelectorAll('#moonFilters input').forEach(e=>e.click())");await b.frames(2);await b.run("document.querySelectorAll('#moonFilters input').forEach(e=>{if(!e.checked)e.click()})");await b.click('trails')}}
  await b.click('details');await b.run("document.getElementById('modal').close()");await b.click('local');await b.frames(6);await b.click('stellar');await b.frames(6);
  await b.send('HeapProfiler.collectGarbage');await b.send('HeapProfiler.collectGarbage');const h=await b.send('Runtime.getHeapUsage'),d=await b.send('Memory.getDOMCounters'),g=await b.run('[S.made,S.freed]');rows.push([h.usedSize,d.nodes,d.jsEventListeners,...g]);
  say(`round ${k}: heap ${(h.usedSize/1e6).toFixed(3)} MB, nodes ${d.nodes}, listeners ${d.jsEventListeners}, GPU objects made ${g[0]}, freed ${g[1]}`)}
 const a=rows[1],z=rows[9];say(`second to last round: heap ${((z[0]-a[0])/1e6).toFixed(3)} MB, nodes ${z[1]-a[1]}, listeners ${z[2]-a[2]}, GPU objects ${z[3]-a[3]} (recorded, no limit)`);
}
const DAY=864e5,at=s=>Date.parse(s.slice(0,10))+s.slice(11).split(':').reduce((x,y)=>x*60+ +y,0)*1000,state=()=>b.run("({xyz:document.getElementById('content').innerText,facts:document.getElementById('facts').innerText,credit:document.getElementById('credit').textContent})");
async function record(name){await b.find(name);await b.sleep(4900);await b.click('details');const s=await state();await b.run("document.getElementById('modal').close()");return JSON.stringify(s)}
// Plays and watches every change of the clock.
const watch=()=>b.run("window.seen=[];S.each=()=>{const t=document.getElementById('date').value+' '+document.getElementById('clock').textContent;if(seen.at(-1)!==t)seen.push(t)}");
if(mode==='play'){
 b=await start(T);await b.set('speed','86400');await watch();const t=Date.now();await b.click('play');await b.until("document.getElementById('play').textContent.startsWith('Replay')",200000);say('13 weeks in',((Date.now()-t)/1000).toFixed(1),'s');
 const seen=await b.run('S.each=null,seen'),v=seen.map(at),weeks=new Set(v.map(x=>Math.floor((x-at('2026-12-29 00:00:00'))/(7*DAY))));
 const step=Math.max(...v.slice(1).map((x,i)=>x-v[i]));say(seen.length,'times, last',seen.at(-1),'longest step',step/36e5,'h');
 need([...Array(13).keys()].every(k=>weeks.has(k)),'weeks seen '+[...weeks]);need(v.every((x,i)=>!i||x>v[i-1]),'clock went back');need(step<=8641e3,'step longer than one capped frame');need(seen.at(-1)==='2027-03-29 24:00:00','end '+seen.at(-1));need(await b.run("document.getElementById('status').hidden"),'message at the end');
 const names=['Moon','Io','Triton'],played=[];for(const n of names)played.push(await record(n));await b.close();
 b=await start(T);await b.set('date','2027-03-29');await b.until("document.getElementById('date').value==='2027-03-29'");await b.set('elapsed','86400','input');need(await b.date()==='2027-03-29 24:00:00','seek '+await b.date());
 for(const [i,n] of names.entries())need(await record(n)===played[i],n+' differs from a direct seek');
}
if(mode==='hour'){
 b=await start(T);await b.find('Io');await b.sleep(4900);await b.run('S.watch=true');await b.set('speed','3600');await watch();await b.run(`{const e=S.each;window.off=0;S.each=t=>{e(t);const f=${focus};if(f)off=Math.max(off,f[1])}}`);
 const from=Date.now();await b.click('play');await b.until("document.getElementById('date').value>='2027-01-05'",200000);const [seen,off]=await b.run('S.each=null,[seen,off]');await b.click('play');const v=seen.map(at);
 say('one week in',((Date.now()-from)/1000).toFixed(1),'s,',seen.length,'times, Io most off center',off.toExponential(2),'px');need(off<.5,'Io off center');need(v.every((x,i)=>!i||x>v[i-1]&&x-v[i-1]<=361e3),'steps');need(Math.abs((Date.now()-from)/1000-168)<4,'rate of the clock');
}
if(mode==='data')for(const kind of ['missing','truncated','altered','late']){
 b=await start(T,{before:`{const F=window.fetch.bind(window);window.fault='${kind}';window.fetch=async(u,o)=>{if(!fault||!String(u).endsWith('week-01.bin'))return F(u,o);if(fault==='missing')return new Response('',{status:404});if(fault==='late'){await new Promise(r=>window.release=r);return F(u,o)}const a=new Uint8Array(await (await F(u,o)).arrayBuffer());if(fault==='truncated')return new Response(a.slice(0,a.length>>1));a[5000]^=1;return new Response(a)}}`});
 await b.set('speed','86400');await b.click('play');const want=kind==='late'?/^Loading 5 Jan 2027/:/^No data for 5 Jan 2027 to 11 Jan 2027: .*The clock stays/;
 await b.until("!document.getElementById('status').hidden",20000);await b.sleep(400);const t=await b.date(),m=await b.text('status');await b.sleep(1500);
 say(kind,'|',t,'|',m);need(want.test(m),kind+' message '+m);need(await b.date()===t&&t.startsWith('2027-01-04'),kind+' clock moved: '+await b.date());need(await b.text('play')===(kind==='late'?'Pause':'Play ×86400'),kind+' button');
 if(kind==='late')await b.run('fault=null;release()');else{await b.run('fault=null');await b.click('play')}
 await b.until("document.getElementById('date').value>='2027-01-06'",8000,kind+' did not recover');need(await b.run("document.getElementById('status').hidden"),kind+' message stays');if(kind!=='late')await b.close();
}
need(!(await b.run('S.errors.length+S.gl.getError()')),'GL errors');const x=b.log.filter(l=>!/favicon/.test(l));if(x.length)say('console',JSON.stringify(x).slice(0,600));need(!x.length,'console errors');
writeFileSync(`${out}/stress-${mode}.txt`,end());await b.close();process.exit(0);
