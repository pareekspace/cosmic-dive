// Tester's own typed-date checks, real key, mouse and touch events. TEST_PORT=18700 node own-dates.mjs PROJECT TMP [phone]
import {drive} from './own-drive.mjs';
const phone=process.argv[4]==='phone',c=await drive({TMP:process.argv[3],phone,folder:phone?'phone':'desktop'}),{b,say,need,text,key,click,press,type,select,secs,ready,shot,until}=c;
const DAY=86400,value=()=>b.run("document.getElementById('date').value"),status=()=>b.run("document.getElementById('status').hidden?'':document.getElementById('status').innerText");
// Independent of the date field: seconds from the UTC credit line, +69.184 s.
const clock=()=>b.run("(Date.parse(document.getElementById('credit').textContent.split('/').pop().trim().replace(' UTC','Z').replace(/(\\d+) (\\w+) (\\d+) /,'$1 $2 $3 '))-Date.UTC(2026,11,29))/1000+70");
const dayN=iso=>(Date.parse(iso)-Date.UTC(2026,11,29))/864e5,dmy=iso=>iso.split('-').reverse().join('');
const focus=()=>b.run("document.getElementById('date').focus()"),off=()=>b.run("document.activeElement.blur()");
const box=()=>b.run("{const r=document.getElementById('date').getBoundingClientRect();({x:r.x,y:r.y,w:r.width,h:r.height})}");
const settle=()=>until("!/^Loading/.test(document.getElementById('status').innerText)||document.getElementById('status').hidden",15000);
const set=async iso=>{await off();await b.run(`{const e=document.getElementById('date');e.value='${iso}';e.dispatchEvent(new Event('change'))}`);await b.sleep(150);await settle();await b.sleep(60);need(Math.floor(await clock()/DAY+1e-6)===dayN(iso),'set '+iso+' got '+await clock())};
const at=async(iso,m)=>{await b.sleep(150);await settle();await b.sleep(80);const t=await clock(),v=await value();need(Math.abs(t/DAY-dayN(iso))<.01&&v===iso,`${m}: wanted ${iso}, clock day ${(t/DAY).toFixed(3)} (${dayN(iso)}), field ${v}, status "${await status()}"`)};
const outside=async()=>{const p=await b.run("{const r=document.querySelector('.brand').getBoundingClientRect();({x:r.x+r.width/2,y:r.y+r.height/2})}");await press(p.x,p.y);need(!await b.run("document.getElementById('modal').open"),'a dialog opened')};
await b.send('Page.navigate',{url:`http://127.0.0.1:${process.env.TEST_PORT}/`});await ready();await b.sleep(800);
const cases=[['2027-01-10','2027-03-29'],['2027-03-20','2027-03-29'],['2027-01-10','2027-02-21'],['2026-12-29','2027-02-15'],['2027-03-05','2027-03-12'],['2027-02-10','2027-03-25']];
for(const pause of [60,250])for(const [a,z] of cases)for(const how of ['Enter','Tab','click']){
 await set(a);const t=await clock();await focus();for(const d of dmy(z)){await key(d);await b.sleep(pause)}
 need(await clock()===t&&await value()===z,`${a}>${z}: moved while typing, or field ${await value()}`);
 if(how==='click')await outside();else if(how==='Tab'){await key('Tab');await key('Tab')}else await key('Enter');
 await at(z,`${a}>${z} ${pause} ms ${how}`)}
