// The real explorer on a controlled clock, over the whole coverage: dates, reset to now, seams,
// files that arrive late, not at all or damaged, and the accuracy label of Earth.
import {clockIn,check,openWeek,mathOf,DURATION,DAY} from './verify-tools.js?v=week1';
import {WEEK} from './mars.js?v=week1';
import {fromUTC,textUTC,dateOf,dayOf,dayFrom} from './time.js?v=week1';

const report=document.querySelector('pre'),frame=document.querySelector('iframe');
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
const pause=(ms=20)=>new Promise(r=>setTimeout(r,ms));

// now: the computer's time. gate(url, load) may delay, replace or refuse a file.
async function open(now,gate=null,change=html=>html){
 window.firstGate=gate;
 const html=await (await fetch('index.html',{cache:'no-store'})).text();
 frame.srcdoc=change(html).replace('<head>',`<head><script>
  window.now=0;window.asked=[];window.gate=parent.firstGate;
  Date.now=()=>${now};
  performance.now=()=>now;
  window.requestAnimationFrame=callback=>{window.nextFrame=callback};
  const load=window.fetch.bind(window);
  window.fetch=async(url,options)=>{asked.push(String(url));return gate?gate(String(url),()=>load(url,options)):load(url,options)};
 </script>`);
 await new Promise(resolve=>frame.onload=resolve);
 const w=frame.contentWindow,d=w.document,$=id=>d.getElementById(id);
 for(let i=0;!w.nextFrame&&i<300;i++)await pause(50);
 check(w.nextFrame,'Startup: '+$('status').textContent);
 const gl=$('space').getContext('webgl2');
 const tick=(ms=100,n=1)=>{while(n--){w.now+=ms;w.nextFrame(w.now)}check(!gl.isContextLost()&&gl.getError()===0,'WebGL error')};
 tick();
 const pick=date=>{$('date').value=date;$('date').dispatchEvent(new w.Event('change'))};
 const go=name=>{$('search').value=name;$('search').dispatchEvent(new w.Event('input'));$('results').firstElementChild.click();tick(5000,2);check($('title').textContent===name,'Destination '+name)};
 const details=()=>{$('details').click();const text=$('content').innerText;$('modal').close();return text};
 return {w,d,$,tick,pick,go,details,clock:clockIn(w,()=>tick())};
}

