import {open} from './cdp.mjs';
import {writeFileSync} from 'node:fs';
const [dir,out]=process.argv.slice(2),b=await open({dir,width:1024,height:768,scale:2});
const lines=[];let tests=0,bad=0;
const note=(...a)=>{console.log(...a);lines.push(a.join(' '));writeFileSync(out+'/edges.txt',lines.join('\n')+'\n')};
const check=(v,m)=>{tests++;if(!v){bad++;note('FAIL',m)}};
const setup=()=>{
 Date.now=()=>Date.UTC(2026,11,31,15,0,0);
 const f=fetch.bind(window);
 window.rules={};window.release={};
 window.fetch=async (url,opt)=>{
  const k=+String(url).match(/week-(\d+)/)?.[1],r=rules[k];
  if(r==='hold')await new Promise((resolve,reject)=>{release[k]=resolve;opt?.signal?.addEventListener('abort',()=>reject(opt.signal.reason))});
  if(rules[k]===404)return new Response('',{status:404});
  return f(url,opt);
 };
 window.U=id=>document.getElementById(id);
 window.send=(id,v,e='change')=>{U(id).value=v;U(id).dispatchEvent(new Event(e))};
 window.state=()=>[U('date').value,+U('elapsed').value,U('status').hidden?'':U('status').textContent,U('play').textContent];
 window.changeDisplay=()=>{const a=[];for(let id of ['trails','moons-399','moons-499','moons-599','moons-699','moons-799','moons-899']){
  U(id).click();a.push(state());U(id).click();a.push(state())
 }
 for(const v of ['true','enhanced']){send('scale',v);a.push(state())}
 for(const v of [1,60,600,3600,86400]){send('speed',v);a.push(state())}
 return a};
};
const get=b.run;
async function wait(exp){for(let i=0;i<200;i++){if(await get(exp).catch(()=>false))return;await b.sleep(50)}throw Error('timeout '+exp+' '+JSON.stringify(await get('state()')))}
async function stays(reason){
 const s=await get('state()'),a=await get('changeDisplay()');
 note(reason,JSON.stringify(s),a.length);
 check(s[2].startsWith(reason),reason+' message '+s);
 for(const t of a)check(t[0]===s[0]&&t[1]===s[1]&&t[2]===s[2],reason+' '+t);
}
try{
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+setup+')()'});
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
 await wait("U('status').hidden&&U('speed')");
 await get("rules[6]='hold';send('date','2027-02-08')");
 await wait("state()[0]==='2027-02-08'&&!!release[6]");
 await get("send('elapsed',86395,'input');U('nextDay').click()");
 await stays('Loading');
 await get("rules[6]=404;release[6]()");await wait("state()[2].startsWith('No data')");
 await stays('No data');
 await get("rules[6]='hold';delete release[6];U('play').click()");
 await wait("state()[2].startsWith('Loading')&&release[6]!==undefined");
 await stays('Loading');
 await get("rules[6]=null;release[6]()");
 await wait("state()[0]==='2027-02-09'");await get("U('play').click()");
 note('after seam',JSON.stringify(await get('state()')));
 await get("rules[11]='hold';send('date','2027-03-22')");
 await wait('!!release[11]');await stays('Loading');
 await get("U('now').click();rules[11]=null;release[11]()");await wait("state()[0]==='2026-12-31'");await b.sleep(500);
 check(await get("state()[0]==='2026-12-31'&&!state()[2]"),'Now cancels a late seek');
 await get("rules[5]=404;send('date','2027-02-03')");await wait("state()[2].startsWith('No data')");
 for(const [which,reason] of [[5,'No data'],[8,'Loading']]){
  if(which===8){await get("rules[8]='hold';send('date','2027-02-25')");await wait("!!release[8]")}
  const e=await get(`(()=>{if(U('moons-699').checked)U('moons-699').click();send('search','Dione','input');U('results').firstElementChild.click();return [U('title').textContent,U('moons-699').checked,state()[2],/Showing moons of Saturn/.test(document.body.innerText)&&U('notice').getAttribute('role')==='status'&&U('notice').offsetHeight>0]})()`);
  note('restore',reason,JSON.stringify(e));
  check(e[0]==='Dione'&&e[1]&&e[2].startsWith(reason)&&e[3],reason+' restore announcement');
 }
 await get("rules[8]=null;release[8]();send('date','2027-02-03')");await wait("state()[2].startsWith('No data')");
 await get("document.querySelector('link[rel=stylesheet]').dispatchEvent(new Event('error'))");await b.sleep(3300);await stays('No data');
 await get("send('date','2026-12-29')");await b.sleep(300);
 note('after style loss and clock recovery',JSON.stringify(await get('state()')));
 check(await get("state()[0]==='2026-12-29'&&!state()[2].startsWith('No data')"),'recovery after late style error');
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 const tap=async id=>{let [x,y]=await get("(()=>{const r=U('"+id+"').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await b.sleep(300)};
 await tap('nextDay');check(await get("state()[0]==='2026-12-30'"),'emulated touch next day');
 await tap('previousDay');check(await get("state()[0]==='2026-12-29'"),'emulated touch previous day');
 note('checks',tests,bad?'RESULT FAIL '+bad:'RESULT PASS');
}catch(e){note('ABORT',e.stack);process.exitCode=1}finally{await b.close()}
process.exit(process.exitCode||0);