say('typed dates, checks so far',c.n,'bad',c.bad);
// Then the next button or Play: leaving applies first, the button acts on the new date.
await set('2027-01-10');await focus();await type(dmy('2027-03-05'));await click('#nextDay');await at('2027-03-06','typed, then Next day');
await set('2027-01-10');await select('speed','1');await focus();await type(dmy('2027-03-05'));await click('#play');await b.sleep(900);await settle();need(await text('play')==='Pause','Play after typing');await click('#play');await at('2027-03-05','typed, then Play');
// One part only, chosen with the mouse.
await set('2027-02-15');{const r=await box();await press(r.x+14,r.y+r.h/2);const open=await b.run("document.activeElement.id");await key('2');await key('5');const v=await value();say('click on the day part: focus',open,'typed 25, field',v);if(v==='2027-02-25'){await outside();await at('2027-02-25','day part only')}await key('Escape')}
// Escape: in the middle, complete, and after a refusal.
for(const s of ['2','2903','29032027','01052028']){await set('2027-02-15');const t=await clock();await focus();await type(s);if(s==='01052028'){await key('Enter');need(/^No data for 1 May 2028/.test(await status()),'refusal '+await status())}await key('Escape');need(await value()==='2027-02-15'&&await clock()===t&&!await status(),`Escape after ${s}: ${await value()} "${await status()}"`);await off();await at('2027-02-15','Escape then leave '+s)}
// Cleared and incomplete field.
for(const how of ['Enter','leave']){await set('2027-02-15');const t=await clock();await focus();await key('Backspace');const v=await value();how==='Enter'?await key('Enter'):await off();await b.sleep(150);say('cleared day part: field',JSON.stringify(v),how,'-> field',JSON.stringify(await value()),'status',await status());need(await clock()===t,'cleared moved');await off();await b.sleep(100);need(await value()==='2027-02-15'&&await clock()===t,'cleared field stays '+await value());}
// Refused: the clock keeps its time; message timing; then a good date.
for(const how of ['Enter','leave']){await set('2027-02-15');const t=await clock();await focus();await type(dmy('2028-05-01'));how==='Enter'?await key('Enter'):await outside();await b.sleep(150);need(/^No data for 1 May 2028/.test(await status())&&await clock()===t,how+' refusal '+await status());await shot('refused-'+how);need(await value()===(how==='Enter'?'2028-05-01':'2027-02-15'),how+' field '+await value());
 const t0=Date.now();let gone=0;if(how==='Enter'){await b.sleep(9500);need(/^No data/.test(await status()),'reason vanished while the refused date stands');await off();await b.sleep(150);need(!await status()&&await value()==='2027-02-15','reason after leaving '+await status())}
 else{while(Date.now()-t0<12000&&await status())await b.sleep(50);gone=(Date.now()-t0)/1000;say('reason after leaving stays',gone.toFixed(1),'s');need(gone>7&&gone<9,'reason time '+gone)}}
