import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out=process.argv[2],{open}=await import('./'+out+'/test/cdp.mjs');
for(const [width,height,mobile] of [[1280,800,false],[375,812,true]]){
 const b=await open({dir:out,width,height,scale:1});
 try{
 const shot=async id=>writeFileSync(out+'/'+width+'-'+id+'.jpg',await b.shot());
 const key=async(key,code='KeyC',modifiers=0)=>{for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,key,code,modifiers,...(type==='keyDown'&&!modifiers?{text:key}:{})})};
 const until=async expr=>{for(let n=0;n<400;n++){if(await b.run(expr).catch(()=>false))return;await b.sleep(50)}throw Error('timeout '+expr)};
 const x=Math.round(width*(mobile?.49:.604)),y=Math.round(height*(mobile?.548:.457));
 const touch=(type,points)=>b.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const tap=async(px=x)=>{await touch('touchStart',[{x:px,y}]);await touch('touchEnd',[])};
 const toggle=async(px=x)=>{if(mobile){await tap(px);await b.sleep(80);await tap(px);await b.sleep(400)}else await key('c')};
 const visible="['header','#tools','#panel','#bottom'].map(s=>document.querySelector(s).checkVisibility({visibilityProperty:true}))";
 const state=async flag=>{assert.deepEqual(await b.run(visible),Array(4).fill(flag));assert.equal(await b.run("document.getElementById('modal').open"),false)};
 await b.send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
 if(mobile)await b.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`window.flashes=0;window.samples=0;function sample(){if(document.getElementById('bottom')){samples++;if((${visible}).some(Boolean))flashes++}window.nextSample=requestAnimationFrame(sample)}sample()`});
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});
 await until("document.querySelector('#status')?.hidden && !document.querySelector('#viewHint')?.hidden");
 await b.sleep(250);await state(false);await shot('hint');
 await until("document.getElementById('viewHint').hidden");
 console.log(width,height,mobile,await b.run("[navigator.userAgent,flashes,samples]"));
 assert.ok(await b.run('cancelAnimationFrame(nextSample); !flashes&&samples>0'));
 await state(false);await shot('clean');
 if(mobile){
  await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x+60,y}]);await touch('touchEnd',[]);await b.sleep(440);await state(false);
 }else{
  await key('c','KeyC',2);await state(false);
 }
 await toggle();await state(true);await shot('restored');
 await b.run("document.getElementById('layers').click()");const exposed=mobile?35:x;
 assert.equal(await b.run(`document.elementFromPoint(${exposed},${y}).id`),'space');
 await toggle(exposed);await state(false);
 assert.ok(await b.run("document.getElementById('options').hidden"));
 if(mobile)await tap();else{for(const t of ['mousePressed','mouseReleased'])await b.mouse(t,x,y,{button:'left',clickCount:1})}
 await until("document.querySelector('#modal').open");await b.run("document.querySelector('#modal').close()");await state(false);
 await key('/','Slash');await state(true);await key('c');
 assert.equal(await b.run('document.activeElement.value'),'c');await state(true);
 assert.deepEqual(b.log.filter(x=>x.startsWith('EXCEPTION')),[]);
 console.log('PASS',width);
 }finally{await b.close()}
}
