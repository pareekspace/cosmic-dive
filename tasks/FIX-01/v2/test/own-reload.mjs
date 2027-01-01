// Do the controls tell the truth after a reload or history back? TEST_PORT=18700 node reload.mjs PROJECT TMP
import {drive} from './own-drive.mjs';
// An app-free page first: does this Chrome restore form controls at all on the same Page.reload?
const c=await drive({TMP:process.argv[3],folder:'reload'}),{b,say,need,text,click,key,shot,date,secs,find,select,rings,labels,trail,ready,still,setDate}=c,url=`http://127.0.0.1:${process.env.TEST_PORT}/`;
await b.send('Network.setCacheDisabled',{cacheDisabled:false}); // As in a normal browser, so that history back may keep the page.
const shown=()=>b.run("({speed:document.getElementById('speed').value,play:document.getElementById('play').textContent,scale:document.getElementById('scale').value,note:document.getElementById('markerNote').textContent,trails:document.getElementById('trails').checked,names:document.getElementById('names').checked,gaia:document.getElementById('gaia').checked,jupiter:document.getElementById('moons-599').checked,slider:document.getElementById('elapsed').value,date:document.getElementById('date').value+' '+document.getElementById('clock').textContent,persisted:!!window.kept,type:performance.getEntriesByType('navigation')[0].type})");
const wide=async()=>{await find('Jupiter');for(let i=0;i<6;i++)await click('#minus');await b.sleep(300);await still()};
async function behaviour(label){ // What is true, against what the controls say.
 const s=await shown();say(label,'controls:',JSON.stringify(s));await shot(label+'-1-arrived');
 const starsAtOnce=await b.run('S.lastStars');await wide();const r={rings:await rings(),labels:await labels(),trail:await trail(),stars:await b.run('S.lastStars'),starsAtOnce};await shot(label+'-2-jupiter');
 await b.run("document.activeElement.blur()");const a=await secs(),t=Date.now();await click('#play');await b.sleep(2500);need(await text('play')==='Pause','button while playing');const z=await secs(),dt=(Date.now()-t)/1000;await shot(label+'-3-playing');await click('#play');const play=await text('play');r.rate=Math.round((z-a)/dt);r.playText=play;
 say(label,'behaviour:',JSON.stringify(r));
 const e={speed:Math.abs(r.rate/+s.speed-1)<.4,play:play.replace(/,/g,'').endsWith('×'+s.speed),rings:(r.rings>0)===(s.scale==='enhanced'&&s.jupiter),note:/True/.test(s.note)===(s.scale==='true'),trails:(r.trail>0)===(s.trails&&s.jupiter),labels:(r.labels>0)===s.names,gaia:(r.stars>=1e5)===s.gaia};
 for(const [k,ok] of Object.entries(e))need(ok,`${label}: the ${k} control does not match the behaviour`);return [s,r]}
async function change(){await wide();await select('speed','86400');await click('#layers');await select('scale','true');for(const id of ['trails','names','gaia'])await click('#'+id);await click('#layers');await b.sleep(400)}
if(process.env.PLAIN){await b.send('Page.navigate',{url:process.env.PLAIN});await b.sleep(400);const get=()=>b.run("document.getElementById('s').value+' '+document.getElementById('c').checked");
 await click('#c');await b.run("document.getElementById('s').focus()");await key('End');const x=await get();for(const [how,go] of [['Page.reload',()=>b.send('Page.reload',{})],['location.reload()',()=>b.run('setTimeout(()=>location.reload(),0)')]]){await go();await b.sleep(700);say('plain page: before',x,'| after',how,await get())}}
await b.send('Page.navigate',{url});await ready();await b.run('window.kept=true');await change();await behaviour('0-before');await b.run('window.kept=undefined');
await b.send('Page.reload',{});await b.sleep(500);await ready();
await behaviour('1-reload');
// Can the user repair it? Choosing the shown value again fires no change event.
{const v=await b.run("document.getElementById('speed').value");await b.run("document.getElementById('speed').focus()");await key(v==='86400'?'End':'Home');say('1-reload: choosing the shown speed again leaves',await text('play'))}
// History back, from another page of the app, with the page cache as Chrome decides.
await b.send('Page.navigate',{url});await b.sleep(800);await c.until("document.getElementById('status').hidden");await b.sleep(1500);await still();
say('2-fresh navigation controls:',JSON.stringify(await shown()));
await b.run("document.getElementById('speed').value");await wide();
await select('speed','86400');await click('#layers');if(await b.run("document.getElementById('scale').value")!=='true')await select('scale','true');for(const id of ['trails','names','gaia'])if(await b.run(`document.getElementById('${id}').checked`))await click('#'+id);await click('#layers');await b.run('window.kept=true');
await b.send('Page.navigate',{url:url+'coverage.html'});await b.sleep(1200);say('left to',await b.run('location.pathname'));
const h=await b.send('Page.getNavigationHistory');await b.send('Page.navigateToHistoryEntry',{entryId:h.entries[h.currentIndex-1].id});await b.sleep(800);await c.until("document.getElementById('status').hidden");await b.sleep(1500);await still();
await behaviour('3-back');
// The same with the page cache off, as when a browser has dropped the page.
await b.send('Page.setBypassCSP',{enabled:false});await b.send('Network.setCacheDisabled',{cacheDisabled:true});
await c.end('reload');process.exit(0);
