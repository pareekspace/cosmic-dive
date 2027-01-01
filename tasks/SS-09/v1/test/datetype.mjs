// What happens when a person types a date? Each digit with a pause, as real key events. TEST_PORT=18700 node datetype.mjs PROJECT TMP
import {drive} from './drive.mjs';
const c=await drive({TMP:process.argv[3],folder:'date'}),{b,say,need,text,key,date,ready,shot}=c;
await b.send('Page.navigate',{url:`http://127.0.0.1:${process.env.TEST_PORT}/`});await ready();
const set=v=>b.run(`{const e=document.getElementById('date');e.blur();e.value='${v}';e.dispatchEvent(new Event('change'))}`);
const value=()=>b.run("document.getElementById('date').value");
async function type(from,digits,want,pause){await set(from);await b.sleep(700);const start=await date();await b.run("document.getElementById('date').focus()");const seen=[];
 for(const d of digits){await key(d);await b.sleep(pause);seen.push(d+'>'+(await value()||'(incomplete)')+(await b.run("document.getElementById('status').hidden")?'':' ['+(await text('status')).slice(0,28)+']'))}
 await b.sleep(500);const end=await date();await b.run("document.activeElement.blur()");await b.sleep(400);const after=await date();say(`from ${start}, typed ${digits} (day month year), ${pause} ms per digit: field ${seen.join(', ')} | clock ${end}, after leaving the field ${after}`);return after}
let wrong=0;const cases=[['2027-01-10','29032027','2027-03-29'],['2027-03-20','29032027','2027-03-29'],['2027-01-10','21022027','2027-02-21'],['2026-12-29','15022027','2027-02-15'],['2027-03-05','12032027','2027-03-12'],['2027-02-10','25032027','2027-03-25']];
for(const pause of [60,250])for(const [a,d,w] of cases){const got=await type(a,d,w,pause);if(got.slice(0,10)!==w){wrong++;say('   WRONG: wanted',w)}}
say('typed dates that ended elsewhere:',wrong,'of',2*cases.length);
await type('2027-02-15','01052028','refused',250);await shot('after-refused');
// The plain control for comparison: same field and limits, no app code.
await b.run("{const e=document.createElement('input');e.type='date';e.min='2026-12-29';e.max='2027-03-29';e.id='plain';e.style='position:fixed;left:9px;top:300px;z-index:99';document.body.append(e)}");
for(const [a,d,w] of cases){await b.run(`document.getElementById('plain').value='${a}';document.getElementById('plain').blur();document.getElementById('plain').focus()`);for(const x of d){await key(x);await b.sleep(60)}const v=await b.run("document.getElementById('plain').value");say('plain field from',a,'typed',d,'->',v,v===w?'':'WRONG')}
await c.end('datetype');process.exit(0);
