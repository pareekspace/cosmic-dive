// node tasks/SS-04B/pages.mjs <profile folder> <page> [seconds] [screenshot.png]
// DPR sets the device pixel ratio (default 2), BASE the server.
// Loads one check page of the local server in headless Chrome and prints its report.
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const [profile,page,seconds=600,shot]=process.argv.slice(2);
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,900','--force-device-scale-factor='+(process.env.DPR??2),'--no-first-run','about:blank'],{stdio:['ignore','ignore','pipe']});
const ws=await new Promise(r=>{let s='';chrome.stderr.on('data',d=>{s+=d;const m=s.match(/ws:\/\/127\.0\.0\.1:(\d+)/);if(m)r(m[1])})});
const [tab]=(await (await fetch(`http://127.0.0.1:${ws}/json`)).json()).filter(t=>t.type==='page');
const socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>socket.onopen=r);
let id=0;const waiting=new Map(),errors=[];
socket.onmessage=({data})=>{const m=JSON.parse(data);if(m.id)waiting.get(m.id)(m.result);else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text)};
const send=(method,params={})=>new Promise(r=>{waiting.set(++id,r);socket.send(JSON.stringify({id,method,params}))});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Network.setCacheDisabled',{cacheDisabled:true});
const base=process.env.BASE??'http://127.0.0.1:8765/';
await send('Page.navigate',{url:base+page});
const began=Date.now();let text='';
while(Date.now()-began<seconds*1000){
 await new Promise(r=>setTimeout(r,1000));
 text=(await send('Runtime.evaluate',{expression:"document.querySelector('pre')?.innerText??document.body?.innerText??''",returnByValue:true}))?.result?.value??'';
 if(text&&!/Running|Loading|Verifying/.test(text)||/FAIL/.test(text))break;
}
if(shot)writeFileSync(shot,Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true})).data,'base64'));
console.log(page,'density',(await send('Runtime.evaluate',{expression:'devicePixelRatio',returnByValue:true})).result.value,((Date.now()-began)/1000).toFixed(0)+' s');console.log(text.slice(0,9000));if(errors.length)console.log('ERRORS',errors.join('\n'));
socket.close();chrome.kill();