async function run(){
 const math=await mathOf();
 let cases=0;
 const say=text=>report.textContent+='\n'+text+' PASS';

 // Reset to now, on 31 Dec 2026 12:00 UTC.
 let e=await open(Date.UTC(2026,11,31,12)),{$,clock}=e;
 clock.shown(0,'Opening');
 check($('credit').textContent==='JPL HORIZONS  /  28 DEC 2026 23:58:50 UTC','Opening UTC '+$('credit').textContent);
 check(e.w.asked.filter(u=>u.startsWith('ephemeris/')).join()==='ephemeris/manifest.json,ephemeris/week-00.bin','Startup files '+e.w.asked);
 check(!$('now').disabled&&$('now').title==='Go to the current time','Now is available');
 $('now').click();e.tick();
 clock.shown(2*DAY+12*3600+70,'Now');
 check($('credit').textContent.endsWith('31 DEC 2026 12:00:00 UTC'),'UTC now '+$('credit').textContent);
 cases++;
 say('Opening date and reset to now on 31 Dec 2026');

 // Dates: the time of day is kept, each end works, anything outside is refused and nothing moves.
 for(const [date,day] of [['2027-02-14',47],['2027-03-29',90],['2026-12-29',0]]){
  e.pick(date);await clock.until(()=>$('status').hidden&&$('date').value===date,date);
  clock.shown(day*DAY+12*3600+70,date);e.tick();cases++;
 }
 for(const [date,text] of [['2027-04-05','No data for 5 Apr 2027. Coverage: 29 Dec 2026 to 30 Mar 2027 00:00 TDB'],['2027-03-30','No data for 30 Mar 2027.'],['2026-12-28','No data for 28 Dec 2026.'],['','No data for this date.']]){
  const before=$('credit').textContent;
  e.pick(date);e.tick();
  check(!$('status').hidden&&$('status').textContent.startsWith(text)&&$('credit').textContent===before,'Date '+date+': '+$('status').textContent);
  $('date').dispatchEvent(new e.w.Event('blur'));
  check($('status').hidden&&$('date').value==='2026-12-29','Date '+date+' not replaced');cases++;
 }
 await clock.reach(DURATION);
 check($('clock').textContent==='24:00:00'&&$('elapsed').max==='86400'&&$('credit').textContent.endsWith('29 MAR 2027 23:58:50 UTC'),'End '+$('credit').textContent);
 await clock.reach(89*DAY);
 check($('elapsed').max==='86399','A day other than the last holds its last instant');cases+=2;
 say('Dates inside and outside coverage, and both ends');

 // Typed dates. Each digit changes the field; only the complete date may move the clock.
 const press=key=>$('date').dispatchEvent(new e.w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
 const typed=(...dates)=>{for(const date of dates){press('2');e.pick(date)}};
 const leave=()=>$('date').dispatchEvent(new e.w.Event('blur'));
 const from=81*DAY+3600,kept=()=>clock.now()-dayFrom($('date').value)*DAY===3600&&$('credit').textContent.includes(' 20 MAR 2027 ');
 for(const end of [()=>press('Enter'),leave]){
  await clock.reach(from);
  typed('2027-03-02','2027-03-29');await pause(150);e.tick();
  check(kept()&&$('date').value==='2027-03-29'&&$('status').hidden,'Typing moved the clock or the field: '+$('date').value+' '+$('credit').textContent);
  end();await clock.until(()=>$('credit').textContent.includes(' 29 MAR 2027 '),'Typed date');
  await clock.until(()=>$('status').hidden,'Typed date');clock.shown(90*DAY+3600,'Typed date');leave();cases++;
 }
 // The clock runs on while somebody types, and does not write into the field.
 await clock.reach(from);$('play').click();typed('2027-03-02');e.tick(100,10);
 check($('date').value==='2027-03-02'&&+$('elapsed').value>=4000,'Playback wrote into the field: '+$('date').value+' '+$('elapsed').value);
 press('Escape');check($('date').value==='2027-03-20','Escape left '+$('date').value);$('play').click();leave();cases++;
 // A refused date does not move the clock, whether it is entered or left.
 for(const left of [false,true]){
  await clock.reach(from);typed('2027-02-01','2028-05-01');left?leave():press('Enter');e.tick();
  check($('status').textContent.startsWith('No data for 1 May 2028.')&&!$('status').hidden&&$('credit').textContent.includes(' 20 MAR 2027 '),'Refused typed date: '+$('status').textContent+' '+$('credit').textContent);
  check($('date').value===(left?'2027-03-20':'2028-05-01'),'Field after a refused date '+$('date').value);
  if(!left){leave();check($('status').hidden&&$('date').value==='2027-03-20','Refused date not replaced')}
  e.pick('2027-03-21');e.tick();check($('status').hidden,'Reason kept after a valid date');cases++;
 }
 // A mouse press on Pause leaves the field first, which applies or refuses the date. The click still pauses.
 for(const [date,credit] of [['2027-03-22',' 22 MAR 2027 '],['2028-05-01',' 20 MAR 2027 ']]){
  await clock.reach(from);$('play').click();typed(date);
  $('play').dispatchEvent(new e.w.Event('pointerdown'));leave();$('play').dispatchEvent(new e.w.MouseEvent('click',{detail:1}));
  const t=$('elapsed').value;e.tick(100,5);
  check($('play').textContent.startsWith('Play')&&$('elapsed').value===t&&$('credit').textContent.includes(credit),'Pause after typing: '+$('play').textContent+' '+$('credit').textContent);
  e.pick('2027-03-20');cases++;
 }
 // Up and down arrows and the calendar give whole dates: at once.
 const at=(t,date,what)=>{clock.shown(t,what);check($('credit').textContent.includes(date),what+' moved only the field: '+$('credit').textContent)};
 typed('2027-03-22');press('ArrowUp');e.pick('2027-03-23');e.tick();at(84*DAY+3600,' 23 MAR 2027 ','Arrow key');
 typed('2027-03-02');$('date').dispatchEvent(new e.w.Event('pointerdown'));e.pick('2027-03-24');e.tick();at(85*DAY+3600,' 24 MAR 2027 ','Calendar');cases+=2;
 say('Typed dates');

 // Distances, trails and markers on dates of other weeks, against the file of that week, also as
 // the day changes. verify-weeks.html checks every body against withheld rows.
 for(const t of [3*DAY+7200,47*DAY+43200,75*DAY+79200]){
  const own=await openWeek(math,Math.floor(t/WEEK)),{positions}=own.sample(t),day=dayOf(t,DURATION);
  e.go('Jupiter');await clock.reach(t);
  for(let i=0;i<10;i++){e.d.dispatchEvent(new e.w.KeyboardEvent('keydown',{key:'-'}));e.tick(100,25)}
  const path=()=>e.d.querySelector('#paths path').getAttribute('d').match(/-?[0-9.]+/g).map(Number),points=path();
  const ring=e.d.querySelector('#paths circle[data-id="504"]'),k=(t-day*DAY)/600;
  check(points.length===4*290&&ring.getBoundingClientRect().width>13.9&&Math.hypot(+ring.getAttribute('cx')-points[2*(3*145+k)],+ring.getAttribute('cy')-points[2*(3*145+k)+1])<.08,'Callisto marker and trail at '+t);
  await clock.reach(day*DAY+86399);
  check(path().every((v,i)=>Math.abs(v-points[i])<.11),'Trails changed within the day '+t);
  await clock.reach((day+1)*DAY);
  check(path().some((v,i)=>Math.abs(v-points[i])>.5),'Trails kept yesterday after midnight '+t);
  await clock.reach(t);
  for(const [name,id,center] of [['Callisto',504,599],['Neptune',899],['Earth',399]]){
   e.go(name);
   const xyz=positions.get(id).map((v,k)=>center?v-positions.get(center)[k]:v),text=e.details();
   check(text.includes(xyz.map(fmt).join(' · '))&&text.includes(dateOf(day))&&text.includes(textUTC(t)+' UTC (assumes no new leap second)'),name+' details at '+t+': '+text);cases++;
  }
 }
 say('Positions, trails and markers in other weeks');

 // Playback across a seam that is already loaded.
 e.go('Moon');await clock.reach(WEEK-30);
 await clock.until(()=>e.w.asked.includes('ephemeris/week-01.bin'),'Next week not asked for');await pause(150);
 $('play').click();e.tick();clock.shown(WEEK+30,'Across a seam');e.tick();clock.shown(WEEK+90,'After a seam');cases++;
 $('play').click();

 // A week that arrives late: a visible wait at the last valid time, then on.
 let release;
 e.w.gate=async(url,load)=>{if(url.endsWith('week-04.bin'))await new Promise(r=>release=r);return load()};
 await clock.reach(4*WEEK-30);$('play').click();e.tick(100,5);
 check(!$('status').hidden&&$('status').textContent==='Loading 26 Jan 2027…'&&$('play').textContent==='Pause','Waiting: '+$('status').textContent);
 clock.shown(4*WEEK-30,'Waiting');
 // Shorter frames now end before the seam. Playback must keep the time it waits for.
 e.tick(20,4);clock.shown(4*WEEK-30,'Waiting, shorter frames');
 check($('status').textContent==='Loading 26 Jan 2027…','Stopped waiting: '+$('status').textContent);
 release();await clock.until(()=>$('status').hidden,'Late week');
 clock.shown(4*WEEK+30,'Late week');e.tick();clock.shown(4*WEEK+90,'Going on');cases++;
 $('play').click();
 say('Seams: loaded in time, and late with a visible wait');

 // A missing and a damaged week: playback stops with the reason, and tries again on Play.
 for(const [n,fault,reason] of [[7,async()=>new Response('',{status:404}),'Unavailable: ephemeris/week-07.bin'],
  [9,async load=>{const b=new Uint8Array(await (await load()).arrayBuffer());b[1000]^=1;return new Response(b)},'week-09.bin is damaged']]){
  e.w.gate=(url,load)=>url.endsWith(`week-0${n}.bin`)?fault(load):load();
  await clock.reach(n*WEEK-30);await pause(150);e.tick();
  check($('status').hidden,'A week not needed yet disturbs this one: '+$('status').textContent);
  $('play').click();e.tick();
  await clock.until(()=>$('status').textContent.startsWith('No data for '),'Failure not shown');
  check($('status').textContent.includes(reason)&&!$('status').hidden&&$('play').textContent==='Play ×600','Failure: '+$('status').textContent);
  e.tick(100,5);clock.shown(n*WEEK-30,'After a failure');
  e.w.gate=null;$('play').click();e.tick();
  await clock.until(()=>$('status').hidden&&$('date').value===dateOf(n*7),'Retry');
  clock.shown(n*WEEK+30,'Retry');$('play').click();cases++;
  // A chosen date that fails also keeps the old one.
  e.w.gate=(url,load)=>url.endsWith(`week-0${n}.bin`)?fault(load):load();
  await clock.reach(0);
  e.pick(dateOf(n*7+2));await clock.until(()=>$('status').textContent.startsWith('No data for '),'Failure of a date');
  clock.shown(0,'A date that failed');e.w.gate=null;
  await clock.reach((n*7+2)*DAY);cases++;
 }
 say('Missing and damaged weeks: stop, reason, retry');

 // Earth's label changes on 26 Mar 2027 00:00 UTC, in both directions, and only for Earth.
 const label='Earth orientation: long-range estimate, lower accuracy (about 2 arcseconds, 60 m)';
 const flat=()=>$('facts').innerText.replace(/\s+/g,' ');
 e.go('Earth');
 for(const [t,late] of [[0,false],[87*DAY+69,false],[87*DAY+70,true],[DURATION,true],[87*DAY+69,false]]){
  await clock.reach(t);
  const text=e.details();
  check(flat().includes(label)===late&&text.includes(label)===late&&text.includes('predicted (EOP 2026-12-29), accurate to about 1 arcsecond')===!late,'Earth label at '+t+': '+flat());cases++;
 }
 await clock.reach(DURATION);e.go('Moon');
 check(!flat().includes('estimate')&&!e.details().includes('long-range'),'Moon carries the label of Earth');
 $('sources').click();
 const about=$('content').innerText;$('modal').close();
 check(about.includes('from 26 Mar 2027 UTC a long-range estimate, lower accuracy (about 2 arcseconds, 60 m)')&&about.includes('assumes no new leap second')&&about.includes('29 Dec 2026 to 30 Mar 2027 00:00 TDB'),'Sources: '+about);cases+=2;
 // Only files of this site, and nothing but the viewer's own.
 check(e.w.asked.length>13&&e.w.asked.every(u=>/^(ephemeris\/(manifest\.json|week-\d\d\.bin)|horizons\.json|sky\.wasm.*|dr4\/.*|maps\/[\w.]+)$/.test(u)),'Unexpected request '+e.w.asked.find(u=>!/^ephemeris/.test(u)));
 say('Accuracy label of Earth');

 // No other message may hide what the clock has to say, whichever comes first: the star catalog
 // arrives, fails, or the fullscreen hint times out while a message of the clock stands.
 const failing='No data for 2 Feb 2027 to 8 Feb 2027: Unavailable: ephemeris/week-05.bin',outside='No data for 5 Apr 2027. Coverage: ';
 const standing=text=>check(!$('status').hidden&&$('status').textContent.startsWith(text),'Message hidden or replaced: '+$('status').hidden+' '+$('status').textContent);
 for(const [name,text,catalog] of [['failure',failing,true],['refused date',outside,true],['wait','Loading 4 Feb 2027…',true],['refused date and a week that arrives',outside,true],
  ['failure, catalog first',failing,'first'],['failure, catalog missing',failing,false]]){
  let arrive,week;
  e=await open(Date.UTC(2026,11,31,12),async(url,load)=>{
   if(url==='dr4/points19.txt'&&catalog!=='first'){await new Promise(r=>arrive=r);if(!catalog)return new Response('',{status:404})}
   if(url.endsWith('week-05.bin')){
    if(name==='wait'||name.includes('arrives'))await new Promise(r=>week=r);
    else if(text===failing)return new Response('',{status:404});
   }
   return load();
  });
  ({$,clock}=e);
  // The stars are drawn once the catalog is there.
  const gl=$('space').getContext('webgl2'),draw=gl.drawArrays.bind(gl);
  let stars=0;
  gl.drawArrays=(mode,...a)=>{if(mode===gl.POINTS)stars++;draw(mode,...a)};
  $('gaia').checked=true;
  const there=()=>{stars=0;e.w.dispatchEvent(new e.w.Event('resize'));e.tick();return stars>0};
  check($('status').hidden,'After startup: '+$('status').textContent);
  if(catalog==='first')await clock.until(there,'Catalog');
  else{await clock.until(()=>arrive,'Catalog not asked for');check(!there(),'Catalog came too early')}
  if(text!==outside||name.includes('arrives'))e.pick('2027-02-04');
  if(name.includes('arrives'))await clock.until(()=>week,'Week not asked for');
  if(text===outside)e.pick('2027-04-05');
  await clock.until(()=>$('status').textContent.startsWith(text),name);standing(text);
  if(name==='failure'){$('fullscreen').click();await pause(2700);standing(text)} // The hint lasts 2.5 s.
  if(name.includes('arrives')){week();await clock.until(()=>$('credit').textContent.includes(' FEB 2027 '),'Week');standing(text)}
  if(catalog===true){arrive();await clock.until(there,'Catalog')}
  if(catalog===false){arrive();await pause(200)}
  e.tick(100,3);standing(text);
  // The message goes when its reason does, and only then may another show.
  if(name==='wait')week();
  else if(text===outside)$('date').dispatchEvent(new e.w.Event('blur'));
  else e.pick('2026-12-30');
  if(catalog)await clock.until(()=>$('status').hidden,'Message kept');
  else await clock.until(()=>$('status').textContent==='Unavailable: dr4/points19.txt. Reload the page to try again.'&&!$('status').hidden,'Failure of the catalog');
  cases++;
 }
 say('Messages of the clock stand while the catalog arrives late, early or not at all');

 // Outside coverage the button is off and says why, to the millisecond at both ends.
 const ends=[Date.UTC(2026,11,28,23,58,50)+816,Date.UTC(2027,2,29,23,58,50)+816];
 for(const [now,available] of [[Date.UTC(2026,11,1),false],[ends[0]-1,false],[ends[0]+1,true],[ends[1]-1,true],[ends[1]+1,false],[Date.UTC(2027,3,10),false]]){
  e=await open(now);({$,clock}=e);
  check($('now').disabled===!available,'Now at '+new Date(now).toISOString());
  if(available){$('now').click();await clock.until(()=>$('status').hidden&&Math.abs(clock.now()-fromUTC(now))<1,'Now at '+new Date(now).toISOString());e.tick()}
  else{
   check(/^No data for the current time, \d+ \w+ 20\d\d\. Coverage: 29 Dec 2026 to 30 Mar 2027 00:00 TDB$/.test($('now').title),'Reason: '+$('now').title);
   $('now').click();e.tick();clock.shown(0,'Now outside coverage');
  }
  cases++;
 }
 say('Reset to now is off outside coverage, with the reason');
 // Choices that the browser restored before the start, as after history back.
 const choose=(html,id,value)=>{const a=html.indexOf('<select id="'+id+'"'),z=html.indexOf('</select>',a);check(a>0&&z>a,id);return html.slice(0,a)+html.slice(a,z).replace(' selected','').replace(`value="${value}"`,`value="${value}" selected`)+html.slice(z)};
 e=await open(Date.UTC(2026,11,31,12),null,html=>choose(choose(html,'speed','3600'),'scale','true'));({$,clock}=e);
 check($('speed').value==='3600'&&$('scale').value==='true','Choices not set for this check');
 check($('play').textContent==='Play ×3600'&&$('markerNote').textContent==='True scale, no marker rings','Restored choices: '+$('play').textContent+', '+$('markerNote').textContent);
 $('play').click();e.tick(100,10);clock.shown(3600,'Restored speed');cases++;
 say('Restored speed and scale');
 check(cases===54,'Cases '+cases);
 report.textContent=report.textContent.replace('Running…','PASS, '+cases+' cases');
}
run().catch(e=>{report.textContent+='\nFAIL '+e.message+'\n'+e.stack;console.error(e)});
