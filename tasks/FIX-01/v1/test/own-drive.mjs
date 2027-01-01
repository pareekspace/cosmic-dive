// Shared by browser.mjs and reload.mjs: Chrome, watch-only hooks, real mouse, touch and keyboard events through CDP.
import {open} from './cdp.mjs';import {writeFileSync,mkdirSync} from 'node:fs';
export async function drive({TMP,phone=false,folder}){
const V=import.meta.dirname,S=V+'/own/'+folder+'/';mkdirSync(S,{recursive:true});
const c={n:0,bad:0,L:[],V,S};c.say=(...x)=>{c.L.push(x.join(' '));console.log(...x)};c.need=(ok,m)=>{c.n++;if(!ok){c.bad++;c.say('FAIL',m)}return ok};const {need}=c;
const b=c.b=await open({scale:phone?3:2,width:phone?390:1440,height:phone?844:900,dir:TMP});
const size=c.size=phone?{width:390,height:844,deviceScaleFactor:3,mobile:true}:{width:1440,height:900,deviceScaleFactor:2,mobile:false};
await b.send('Emulation.setDeviceMetricsOverride',size);if(phone)await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
// Watches only: draws, GL errors after each draw call, sphere centers and star draws given to the GPU.
await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`{const S=window.S={drew:0,gl:[],balls:[],last:[],stars:0,lastStars:0,idle:0};const G=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(...a){const c=G.apply(this,a);if(!c||a[0]!=='webgl2'||S.c)return c;S.c=c;const d=c.drawArrays.bind(c);
c.drawArrays=(...v)=>{S.drew++;if(v[0]===c.POINTS)S.stars+=v[2];const p=c.getParameter(c.CURRENT_PROGRAM),l=c.getUniformLocation(p,'center');if(l)S.balls.push([...c.getUniform(p,l)]);d(...v);const e=c.getError();if(e)S.gl.push(e)};
return c};
const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>r(t=>{S.drew=0;S.balls=[];S.stars=0;f(t);if(S.drew){S.last=S.balls;S.lastStars=S.stars;S.idle=0}else S.idle++})}`});
c.until=async(js,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.run(js).catch(()=>false))return true;await b.sleep(50)}need(false,'timed out: '+js);return false};
c.ready=async()=>{await c.until("document.getElementById('status').hidden&&performance.getEntriesByType('resource').filter(e=>/dr4\\/points/.test(e.name)&&e.responseEnd).length>=20",30000);await c.still()};
c.still=()=>c.until('S.idle>8',12000);c.text=id=>b.run(`document.getElementById('${id}').innerText`);
c.press=async(x,y)=>{if(phone){await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else{await b.mouse('mouseMoved',x,y);await b.mouse('mousePressed',x,y,{button:'left',clickCount:1});await b.mouse('mouseReleased',x,y,{button:'left',clickCount:1})}await b.sleep(60)};
// A click counts only if the element is really the topmost thing at that point.
c.click=async sel=>{const p=await b.run(`{const e=document.querySelector(${JSON.stringify(sel)});if(!e)null;else{e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);({x,y,hit:!!h&&(e===h||e.contains(h)||h.contains(e)),w:r.width,off:!!e.disabled})}}`);
 if(!need(p&&p.w>0&&p.hit&&!p.off,'cannot click '+sel+' '+JSON.stringify(p)))return false;await c.press(p.x,p.y);return true};
const codes={Tab:9,' ':32,Backspace:8,Enter:13,Escape:27,ArrowRight:39,ArrowLeft:37,ArrowUp:38,ArrowDown:40,Home:36,End:35};
c.key=async k=>{const vk=codes[k]??k.toUpperCase().charCodeAt(0);await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:k,windowsVirtualKeyCode:vk,...codes[k]?{}:{text:k}});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:k,windowsVirtualKeyCode:vk});await b.sleep(40)};
c.type=async s=>{for(const x of s)await c.key(x)};
c.shot=async name=>writeFileSync(S+name+'.jpg',await b.shot());
c.date=()=>b.run("document.getElementById('date').value+' '+document.getElementById('clock').textContent");
c.secs=()=>b.run("(Date.parse(document.getElementById('date').value)-Date.UTC(2026,11,29))/1000+document.getElementById('clock').textContent.split(':').reduce((a,v)=>a*60+ +v,0)");
c.find=async(q,title=q)=>{await c.click('#search');await c.type(q);await c.until("!document.getElementById('results').hidden&&document.getElementById('results').children.length>0");
 await c.click('#results button');await c.until(`document.getElementById('title').textContent===${JSON.stringify(title)}`,6000);await b.sleep(200);await c.still()};
c.select=async(id,v)=>{const k=await b.run(`{const e=document.getElementById('${id}');e.focus();[...e.options].findIndex(o=>o.value==='${v}')-e.selectedIndex}`);for(let i=0;i<Math.abs(k);i++)await c.key(k>0?'ArrowDown':'ArrowUp');need(await b.run(`document.getElementById('${id}').value`)===v,id+' did not become '+v)};
// The date field, typed digit by digit in the field's own order.
c.setDate=async iso=>{const [y,m,d]=iso.split('-');const order=process.env.DATE_ORDER||'dmy';await b.run("document.getElementById('date').blur();document.getElementById('date').focus()"); // As the field shows it on this Mac.
 for(const p of order)await c.type({y,m,d}[p]);await b.sleep(200);return b.run("document.getElementById('date').value")};
c.rings=()=>b.run("[...document.querySelectorAll('#paths circle')].filter(c=>c.style.display!=='none').length");c.labels=()=>b.run("[...document.querySelectorAll('#labels button')].filter(c=>!c.hidden).length");c.trail=()=>b.run("document.querySelector('#paths path').getAttribute('d')?.length??0");
c.end=async name=>{const gl=await b.run('S.gl');const odd=b.requests.filter(r=>r[0]>=400||!/^(http:\/\/127\.0\.0\.1|data:|blob:http:\/\/127\.0\.0\.1)/.test(r[1]));c.say('GL errors',JSON.stringify(gl),'| console',JSON.stringify(b.log),'| requests',b.requests.length,'refused or remote',JSON.stringify(odd));
 need(!gl.length,'GL errors');need(b.log.every(l=>/favicon/.test(l)),'console');need(odd.every(r=>/favicon/.test(r[1])),'requests');
 c.say('checks',c.n,c.bad?'RESULT FAIL '+c.bad:'RESULT PASS');writeFileSync(V+'/own/'+name+'.txt',c.L.join('\n')+'\n');await b.close()};
return c}
