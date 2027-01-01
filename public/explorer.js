import {openEphemeris,createClock,COVERAGE} from './ephemeris.js?v=stall1';
import {DAY,dayOf,dateOf,dayFrom,longDay,longDate,clockText,textUTC,TDB_UTC,toUTC,fromUTC} from './time.js?v=week1';
import {guide,trace} from "./orbits.js";
import {createRenderer} from './renderer.js?v=stall1';
import {load,loadText} from './load.js?v=stall1';
const $=id=>document.getElementById(id);
const canvas=$('space'), search=$('search'), results=$('results'), status=$('status');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mag=v=>Math.hypot(...v), unit=v=>v.map(x=>x/mag(v));
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
const mix=(a,b,t)=>a+(b-a)*t;
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:1});
const AU=149597870.7;
const PC=AU*648000/Math.PI, LY=299792.458*31557600;
const names=new Map([
 ['5853498713190525696','Proxima Centauri'],
 ['3864972938605115520','Wolf 359'],
 ['3796072592206250624','Ross 128'],
 ['1872046609345556480','61 Cygni A']
]);
function ruler(kmPerPixel){
 const unit=kmPerPixel*100>=LY*.5?LY:kmPerPixel*100>=AU*.05?AU:1;
 const max=110*kmPerPixel/unit,step=10**Math.floor(Math.log10(max));
 const value=[5,2,1].find(n=>n*step<=max)*step;
 $('ruler').firstElementChild.textContent=Number(value.toPrecision(3)).toLocaleString('en-US',{maximumSignificantDigits:4})+(unit===LY?' ly':unit===AU?' AU':' km');
 $('ruler').lastElementChild.style.width=value*unit/kmPerPixel+'px';
}
const bodySpecs = [ // Name, radius (km), display classification in navigation order
 ["Sun", 695700, "Star"],
 ["Mercury", 2439.4, "Terrestrial planet"],
 ["Venus", 6051.8, "Terrestrial planet"],
 ["Earth", 6371.0084, "Terrestrial planet"],
 ["Moon", 1737.53, "Natural satellite"],
 ["Mars", 3389.5, "Terrestrial planet"],
 ["Jupiter", 69911, "Gas giant"],
 ["Saturn", 58232, "Gas giant"],
 ["Uranus", 25362, "Ice giant"],
 ["Neptune", 24622, "Ice giant"]
];
const enumerate=v=>v.length>1?v.slice(0,-1).join(', ')+' and '+v.at(-1):v.join();
const file=n=>n==='Earth'?'8k_earth_daymap.jpg':'2k_'+(n==='Venus'?'venus_atmosphere':n.toLowerCase())+'.jpg';
// One status line. What the clock has to say comes first and stays until the clock withdraws it:
// no loading or other event can hide it. Any other message shows when the clock has none, and
// while the explorer starts, that it is loading.
const messages={clock:'',other:'',start:status.textContent},CATALOG='Loading Gaia DR4…';
// Set by index.html, which then reloads the page or names the missing script or style.
const missing=()=>document.documentElement.dataset.lost;
function say(source,text){
 messages[source]=text;
 const shown=messages.clock||document.documentElement.dataset.failure||messages.other||messages.start;
 status.hidden=!shown;
 if(shown&&status.textContent!==shown)status.textContent=shown;
}
addEventListener('resourcefailure',()=>say('start',''));
const unsay=text=>{if(messages.other===text)say('other','')}; // Only if it is still the message.
// A reload is offered when nothing else tries again: for a file that did not arrive, and at startup.
const alertError=(e,starting)=>{say('other',e.message+(starting===true||e.reload?'. Reload the page to try again.':''));console.error(e)};
async function start(){
 if(missing())return;
 const renderer=createRenderer(canvas);
 const [data,{instance}]=await Promise.all([loadText('horizons.json').then(JSON.parse),
  load('sky.wasm?v=orient1').then(bytes=>WebAssembly.instantiateStreaming(new Response(bytes,{headers:{'Content-Type':'application/wasm'}}),{}))]);
 const math=instance.exports;
 const ephemeris=await openEphemeris(math);
 await ephemeris.load(0);
 const {manifest,duration}=ephemeris,opening=ephemeris.sample(0).positions;
 for(const {id,center} of manifest.bodies)
  if(center===10&&!opening.get(id).every((v,k)=>v===data.bodies.find(b=>b.id===id)?.km[k]))throw Error('Snapshot mismatch: '+id);
 // Planets with the satellites shown.
 const systems=[499,399,...manifest.bodies.filter(b=>b.center===10&&b.id!==499&&b.id!==399).map(b=>b.id)].map(id=>({
  planet:manifest.bodies.find(b=>b.id===id),tracks:manifest.bodies.filter(b=>b.center===id)}));
 // Earth's Moon is in the snapshot. Every other satellite, its parent and its size come from the manifest.
 for(const {planet,tracks} of systems)for(const track of tracks){
  if(data.bodies.some(b=>b.id===track.id))continue;
  const [a,b,c]=track.axesKm;
  bodySpecs.push([track.name,Math.cbrt(a*b*c),"Natural satellite"]);
  data.bodies.push({id:track.id,name:track.name,axesKm:track.axesKm,radiusSource:track.radiusSource,
   host:planet.name,surface:track.surface,km:opening.get(track.id)});
 }
 const bodies=bodySpecs.map(([name,r,kind])=>{
  const record=data.bodies.find(b=>b.name===name);
  if (!record) throw Error("Missing Horizons body: "+name);
  const b={...record,r,kind,file:record.surface??file(record.host?'Moon':name)};
  b.light=b.origin?[1,0,0]:unit(b.km).map(x=>-x);
  b.nav=document.createElement('button');b.nav.innerHTML='<span class="orb '+name.toLowerCase()+'"></span>'+name;
  b.nav.onclick=()=>go(b);document.querySelector('nav').append(b.nav);
  b.label=document.createElement('button');b.label.textContent=name;b.label.onclick=()=>go(b);b.label.hidden=true;$('labels').append(b.label);
  return b;
 });
 const byId=new Map(bodies.map(b=>[b.id,b]));
 const systemOf=new Map();
 const moons=[];
 // Local trails and markers give way to the planet's heliocentric arc at this distance, in million
 // km. Fixed, although Nereid's distance changes; narrow screens cannot show every whole orbit.
 const far={599:5,699:9,799:2,899:5};
 for(const system of systems){
  system.parent=byId.get(system.planet.id);
  system.far=1e6*(far[system.planet.id]??2);
  system.members=[system.planet,...system.tracks].map(track=>{
   const body=byId.get(track.id);
   if(body?.name!==track.name)throw Error('Snapshot mismatch: '+track.name);
   systemOf.set(body,system);
   if(body!==system.parent)moons.push(body);
   return body;
  });
 }
 // Filters affect only presentation. Physical disks and samples are shared by all modes.
 for(const system of systems.filter(s=>s.tracks.length).sort((a,b)=>a.parent.id-b.parent.id)){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=true;input.id='moons-'+system.parent.id;
  input.onchange=()=>{updateDock();dirty=true};
  system.filter=input;
  label.append(input,system.parent.name);$('moonFilters').append(label);
 }
 const filtered=b=>moons.includes(b)&&!systemOf.get(b).filter.checked;
 const nav=document.querySelector('nav');
 function dockEdges(){
  $('dock').classList.toggle('before',nav.scrollLeft>1);
  $('dock').classList.toggle('after',nav.scrollWidth-nav.clientWidth-nav.scrollLeft>1);
 }
 function centerDock(){
  if(!skyMode&&!overview&&!target.nav.hidden)target.nav.scrollIntoView({block:'nearest',inline:'center'});
  dockEdges();
 }
 function updateDock(){
  for(const b of moons)b.nav.hidden=filtered(b)||(tucked.includes(b)&&(skyMode||overview||systemOf.get(b)!==systemOf.get(target)));
  centerDock();
 }
 nav.onscroll=dockEdges;
 // Illustrative loops from the start epoch. The orbits of Earth and Mars have none.
 const guides=systems.filter(s=>![399,499].includes(s.planet.id)).map(s=>guide(s.parent));
 // Moons with a neutral surface follow their planet in the dock, only while that system is in focus.
 const tucked=moons.filter(b=>b.surface);
 for(const b of [...tucked].reverse())systemOf.get(b).parent.nav.after(b.nav);
 const earth=bodies.find(b=>b.name==="Earth");
 const earthStart=earth.km.slice();
 const moon=byId.get(301);
 const sun=bodies.find(b=>b.name==="Sun");
 const mars=bodies.find(b=>b.id===499);
 const rings=moons.map(b=>{
  const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
  ring.dataset.id=b.id;
  ring.setAttribute('r',7);$('paths').append(ring);return ring;
 });
 const distanceFact=b=>b===moon?fmt(mag(add(b.km,earth.km,-1)))+' km':(mag(b.km)/AU).toFixed(3)+' AU';
 // Horizons holds its Earth orientation values constant from here on.
 const {file:eop,longRangeFrom}=manifest.earthOrientation,longRange='long-range estimate, lower accuracy (about 2 arcseconds, 60 m)';
 const models=new Map(manifest.bodies.filter(b=>b.orientation).map(b=>[b.id,b.orientation.model]));
 let seconds=0,day=-1,late=false;
 function place(t){
  const {positions,orientations}=ephemeris.sample(t);
  for(const system of systems)for(const b of system.members){
   // Preserve the camera and flight destination references.
   positions.get(b.id).forEach((v,i)=>b.km[i]=v);
   b.light=unit(b.km).map(x=>-x);
  }
  // Turns the maps only. Positions, trails, picking and the camera stay in ICRF.
  for(const [id,matrix] of orientations)byId.get(id).orientation=matrix;
  seconds=t;
  if(dayOf(t,duration)!==day){
   day=dayOf(t,duration);
   const paths=ephemeris.paths(day);
   for(const system of systems){system.arc=paths.get(system.planet.id);system.trails=system.tracks.map(b=>paths.get(b.id))}
  }
  if(late!==t>=longRangeFrom){late=!late;if(target===earth)update()}
  if(systemOf.has(target)&&!target.host&&$('facts').lastElementChild)
   $('facts').lastElementChild.lastElementChild.textContent=distanceFact(target);
  dirty=true;
 }
 const clock=createClock(ephemeris,{moved:place,changed:showClock});
 const moment=()=>`${dateOf(day)} ${clockText(seconds-day*DAY)} TDB · ${textUTC(seconds)} UTC (assumes no new leap second)`;
 let speed=+$('speed').value; // After history back the browser may restore another choice than 600.
 // The date field. Digits wait until the date is complete: Enter, or leaving the field. Until then, and
 // while a refused date stands in it, the clock leaves the field alone.
 let refused='',held=false,typing=false,pending=false,leaving;
 function showClock(){
  // The slider covers the TDB day shown; only the last day has its end.
  $('elapsed').max=(day+1)*DAY===duration?DAY:DAY-1;
  $('elapsed').value=Math.floor(seconds-day*DAY);
  $('clock').textContent=clockText(seconds-day*DAY);
  if(!held&&!typing&&!pending)$('date').value=dateOf(day);
  $('play').textContent=clock.playing?'Pause':(seconds===duration?'Replay':'Play')+' ×'+speed;
  const requested=clock.waiting??seconds;
  $('previousDay').disabled=requested===0;
  $('nextDay').disabled=requested===duration;
  $('credit').textContent=skyMode?'GAIA DR4  /  J2017.5 · ESA / GAIA / DPAC':'JPL HORIZONS  /  '+textUTC(seconds).toUpperCase()+' UTC';
  const now=fromUTC(Date.now()),covered=now>=0&&now<=duration;
  $('now').disabled=!covered;
  $('now').title=covered?'Go to the current time':`No data for the current time, ${longDate(toUTC(now))}. Coverage: ${COVERAGE}`;
  say('clock',refused||(clock.waiting!==null?`Loading ${longDay(dayOf(clock.waiting,duration))}…`:clock.problem));
  dirty=true;
 }
 // Native selects can open a platform menu on an arrow key. Allow single-step
 // adjustment while closed, retaining native activation and modifier shortcuts.
 for(const select of [$('speed'),$('scale')])select.onkeydown=e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
  const i=select.selectedIndex,last=select.options.length-1;
  const next={ArrowUp:i-1,ArrowDown:i+1,Home:0,End:last}[e.key];
  if(typeof next!=='number')return;
  e.preventDefault();
  select.selectedIndex=clamp(next,0,last);
  if(select.selectedIndex!==i){
   select.dispatchEvent(new Event('input',{bubbles:true}));
   select.dispatchEvent(new Event('change',{bubbles:true}));
  }
 };
 $('speed').onchange=e=>{speed=+e.target.value;showClock()};
 const stepDay=step=>clock.seek(clamp((clock.waiting??seconds)+step*DAY,0,duration));
 $('previousDay').onclick=()=>stepDay(-1);
 $('nextDay').onclick=()=>stepDay(1);
 // Pressing the button leaves the date field, which may apply a date and pause first. The click still does what the button said.
 let wanted=null;
 $('play').onpointerdown=()=>{wanted=!clock.playing};
 $('play').onclick=e=>{clock.play(e.detail&&wanted!==null?wanted:!clock.playing);wanted=null};
 // While a chosen date loads, the slider sets the time on that day.
 $('elapsed').oninput=e=>clock.seek((clock.waiting!==null&&!clock.playing?dayOf(clock.waiting,duration):day)*DAY+ +e.target.value);
 $('now').onclick=()=>{
  const now=fromUTC(Date.now());
  if(now>=0&&now<=duration)clock.seek(Math.min(duration,Math.ceil(now)));else showClock();
 };
 // Keeps the time of day. A date outside coverage is refused, and replaced once the field is left.
 function chooseDate(left=false){
  const chosen=dayFrom($('date').value);
  typing=pending=false;clearTimeout(leaving);
  refused=chosen>=0&&chosen<duration/DAY?'':`No data for ${isNaN(chosen)?'this date':longDay(chosen)}. Coverage: ${COVERAGE}`;
  held=!!refused&&!left;
  if(!refused){clock.seek(chosen*DAY+(seconds-day*DAY)%DAY);return}
  clock.play(false);showClock();
  // The field is left and shows the clock's date again, so the reason stays a while.
  if(left)leaving=setTimeout(()=>{refused='';showClock()},8000);
 }
 $('date').onchange=()=>{if(typing)pending=true;else chooseDate()};
 $('date').onkeydown=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(/^\d$/.test(e.key)||e.key==='Backspace'||e.key==='Delete')typing=true;
  else if(e.key==='Enter'){if(typing||pending){e.preventDefault();chooseDate()}}
  else if(e.key==='Escape'){if(typing||pending||held){typing=pending=held=false;refused='';showClock()}}
  else if(!['Tab','Shift','ArrowLeft','ArrowRight'].includes(e.key))typing=false; // Up and down step a whole date; space opens the calendar.
 };
 $('date').onpointerdown=()=>{typing=false}; // The calendar gives whole dates.
 $('date').onblur=()=>{
  if(document.activeElement===$('date'))return; // Only the window lost the focus: the date is not complete.
  if(pending)chooseDate(true);
  else if(typing||held){typing=held=false;refused='';showClock()}
 };
 let target=earth, overview=false, skyMode=false, selected=-1, catalog=null, loading;
 let distance=0, desired=0, yaw=-.66, pitch=-.20, aimYaw=yaw, aimPitch=pitch, center=earth.km;
 let flight=null, last=0, frame, dirty=true;
 let framed=true; // Arrival distance still in use, not one the user chose.
 const mobile=()=>innerWidth<=760;
 function range(b){
  if(b===mars)return Math.max(85000,85000*innerHeight/innerWidth);
  let scale=mobile()?Math.min(.235,.38*innerWidth/innerHeight):Math.min(.318,.224*innerWidth/innerHeight,Math.max(.21,.45-114/innerHeight));
  if(systemOf.has(b)&&(!b.host||b.surface)){ // Phobos and Deimos keep their framing.
   // Frame the physical sphere above the shared controls, including on refocus.
   const panel=$('marsPanel');
   panel.hidden=false;
   const room=(panel.getBoundingClientRect().top-12)/innerHeight-(mobile()?.548:.457);
   const tools=$('tools').getBoundingClientRect();
   const x=innerWidth*(mobile()?.49:.604),y=innerHeight*(mobile()?.548:.457);
   const side=(Math.hypot(tools.left-x,clamp(y,tools.top,tools.bottom)-y)-6)/innerHeight;
   scale=Math.min(scale,Math.max(.051,Math.min(room,side)));
  }
  return b.r*Math.hypot(1,1.13/(scale*(b.id===699?(mobile()?.37:.49):1)));
 }
 const round=b=>b.axesKm.every(v=>v===b.axesKm[0]);
 function facts(type,title,pairs){
  $('type').textContent=type;$('title').textContent=title;
  $('title').style.fontSize=title.length>8?'clamp(32px,4.2vw,75px)':'';
  $('facts').replaceChildren();
  for(const [key,value] of pairs){
   const line=document.createElement('div'),bold=document.createElement('b');
   line.textContent=key;bold.textContent=value;line.append(bold);$('facts').append(line);
  }
 }
 place(0);
 showClock();
 function update(){
  $('marsPanel').hidden=skyMode||!(overview||systemOf.has(target));
  if($('marsPanel').hidden)clock.play(false);
  updateDock();
  $('accuracy').hidden=target!==earth||!late;
  for(const b of bodies)b.nav.setAttribute('aria-current',String(!skyMode&&!overview&&b===target));
  $('local').setAttribute('aria-pressed',overview);
  $('stellar').setAttribute('aria-pressed',skyMode);
  showClock();
  if(skyMode){
   const star=selected>=0?catalog.rows[selected]:null;
   facts('Gaia DR4',star?names.get(star[0])||'Source '+star[0]:'Nearby stars',star?[['From origin',fmt(1000/star[3]*PC/LY)+' ly · '+(1000/star[3]).toFixed(2)+' pc'],['G magnitude',star[4]]]:[['Sources','100,000'],['Epoch','J2017.5']]);
   $('title').style.fontSize=star&&!names.has(star[0])?'clamp(15px,1.4vw,23px)':'';
  }else if(overview)facts('JPL Horizons','Solar system',[['Planets','8'],['Loops','Illustrative']]);
  else facts(target.kind,target.name,[[target.host&&!round(target)?'Volume radius':target===sun?'Nominal radius':'Mean radius',fmt(target.r)+' km'],...(target===earth&&late?[['Earth orientation: ',longRange]]:[]),target.host?['Parent',target.host]:target===sun?['Reference','Heliocentric origin']:[target===moon?'From Earth':'From Sun',distanceFact(target)]]);
  $('details').firstChild.textContent=overview?'System details ':skyMode?'Catalog details ':'Object details ';
  $('hint').innerHTML=skyMode?'Drag to orbit <i></i> Scroll to zoom <i></i> Click a Gaia source':'Drag to orbit <i></i> Scroll to zoom <i></i> Select a destination';
  dirty=true;
 }
 function closeMenus(){results.hidden=true;$('options').hidden=true;$('layers').setAttribute('aria-expanded','false');search.blur();search.value=''}
 function travel(destination,end){
  const span=mag(add(center,destination,-1));
  desired=end;
  flight={start:performance.now(),from:center.slice(),destination,initial:distance,
   duration:clamp(950+155*Math.abs(Math.log(Math.max(span,distance,end)/Math.min(distance,end))),1100,4600),
   peak:Math.max(distance,end,span*1.6)};
 }
 let noticeTimer;
 function go(b,wide=false){
  closeMenus();skyMode=false;selected=-1;overview=wide;
  target=b;
  if(filtered(b)){
   const system=systemOf.get(b);
   system.filter.checked=true;
   // The clock may have a persistent error or a long wait. Announce both.
   clearTimeout(noticeTimer);
   $('notice').textContent='Showing moons of '+system.parent.name+' again.';
   noticeTimer=setTimeout(()=>$('notice').textContent='',3200);
  }
  update(); // Lay out this destination's panel and footer before range() measures them.
  framed=true;
  travel(b.km,wide?Math.max(14e9,12e9*innerHeight/innerWidth):range(b));
  aimYaw=b===earth?-.66:wide?-1.25:Math.atan2(b.light[1],b.light[0])+.72;
  aimPitch=b===earth?-.20:wide?1.17:b.id===699?.52:.12;
  if(b===sun&&!wide)aimYaw=0;
  yaw=aimYaw+Math.atan2(Math.sin(yaw-aimYaw),Math.cos(yaw-aimYaw));

 }
 function zoom(factor){
  framed=false;
  desired=clamp(desired/factor,selected>=0?10*AU:target.r*1.045,260*PC);
  if(desired>5e10&&!$('gaia').checked){$('gaia').checked=true;loadGaia().catch(alertError)}
  dirty=true;
 }

 function animate(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;
  const a=1-Math.exp(-dt*9);
  if(!flight)clock.advance(dt*speed);
  if(!dirty&&!flight){requestAnimationFrame(animate);return}
  yaw=mix(yaw,aimYaw,a);pitch=mix(pitch,aimPitch,a);
  if(flight){
   const t=clamp((now-flight.start)/flight.duration,0,1);
   const ease=x=>x*x*(3-2*x);
   const k=ease(clamp((t-.36)/.28,0,1));
   center=flight.from.map((v,i)=>mix(v,flight.destination[i],k));
   const phase=t<.5?ease(Math.min(1,t/.36)):ease(Math.min(1,(1-t)/.36));
   distance=Math.exp(mix(Math.log(t<.5?flight.initial:desired),Math.log(flight.peak),phase));
   if(t===1){center=flight.destination;distance=desired;flight=null}
  }else distance=Math.exp(mix(Math.log(distance),Math.log(desired),a));
  const ratio=Math.min(devicePixelRatio,2,4096/innerWidth,4096/innerHeight);
  const width=Math.round(innerWidth*ratio),height=Math.round(innerHeight*ratio);
  const origin=mobile()?[width*.49,height*.452]:[width*.604,height*.543];
  const focal=height*1.13;
  const ca=Math.cos(yaw),sa=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const right=[-sa,ca,0],up=[-ca*sp,-sa*sp,cp],forward=[-ca*cp,-sa*cp,-sp];
  const basis=[...right,...up,...forward],eye=add(center,forward,-distance);
  ruler(distance*ratio/focal);
  const eyePC=eye.map(x=>x/PC);
  const focusDelta=selected<0?undefined:add(starKM(selected),eye,-1).map(x=>x/PC);
  const objects=[];
  for(const b of bodies){
   b.label.hidden=true;
   if(b!==sun&&mag(eye)>5e10)continue;
   const v=[right,up,forward].map(axis=>math.sky_relative(...b.km,...eye,...axis));
   if(v[2]<=0)continue;
   const x=origin[0]+focal*v[0]/v[2],y=origin[1]+focal*v[1]/v[2];
   if(v[2]<=b.r&&Math.hypot(...v)>b.r*6)continue;
   const radius=focal*b.r/Math.sqrt(Math.max(1,v[2]*v[2]-b.r*b.r));
   objects.push({...b,x,y,radius,depth:v[2],center:v.map(d=>d/b.r),body:b});
  }
  objects.sort((a,b)=>b.depth-a.depth);
  renderer.draw({width,height,origin,focal,basis,objects,scientific:!!catalog&&$('gaia').checked,selected,eyePC,focusDelta,marker:ratio*clamp(9-4*Math.log10(distance/PC),7,28)});
  const pathEl=$('paths').firstElementChild,trails=$('trails').checked,enhanced=$('scale').value==='enhanced';
  pathEl.setAttribute("d",overview&&!flight?trace(trails?[...guides,...systems.map(s=>s.arc)]:guides,eye,right,up,forward,focal/ratio,origin[0]/ratio,(height-origin[1])/ratio):"");
  const system=systemOf.get(target);
  // Large moons are framed from as near as 3.69 radii in large windows: 6,415 km for the Moon.
  // Phobos and Deimos are too small for that and keep the planet's limit.
  const near=target===moon?6000:target.r>100?Math.min(7000,3.45*target.r):7000;
  const local=system&&!flight&&distance>near&&distance<system.far;
  if(local&&trails&&system.filter?.checked)pathEl.setAttribute('d',trace(system.trails,add(eye,system.parent.km,-1),right,up,forward,focal/ratio,origin[0]/ratio,(height-origin[1])/ratio));
  rings.forEach((ring,i)=>{
   const o=objects.find(p=>p.body===moons[i]);
   if(o)o.unobscured=!objects.some(p=>p.depth<o.depth&&Math.hypot(p.x-o.x,p.y-o.y)<p.radius);
   const visible=enhanced&&local&&systemOf.get(moons[i])===system&&system.filter.checked&&o&&o.radius<6*ratio&&o.unobscured;
   if(o)o.enhanced=visible;
   ring.style.display=visible?'':'none';
   if(visible){ring.setAttribute('cx',o.x/ratio);ring.setAttribute('cy',(height-o.y)/ratio)}
  });
  if(trails&&target===system?.parent&&!flight&&distance>=system.far)
   pathEl.setAttribute('d',trace([system.arc],eye,right,up,forward,focal/ratio,origin[0]/ratio,(height-origin[1])/ratio));
  const used=[];
  const blockers=[$('tools'),$('marsPanel')].filter(e=>!e.hidden).map(e=>e.getBoundingClientRect());
  const clear=(x,y,width)=>blockers.every(r=>x+width<=r.left||r.right<=x||y+27<=r.top||r.bottom<=y);
  for(const [id,label] of labels){
   label.hidden=true;
   if(!catalog||!$('gaia').checked||!$('names').checked)continue;
   const n=catalog.index.get(id);if(n===undefined||n===selected)continue;
   const v=[right,up,forward].map(axis=>math.sky_relative(...starKM(n),...eye,...axis));
   if(v[2]<=0)continue;
   const px=origin[0]+focal*v[0]/v[2],py=origin[1]+focal*v[1]/v[2];
   const x=px/ratio-10,y=(height-py)/ratio-13;
   if(!clear(x,y,120)||x<0||x>innerWidth-120||y<80||y>innerHeight-190||objects.some(o=>Math.hypot(px-o.x,py-o.y)<o.radius)||used.some(([u,w])=>Math.abs(x-u)<130&&Math.abs(y-w)<24))continue;
   label.style.left=x+'px';label.style.top=y+'px';label.hidden=false;used.push([x,y]);
  }
  if($('names').checked)for(const o of [...objects].reverse()){
   if(filtered(o.body)||(moons.includes(o.body)&&!o.enhanced&&o.radius<.45))continue;
   if((o.body===target&&!overview&&!skyMode&&distance<5e10)||(flight&&distance<5e10)||o.x<0||o.x>width||o.y<0||o.y>height)continue;
   if(objects.some(p=>p.depth<o.depth&&Math.hypot(p.x-o.x,p.y-o.y)<p.radius))continue;
   const x=o.x/ratio-9,y=(height-o.y)/ratio-13;
   if(y<75||y>innerHeight-155)continue;
   // Short labels can fit between a marker and the tools. On narrow screens put
   // text on the other side if it would leave the viewport. Keep the dot anchored.
   const compact=mobile();
   if(compact&&!o.body.labelWidth){
    o.label.hidden=false;
    o.body.labelWidth=o.label.offsetWidth;
    o.label.hidden=true;
   }
   const span=compact?o.body.labelWidth:85,flip=compact&&x+span>innerWidth;
   const left=flip?x+20-span:x;
   const offset=[0,26,-26,52,-52,78,-78,104,-104,130,-130,156,-156].find(k=>y+k>70&&y+k<innerHeight-135&&clear(left,y+k,span)&&used.every(([u,v])=>Math.abs(u-left)>85||Math.abs(v-y-k)>23));
   if(offset===undefined)continue;
   o.label.classList.toggle('inward',flip);
   o.label.style.setProperty("--leader",Math.max(0,Math.abs(offset)-8)+"px");o.label.style.setProperty("--rise",(offset>0?-offset+4:4)+"px");
   used.push([left,y+offset]);o.label.hidden=false;o.label.style.left=x+'px';o.label.style.top=y+offset+'px';
   o.label.style.setProperty('--offset',offset+'px');
  }
  frame={width,height,origin,focal,ratio,objects,right,up,forward,eyePC};
  dirty=Math.abs(yaw-aimYaw)+Math.abs(pitch-aimPitch)+Math.abs(distance-desired)/desired>1e-6;
  requestAnimationFrame(animate);
 }
 async function loadGaia(){
  if(loading)return loading;
  loading=(async()=>{
   say('other',CATALOG);
   const rows=[],index=new Map(),points=new Float32Array(500000);
   for(let part=0;part<20;part++){
    const lines=(await loadText('dr4/points'+part+'.txt')).trim().split('\n');
    for(const line of lines){
     const row=line.split(' '),[id,ra,dec,plx,g,color]=row;
     if(row.length!==6||row.some(v=>!v||!Number.isFinite(+v))||!(plx>0)||index.has(id))throw Error('Invalid Gaia data');
     const n=rows.length;index.set(id,n);rows.push(row);
     for(let k=0;k<3;k++)points[5*n+k]=math.sky_xyz(+ra,+dec,+plx,k);
     points[5*n+3]=+g;points[5*n+4]=+color;
    }
   }
   if(rows.length!==100000)throw Error('Incomplete Gaia cache');
   renderer.catalog(points);catalog={rows,index,points};unsay(CATALOG);dirty=true;
  })();return loading;
 }
 function starKM(n){
  const [,ra,dec,plx]=catalog.rows[n];
  return [0,1,2].map(i=>math.sky_xyz(+ra,+dec,+plx,i)*PC);
 }
 const labels=new Map();
 for(const [id,name] of names){
  const label=document.createElement('button');label.className='stellar';label.hidden=true;
  label.textContent=name;label.onclick=()=>visit(id);$('labels').append(label);labels.set(id,label);
 }
 async function visit(id){
  try{
   await loadGaia();
   const n=id?catalog.index.get(id):-1;
   if(n===undefined){results.hidden=false;results.textContent='Not in this 100,000-source sample.';return}
   aimStar(n);
  }catch(e){alertError(e)}
 }
 function aimStar(n){
  closeMenus();selected=n;skyMode=true;overview=false;target=sun;
  travel(n<0?sun.km:starKM(n),n<0?PC*Math.max(10,9*innerHeight/innerWidth):.025*PC);
  if(n<0){aimYaw=.3;aimPitch=.92}
  yaw=aimYaw+Math.atan2(Math.sin(yaw-aimYaw),Math.cos(yaw-aimYaw));
  $('gaia').checked=true;update();
 }
 function pickStar(x,y){
  if(!catalog||!frame)return;
  const {points}=catalog,{origin,right,up,forward,focal}=frame;let best=(10*frame.ratio)**2,n=-1;
  for(let i=0;i<points.length;i+=5){
   const dot=v=>(points[i]-frame.eyePC[0])*v[0]+(points[i+1]-frame.eyePC[1])*v[1]+(points[i+2]-frame.eyePC[2])*v[2];
   const z=dot(forward);if(z<=0)continue;
   const d=(origin[0]+focal*dot(right)/z-x)**2+(origin[1]+focal*dot(up)/z-y)**2;
   if(d<best){best=d;n=i/5}
  }
  if(n>=0)return ()=>aimStar(n)
 }
 $('gaia').onchange=async()=>{
  closeMenus();
  if($('gaia').checked){try{await loadGaia();dirty=true}catch(e){$('gaia').checked=false;alertError(e)}}
  else if(skyMode)go(sun,true);else dirty=true;
 };
 $('trails').onchange=$('names').onchange=()=>{dirty=true};
 const noteScale=()=>{
  $('markerNote').textContent=$('scale').value==='enhanced'?'Marker rings, not to scale':'True scale, no marker rings';
  dirty=true;
 };
 $('scale').onchange=noteScale;
 noteScale();
 $('layers').onclick=()=>{results.hidden=true;$('options').hidden=!$('options').hidden;$('layers').setAttribute('aria-expanded',String(!$('options').hidden))};
 $('home').onclick=()=>go(earth);
 $('local').onclick=()=>go(sun,true);
 $('near').onclick=$('stellar').onclick=()=>visit();
 $('focus').onclick=()=>skyMode?aimStar(selected):go(target,overview);
 $('system').onclick=()=>go(sun,true);
 $('plus').onclick=()=>zoom(1.45);$('minus').onclick=()=>zoom(1/1.45);
 $('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{const text='Use your browser’s fullscreen command';say('other',text);setTimeout(()=>unsay(text),2500)}};
 function toggleControls(){
  closeMenus();
  $('viewHint').hidden=true;
  document.body.classList.toggle('clean');
 }
 // A second tap must work even over Earth, where a single tap opens a dialog.
 // Pick against the displayed frame immediately and defer only the touch action.
 const pointers=new Map();let moved=false,pendingTap=null,secondTap=false;
 function cancelTap(){
  clearTimeout(pendingTap?.timer);
  pendingTap=null;
  secondTap=false;
 }
 document.addEventListener('pointerdown',e=>{
  const first=pendingTap;
  cancelTap();
  secondTap=!!first&&e.target===canvas&&e.pointerType==='touch'&&
   Math.hypot(e.clientX-first.x,e.clientY-first.y)<=30;
 },true);
 canvas.onpointerdown=e=>{
  closeMenus();canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,[e.clientX,e.clientY]);moved=pointers.size>1;
 };
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const [x,y]=pointers.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y;
  if(!moved&&Math.hypot(dx,dy)<3)return;moved=true;
  const sep=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
  const old=pointers.size===2?sep():0;pointers.set(e.pointerId,[e.clientX,e.clientY]);
  if(old)zoom(sep()/old);
  else{aimYaw-=dx*.005;aimPitch=clamp(aimPitch+dy*.005,-1.56,1.56);dirty=true}
 };
 canvas.onpointercancel=e=>{pointers.delete(e.pointerId);cancelTap()};
 canvas.onpointerup=e=>{
  const tracked=pointers.delete(e.pointerId);
  if(moved||!frame||(e.pointerType==='touch'&&!tracked))return;
  if(e.pointerType==='touch'&&secondTap){cancelTap();toggleControls();return}
  const x=e.clientX*frame.ratio,y=frame.height-e.clientY*frame.ratio;
  const hit=[...frame.objects].reverse().find(o=>!filtered(o.body)&&o.unobscured!==false&&(!moons.includes(o.body)||o.enhanced||o.radius>=.45)&&Math.hypot(x-o.x,y-o.y)<=Math.max(o.enhanced?9*frame.ratio:10,o.radius));
  const select=hit ? (hit.body===target&&!overview&&!skyMode ? showInfo : ()=>go(hit.body))
   : $('gaia').checked ? pickStar(x,y) : null;
  if(e.pointerType!=='touch'){select?.();return}
  pendingTap={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{pendingTap=null;select?.()},320)};
 };
 canvas.addEventListener('wheel',e=>{cancelTap();e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-130,130)*.0025))},{passive:false});
 function show(html){$('content').innerHTML=html;$('modal').showModal()}
 $('close').onclick=()=>$('modal').close();
 $('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()};
 const orientationNote=b=>models.get(b.id)+(
  b.id===299?' model of the solid body, which turns backward. The map shows atmosphere, not the surface, so its alignment is illustrative.':
  b.kind.endsWith('giant')?' rotation convention, not a solid surface or cloud motion. Map longitude is illustrative.':
  (b===earth?' frame. Earth orientation: '+(late?longRange:'predicted (EOP '+predicted+'), accurate to about 1 arcsecond (about 31 m)'):b===moon?' frame':' model')+
  '. Map alignment is inferred from landmarks. Surface imagery'+(b===earth?' and clouds are':' is')+' illustrative.');
 const still=enumerate(bodies.filter(b=>!b.orientation).map(b=>b.name));
 const hosts=systems.filter(s=>s.tracks[0]?.surface);
 const predicted='20'+eop.slice(4,10).match(/../g).join('-'); // As in eop.261229.p270327.
 const moonList=enumerate(hosts.map(s=>`${s.parent.name} (${enumerate(s.members.slice(1).map(b=>b.name))})`));
 const unmodeled=tucked.filter(b=>!b.orientation).map(b=>b.name);
 const turning='The moons shown of '+enumerate(hosts.map(s=>s.parent.name))+(unmodeled.length?', except '+enumerate(unmodeled)+',':'');
 async function showInfo(){
  if(skyMode){
   if(selected<0)return show('<h2>Gaia DR4</h2>100,000 quality-filtered sources. All-sky sample within approximately 83.3 pc. Select a point to see measurements or <a href="gaia.html">open the 3D atlas</a>.');
   const n=selected;const rows=(await loadText('dr4/info'+Math.floor(n/500)+'.txt')).split('\n');
   const fields=rows[n%500].split('\t');if(fields[0]!==catalog.rows[n][0])throw Error('Catalog ID mismatch');
   show('<h2>Gaia DR4</h2><div id="record"></div><a href="gaia.html">Open 3D atlas ↗</a>');
   $('record').textContent=fields.slice(1).join('\n');return;
  }
  const b=target;
  const system=systemOf.get(b);
  if(system){
   clock.play(false);
   const satellite=b!==system.parent;
   const reference=satellite?system.parent:sun;
   const track=satellite?system.tracks.find(t=>t.id===b.id):system.planet;
   const xyz=km=>km.map(fmt).join(' · ');
   const arc='Zoom out beyond '+system.far/1e6+' million km for its heliocentric arc over the same day.';
   const shown=system.members.slice(1).map(m=>m.name);
   const size=b.host?(round(b)?'Sphere of radius '+b.axesKm[0]:'Volume-equivalent sphere from radii '+b.axesKm.join(' × '))+' km'+(b.radiusSource?' ('+b.radiusSource+')':'')+'. ':'';
   show(`<h2>${b.name}</h2>JPL Horizons · ${b.id} · ${track.targetSolution?'Target: '+track.targetSolution+' · '+reference.name+': '+(track.centerSolution??track.sunSolution):system.parent===earth?'DE441':'MAR099'}
    <p>${moment()} · geometric ICRF</p>
    ${satellite?`<p>${reference.name}-centered XYZ (km)<br>${xyz(add(b.km,reference.km,-1))}</p>`:''}
    <p>Sun-centered XYZ (km)<br>${xyz(b.km)}</p>
    ${!shown.length?'<p>'+arc+'</p>':`<p>Local trails cover the TDB day ${longDay(day)}, including paths behind the planet. ${satellite?'Zoom out from the planet for its heliocentric arc.':arc} Marker rings are not physical disks${system.parent.id===699?' and stay visible through Saturn’s rings':''}.</p>`}
    ${system.tracks.length?'<p>Zoom out and drag to see more of a wide orbit. Search for a moon to center it. Adjust trails and markers in Layers.</p>':''}
    ${system.tracks[0]?.surface?`<p>Moons shown: ${enumerate(shown)}. This is a selection, not a complete list.</p>`:''}
    <p>${b.host?size+(b.surface?'The plain neutral surface is illustrative and shows no real features. '+(b.orientation?'Orientation: '+models.get(b.id)+' model, which a plain surface cannot show.':'No IAU rotation model exists, so it is shown without rotation.'):'Earth’s Moon texture is illustrative and does not rotate.'):'Mean radius: '+fmt(b.r)+' km.'+' Orientation: '+orientationNote(b)}</p>
    <a href="${track.url}">JPL query ↗</a>`);
   return;
  }
  show('<div class="eyebrow">JPL Horizons · ICRF</div><h2>'+(overview?'Solar system':b.name)+'</h2>'+(overview?moment():data.epoch)+
   (overview?'<p>All eight planets and '+moons.length+' moons share one clock. The moons are a selection, not a complete list. Closed loops are illustrative two-body guides at the start epoch. The JPL arcs of the day shown are tiny here; select any planet and zoom out beyond 2 million km to see its arc, or farther for '+enumerate(systems.filter(s=>s.far>2e6).map(s=>s.parent.name+' ('+s.far/1e6+' million km)'))+'. Distant bodies are marked by labels because their disks are smaller than one pixel. Select a destination to approach it.</p>':
    '<p>'+b.kind+' · JPL ID '+b.id+'<br>'+(b===sun?'Nominal':'Mean')+' radius: '+fmt(b.r)+' km<br>Distance from Earth’s center at snapshot: '+fmt(mag(add(b.km,earthStart,-1)))+' km<br>Heliocentric speed: '+mag(b.kms).toFixed(3)+' km/s</p><p>Heliocentric XYZ (km)<br>'+b.km.map(fmt).join(' · ')+'</p>')+
   '<p>'+(overview?'Surfaces and atmospheres are illustrative. The eight planets and the Moon turn by adopted rotation models; for Venus and the giant planets map longitude is illustrative. '+turning+' turn too, but their plain neutral surfaces show no real features. The '+still+' are shown without rotation.':'Surface, orientation and atmosphere are illustrative.')+' Not live imagery.</p><a href="horizons.json">Snapshot & query URLs ↗</a>');
 }
 $('details').onclick=()=>showInfo().catch(alertError);
 $('sources').onclick=()=>show(`<h2>About Cosmic Dive</h2><p>Press C or double-tap the scene to toggle controls. Drag to orbit, pinch or scroll to zoom. Use arrows, +/−, H for Earth, O for overview, N for nearby stars, R to refocus, F for fullscreen and / to search.</p>
 <p><a href="ephemeris/manifest.json">NASA/JPL Horizons</a>, ${COVERAGE}, in weekly files. Geometric positions of the eight planets, Earth’s Moon, Phobos, Deimos, and moons of ${moonList} (one shared clock; illustrative lunar texture on Phobos and Deimos, plain neutral surfaces on the outer planets’ moons). The moons are a selection, not a complete list; camera flights are illustrative, not trajectories.</p>
 <p>Enhanced visibility adds marker rings to small moons. True scale removes these rings. Neither setting changes physical radii or positions. In Layers you can hide a system’s moon labels, markers, trails and destinations. Physical disks remain visible. Search for a moon to restore its system.</p>
 <p>Clock: TDB. UTC is TDB − ${TDB_UTC} s and assumes no new leap second.</p>
 <p>Rotation: Earth in ITRF93 from Horizons, predicted (EOP ${predicted}), and from ${longDate(toUTC(longRangeFrom))} UTC a ${longRange}. The others from NASA/NAIF kernels, checked against Horizons: Moon in the mean Earth frame; Mars and Mercury by the IAU 2015 models. Their map alignment is inferred from landmarks. Venus uses the IAU 2015 solid-body model, but its map shows atmosphere. Jupiter, Saturn, Uranus and Neptune use the IAU 2015 rotation convention, not a solid surface or cloud motion. For these five, map longitude is illustrative. ${turning} use the IAU 2015 models too; their plain surfaces do not show it. Radii of the outer planets’ moons are from NAIF pck00011. The ${still} are shown without rotation${unmodeled.length?'; '+enumerate(unmodeled)+(unmodeled.length>1?' have':' has')+' no IAU rotation model':''}.</p>
 <p>Planet maps and the non-astrometric sky: <a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Reprojected and shaded with illustrative clouds, night lights, atmosphere and rings.</p>
 <p>Gaia DR4: <a href="https://www.cosmos.esa.int/web/gaia-users/credits">ESA/Gaia/DPAC</a>. All-sky sample via Gaia@AIP (CC BY-NC 3.0 IGO), J2017.5, not propagated. Star markers are illustrative, not resolved disks. The scale is measured at the camera focus plane. Names are curated <a href="https://simbad.cds.unistra.fr/simbad/">SIMBAD</a> identifications. Toggle Layers or enter an exact source ID. <a href="dr4/provenance.json">Query</a> · <a href="benchmark.html">Benchmark</a></p>`);
 let active=0;
 function list(){
  const query=search.value.trim().toLowerCase().replace(/^gaia\s*(dr4)?\s*/,'');
  results.replaceChildren();results.hidden=false;$('options').hidden=true;active=0;
  function option(label,action){const btn=document.createElement('button');btn.textContent=label;btn.onclick=action;results.append(btn)}
  for(const b of bodies)if(b.name.toLowerCase().includes(query)||String(b.id)===query)option(b.name,()=>go(b));
  if('solar system'.includes(query))option('Solar system',()=>go(sun,true));
  if('nearby stars'.includes(query))option('Nearby stars',()=>visit());
  for(const [id,name] of names)if(name.toLowerCase().includes(query))option(name,()=>visit(id));
  if(/^\d{10,20}$/.test(query))option('Gaia DR4 '+query,()=>visit(query));
  if(!results.children.length)results.textContent='Search a planet, moon, named star or exact Gaia DR4 ID.';
  results.firstElementChild?.classList.add('active');
 }
 search.oninput=list;search.onfocus=list;
 document.addEventListener('keydown',e=>{
  cancelTap();
  if($('modal').open)return;
  if(e.key==='Escape'){closeMenus();return}
  if(document.activeElement===search){
   const items=results.children;if(!items.length)return;
   if(e.key==='Enter'){items[active].click();e.preventDefault()}
   if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();items[active].classList.remove('active');active=(active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items[active].classList.add('active');items[active].scrollIntoView({block:'nearest'})}
   return;
  }
  if(e.target.matches?.('input,select'))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key.toLowerCase()==='c'){
   if(!e.repeat)toggleControls();
   return;
  }
  const action={'/':()=>{if(document.body.classList.contains('clean'))toggleControls();search.focus()},n:()=>visit(),r:()=>$('focus').click(),h:()=>$('home').click(),o:()=>$('system').click(),f:()=>$('fullscreen').click(),'+':()=>zoom(1.25),'=':()=>zoom(1.25),'-':()=>zoom(.8),arrowleft:()=>aimYaw-=.15,arrowright:()=>aimYaw+=.15,arrowup:()=>aimPitch=Math.min(1.56,aimPitch+.12),arrowdown:()=>aimPitch=Math.max(-1.56,aimPitch-.12)}[e.key.toLowerCase()];
  if(action){e.preventDefault();action();dirty=true}
 });
 window.onresize=()=>{centerDock();if(framed&&!overview&&!skyMode)desired=range(target);dirty=true};
 canvas.onwebglcontextlost=e=>{e.preventDefault();say('other','Graphics context lost. Reload to restore.')};
 update();
 distance=desired=range(earth);
 loadGaia().catch(alertError);
 await Promise.all([...new Set([...bodies.map(b=>b.file),'2k_earth_nightmap.jpg','2k_earth_clouds.jpg','rings.png','8k_stars_milky_way.jpg'])].map(async file=>{
  const url=await renderer.load(file),users=bodies.filter(b=>b.file===file);
  // The dock shows the same bytes, without another request. The fragment only names the map.
  for(const b of users)b.nav.firstChild.style.backgroundImage=`url(${url}#${file})`;
  if(!users.length)URL.revokeObjectURL(url);
 }));
 if(document.body.classList.contains('clean')){
  $('viewHint').hidden=false;
  setTimeout(()=>{$('viewHint').hidden=true},6000);
 }
 unsay(CATALOG);say('start','');earth.nav.scrollIntoView({block:"nearest",inline:"center"});requestAnimationFrame(animate);
}
start().catch(e=>alertError(e,true));
