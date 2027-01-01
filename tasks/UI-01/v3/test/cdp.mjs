// Minimal headless Chrome driver used by the SS-04B tester scripts.
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
export async function open({scale=2,width=1280,height=900,dir}){
 const profile=mkdtempSync(dir+'/profile-');
 const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,`--window-size=${width},${height}`,'--force-device-scale-factor='+scale,'--no-first-run',...(process.env.CHROME_ARGS?.split(';')??[]),'--disable-background-networking','--disable-component-update','--disable-sync','about:blank'],{stdio:['ignore','ignore','pipe']});
 const port=await new Promise((r,j)=>{let s='';chrome.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/127\.0\.0\.1:(\d+)/);if(m)r(m[1])});setTimeout(()=>j(Error('chrome start '+s)),20000).unref()});
 const tab=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page');
 const ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const wait=new Map(),log=[],requests=[];
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){const w=wait.get(m.id);wait.delete(m.id);m.error?w[1](Error(JSON.stringify(m.error))):w[0](m.result)}
  else if(m.method==='Runtime.exceptionThrown')log.push('EXCEPTION '+(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text));
  else if(m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params.type))log.push(m.params.type+' '+m.params.args.map(a=>a.value??a.description).join(' '));
  else if(m.method==='Log.entryAdded'&&['error','warning'].includes(m.params.entry.level))log.push(m.params.entry.level+' '+m.params.entry.text+' '+(m.params.entry.url??''));
  else if(m.method==='Network.responseReceived')requests.push([m.params.response.status,m.params.response.url])};
 let dead=false;chrome.on('exit',(c,s)=>{dead=true;for(const [,j] of wait.values())j(Error('Chrome exited '+c+' '+s));wait.clear()});
 const send=(method,params={})=>{
 if(method==='Page.navigate' && process.env.TEST_PORT)params.url=params.url.replace(':8765/',':'+process.env.TEST_PORT+'/').replace(':8932/',':'+process.env.TEST_PORT+'/');
 return new Promise((r,j)=>{wait.set(++id,[r,j]);ws.send(JSON.stringify({id,method,params}))})};
 for(const d of ['Runtime','Page','Network','Log'])await send(d+'.enable');
 await send('Network.setCacheDisabled',{cacheDisabled:true});
 if(process.env.UI01_REVEAL)await send('Page.addScriptToEvaluateOnNewDocument',{source:`
 document.addEventListener('DOMContentLoaded',()=>{
  if(window!==window.top||!location.pathname.endsWith('/'))return;
  const status=document.getElementById('status');
  if(!status||!document.body.classList.contains('clean'))return;
  const ready=()=>{
   if(!status.hidden)return;
   observer.disconnect();
   document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'c',code:'KeyC',bubbles:true}));
  };
  const observer=new MutationObserver(ready);
  observer.observe(status,{attributes:true,attributeFilter:['hidden']});
  ready();
 },{once:true});`});
 const run=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value};
 const mouse=(type,x,y,o={})=>send('Input.dispatchMouseEvent',{type,x,y,...o});
 return {send,run,mouse,log,requests,sleep:ms=>new Promise(r=>setTimeout(r,ms)),
  shot:async(full)=>Buffer.from((await send('Page.captureScreenshot',{format:'jpeg',quality:80,captureBeyondViewport:!!full})).data,'base64'),
  close:async()=>{ws.close();const gone=new Promise(r=>chrome.on('exit',r));chrome.kill();await gone;try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}}};
}
