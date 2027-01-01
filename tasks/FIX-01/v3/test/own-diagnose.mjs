// Why did the stopped v1 tester's own-dates.mjs report failures? Same driver, same first steps, one cause at a time.
// TEST_PORT=18700 node own-diagnose.mjs x TMP
import {drive} from './own-drive.mjs';
const c=await drive({TMP:process.argv[3],folder:'diagnose'}),{b,say,need,key,press,ready}=c;
const st=()=>b.run("({modal:document.getElementById('modal').open,content:document.getElementById('content').innerText.slice(0,40),focus:document.activeElement.id||document.activeElement.tagName,field:document.getElementById('date').value,credit:document.getElementById('credit').textContent})");
const set=async v=>{await b.run(`{const e=document.getElementById('date');e.value='${v}';e.dispatchEvent(new Event('change'))}`);await b.sleep(900)};
const focus=()=>b.run("document.activeElement.blur();document.getElementById('date').focus()");
await b.send('Page.navigate',{url:`http://127.0.0.1:${process.env.TEST_PORT}/`});await ready();await b.sleep(800);
await set('2027-01-10');let s=await st();say('A. start date set          ',JSON.stringify(s));
const shown=(Date.parse(s.credit.split('/').pop().trim().replace(' UTC','Z'))-Date.UTC(2026,11,29))/1000;say('   shown UTC + 69.184 =',shown+69.184,'; exact TDB =',12*86400,'; the page shows whole UTC seconds, rounded down, so the script is up to 1 s low');need(Math.ceil(shown+69.184)===12*86400,'rounding explanation');
await focus();for(const d of '29032027')await key(d);s=await st();say('B. typed, nothing clicked  ',JSON.stringify(s));need(s.field==='2027-03-29'&&!s.modal,'typing before the click');
await press(700,330);await b.sleep(300);s=await st();say('C. clicked at 700,330      ',JSON.stringify(s));need(s.modal&&/29|28 MAR/.test(s.credit),'the click opens a dialog');await c.shot('dialog');
await set('2027-03-20');await focus();for(const d of '29032027')await key(d);s=await st();say('D. typing behind the dialog',JSON.stringify(s));need(s.field==='2027-03-20'&&s.focus!=='date','the field cannot have the focus behind a modal dialog');
await key('Escape');await b.sleep(200);if((await st()).modal)await c.click('#close');await focus();for(const d of '29032027')await key(d);s=await st();say('E. dialog closed, same keys',JSON.stringify(s));need(s.field==='2027-03-29','typing works again');
await key('Enter');await b.sleep(800);s=await st();say('F. Enter                   ',JSON.stringify(s));need(/28 MAR 2027 23:58:50/.test(s.credit),'date applied');
await c.end('diagnose');process.exit(0);
