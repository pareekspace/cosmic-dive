// The real explorer in headless Chrome, 1280x800 at 2x, real clock. Hooks only watch: frames, draws, GPU objects.
import {open} from './cdp.mjs';import {fast} from './speed.mjs';
const hooks=gpu=>`{
 const S=window.S={frames:[],made:0,freed:0,errors:[],spheres:[],gl:null,q:[],gpu:[],drew:0};
 const G=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(...a){const c=G.apply(this,a);if(!c||a[0]!=='webgl2'||S.gl)return c;S.gl=c;
  for(const k of ['createTexture','createBuffer','createProgram','createFramebuffer']){const f=c[k].bind(c);c[k]=()=>{S.made++;return f()}}
  for(const k of ['deleteTexture','deleteBuffer','deleteProgram','deleteFramebuffer']){const f=c[k].bind(c);c[k]=x=>{S.freed++;return f(x)}}
  const d=c.drawArrays.bind(c);c.drawArrays=(...v)=>{S.drew++;if(S.watch){const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'center');if(l)S.spheres.push([...c.getUniform(p,l),c.getUniform(p,c.getUniformLocation(p,'focal'))]);d(...v);const e=c.getError();if(e)S.errors.push(e)}else d(...v)};
  S.timer=${gpu}&&c.getExtension('EXT_disjoint_timer_query_webgl2');return c};
 const raf=window.requestAnimationFrame.bind(window);let last=0;
 window.requestAnimationFrame=f=>f.name!=='animate'?raf(f):raf(t=>{
  const c=S.gl,x=S.timer;S.drew=0;const shown=S.spheres;S.spheres=[];let q;if(S.on&&x){q=c.createQuery();c.beginQuery(x.TIME_ELAPSED_EXT,q)}
  const s=performance.now();f(t);const e=performance.now();if(!S.drew)S.spheres=shown; // Idle: the last frame stays on screen.
  
  if(q){c.endQuery(x.TIME_ELAPSED_EXT);if(S.drew)S.q.push(q);else c.deleteQuery(q);
   while(S.q.length&&c.getQueryParameter(S.q[0],c.QUERY_RESULT_AVAILABLE)){const y=S.q.shift();if(!c.getParameter(x.GPU_DISJOINT_EXT))S.gpu.push(c.getQueryParameter(y,c.QUERY_RESULT)/1e6);c.deleteQuery(y)}}
  if(S.on&&last)S.frames.push([t-last,e-s,S.drew]);last=t;S.each?.(t)});
}`;
export async function start(T,{gpu=false,quick=false,before=''}={}){
 const b=await open({scale:2,width:1280,height:800,dir:T});
 await b.send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:2,mobile:false});
 if(quick)await fast(b);
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:hooks(gpu)+before});
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
 b.until=async(js,ms=30000,what=js)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return;await b.sleep(40)}throw Error('Timed out: '+what+' | '+await b.run("document.getElementById('status').textContent"))};
 await b.until("document.getElementById('status').hidden&&performance.getEntriesByType('resource').filter(e=>/dr4\\/points/.test(e.name)&&e.responseEnd).length>=20");
 b.click=id=>b.run(`document.getElementById('${id}').click()`);
 b.find=q=>b.run(`{const s=document.getElementById('search');s.value='${q}';s.dispatchEvent(new Event('input'));document.getElementById('results').firstElementChild.click()}`);
 b.set=(id,v,ev='change')=>b.run(`{const e=document.getElementById('${id}');e.value='${v}';e.dispatchEvent(new Event('${ev}'))}`);
 b.text=id=>b.run(`document.getElementById('${id}').innerText`);
 b.date=()=>b.run("document.getElementById('date').value+' '+document.getElementById('clock').textContent");
 return b;
}
export function log(){let bad=0,n=0;const L=[];const say=(...x)=>{L.push(x.join(' '));console.log(...x)};
 return {say,need:(ok,m)=>{n++;if(!ok){bad++;say('FAIL',m)}return ok},end:()=>{say('checks',n,bad?'RESULT FAIL '+bad:'RESULT PASS');return L.join('\n')+'\n'}}}