// The reason must end when the user moves on.
await set('2027-02-15');await focus();await type(dmy('2028-05-01'));await outside();await b.sleep(100);await click('#nextDay');await b.sleep(400);need(!await status(),'INFO reason stays after Next day: '+await status());await at('2027-02-16','refused, then Next day');await b.sleep(8200);await at('2027-02-16','after the timer');
// Two refusals, the first timer must not end the second reason early.
await set('2027-02-15');await focus();await type(dmy('2028-05-01'));await outside();await b.sleep(5000);await focus();await type(dmy('2028-05-01'));await outside();{const t0=Date.now();while(Date.now()-t0<12000&&await status())await b.sleep(50);say('same refusal again 5 s later: reason stays',((Date.now()-t0)/1000).toFixed(1),'s')}
// During playback.
await set('2027-01-10');await select('speed','600');await click('#play');await b.sleep(500);await focus();for(const d of dmy('2027-03-12')){await key(d);await b.sleep(250)}need(await value()==='2027-03-12'&&await text('play')==='Pause','typing in playback: '+await value());{const t=await clock();need(t>dayN('2027-01-10')*DAY+1000,'playback stopped')}
await key('Enter');await b.sleep(700);await settle();need(Math.floor(await clock()/DAY)===dayN('2027-03-12')&&await text('play')==='Pause','playback goes on from the new date '+await clock()+' '+await text('play'));await b.sleep(500);
await select('speed','86400');await off();await b.sleep(1200);need(Math.floor(await clock()/DAY)>dayN('2027-03-12')&&Math.abs(dayN(await value())-await clock()/DAY)<2,'field follows playback again '+await value());
await focus();await type('2');await b.sleep(1500);const mid=await value();await key('Escape');await b.sleep(100);need(Math.abs(dayN(await value())-await clock()/DAY)<2,'Escape in playback '+mid+' '+await value());await off();await select('speed','600');if(await text('play')==='Pause')await click('#play');
// While a week is loading.
await set('2027-01-10');const net=ms=>b.send('Network.emulateNetworkConditions',{offline:false,latency:ms,downloadThroughput:-1,uploadThroughput:-1});
await b.send('Page.navigate',{url:`http://127.0.0.1:${process.env.TEST_PORT}/`});await ready();await b.sleep(800);await net(2500);
await focus();await type(dmy('2027-02-21'));await key('Enter');await b.sleep(200);say('slow:',await status(),'field',await value());need(/^Loading 21 Feb 2027/.test(await status()),'loading text');await type(dmy('2027-03-25'));const v1=await value();await b.sleep(3200);say('typed during loading: field',v1,'then, loaded,',await value(),'clock day',await clock()/DAY);need(await value()==='2027-03-25','loading wrote into the field');await key('Enter');await b.sleep(300);await settle();await at('2027-03-25','typed while loading');
await focus();await type(dmy('2027-01-25'));await key('Enter');await b.sleep(150);const l1=await status();await type(dmy('2028-05-01'));await outside();await b.sleep(150);const l2=await status();say('refused while loading:',l1,'->',l2);need(/^No data/.test(l2),'the reason for a refused date is not shown while a week is loading: "'+l2+'"');await b.sleep(4000);say('  then',await status(),await value(),(await clock()/DAY).toFixed(3));need(await value()===new Date(Date.UTC(2026,11,29)+Math.floor(await clock()/DAY)*864e5).toISOString().slice(0,10),'field and clock differ');
await net(0);await b.sleep(500);
// Arrow keys and keyboard shortcuts.
await set('2027-02-15');await focus();await key('ArrowUp');await at('2027-02-16','ArrowUp');await focus();await key('ArrowDown');await key('ArrowDown');await at('2027-02-14','ArrowDown');await focus();await key('ArrowRight');await key('ArrowUp');await at('2027-03-14','ArrowRight, ArrowUp');
await focus();await key('1');await key('ArrowUp');say('digit 1 then ArrowUp: field',await value());await at(await value(),'digit then arrow');
await set('2027-02-15');const title=()=>text('title');await click('#system');await b.sleep(400);const t1=await title();await focus();await type(dmy('2027-03-01'));await key('h');await b.sleep(300);need(await title()===t1,'H inside the field flew home');await key('Enter');await at('2027-03-01','letters ignored');
await off();await key('h');await b.sleep(500);need(/Earth/.test(await title()),'H after the field '+await title());await key('/');need(await b.run("document.activeElement.id")==='search','/ shortcut');await key('Escape');await off();
// Click in the field again while digits wait; an incomplete date followed by a click in the field.
await set('2027-02-15');await focus();await type(dmy('2027-03-05'));{const r=await box();await press(r.x+14,r.y+r.h/2);await b.sleep(100);say('click in the field with digits waiting: field',await value());await outside();await at('2027-03-05','click in the field, then leave')}
await set('2027-02-15');await focus();await key('Backspace');{const r=await box();await press(r.x+14,r.y+r.h/2);await b.sleep(100);await outside();await b.sleep(200);const v=await value();say('cleared part, click in the field, leave: field',JSON.stringify(v));need(v==='2027-02-15','field stays empty: '+JSON.stringify(v)+', clock day '+(await clock()/DAY).toFixed(2));await shot('cleared-click-leave')}
await set('2027-02-15');await shot('end');await c.end(phone?'phone':'desktop');process.exit(0);
