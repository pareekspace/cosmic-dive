// Every file the explorer reads. A connection that fails, or that breaks off before the end, is tried
// again after each of these waits, in ms. An answer from the server is final: an HTTP error is
// reported at once, and the caller judges the content. An abort ends the request and any wait.
export const WAITS=[150,500,1500];
const wait=(ms,signal)=>new Promise((resolve,reject)=>{
 const stop=()=>{clearTimeout(timer);reject(signal.reason)},timer=setTimeout(()=>{signal?.removeEventListener('abort',stop);resolve()},ms);
 signal?.addEventListener('abort',stop,{once:true});
});
// The message names the file. The flag tells the viewer that only a reload tries again.
const failure=text=>Object.assign(Error(text),{reload:true});
// The browser fetches only a few files at a time, and on a slow connection each takes long. So no file
// has a time limit of its own: requests end only when nothing has arrived for any of them for STALL ms.
const STALL=10000,active=new Set();
let stalled;
function progress(){
 clearTimeout(stalled);
 if(active.size)stalled=setTimeout(()=>{for(const controller of active)controller.abort()},STALL);
}
async function read(response){
 const reader=response.body.getReader(),parts=[];
 let length=0;
 for(;;){
  const {done,value}=await reader.read();
  progress();
  if(done)break;
  parts.push(value);length+=value.length;
 }
 const bytes=new Uint8Array(length);
 length=0;
 for(const part of parts){bytes.set(part,length);length+=part.length}
 return bytes;
}
export async function load(url,options={}){
 for(let tries=0;;tries++){
  let response;
  const controller=new AbortController(),abort=()=>controller.abort(options.signal.reason);
  options.signal?.throwIfAborted();
  options.signal?.addEventListener('abort',abort,{once:true});
  active.add(controller);progress();
  try{
   response=await fetch(url,{...options,signal:controller.signal});
   if(response.ok)return await read(response);
  }catch(error){
   options.signal?.throwIfAborted();
   if(controller.signal.aborted)throw failure(`Timed out loading ${url}: nothing arrived for 10 seconds`);
   if(tries===WAITS.length)throw failure(`Could not load ${url}: the connection failed`);
   await wait(WAITS[tries],options.signal);
   continue;
  }finally{
   active.delete(controller);progress();options.signal?.removeEventListener('abort',abort);
  }
  throw failure('Unavailable: '+url);
 }
}
export const loadText=async url=>new TextDecoder().decode(await load(url));
