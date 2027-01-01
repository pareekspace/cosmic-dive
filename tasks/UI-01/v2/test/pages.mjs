// node pages.mjs <temp dir> <out dir> <base url> <scale> page...   Runs check pages one after another.
import {writeFileSync} from 'node:fs';import {open} from './cdp.mjs';
const [dir,out,base,scale,...pages]=process.argv.slice(2);
for(const page of pages){
 const b=await open({scale:+scale,dir}),began=Date.now();let text='',stable=0,last='';
 await b.send('Page.navigate',{url:base+'verify-'+page+'.html'});
 while(Date.now()-began<900000){
  await b.sleep(500);
  text=await b.run("document.querySelector('pre')?.innerText??''").catch(e=>{if(/exited/.test(e))throw e;return ''});
  stable=text===last?stable+1:0;last=text;
  if(text&&!/^\s*(Running|Verifying)/.test(text)&&stable>=4||/FAIL/.test(text))break;
 }
 const info=await b.run('navigator.userAgent+" dpr "+devicePixelRatio');
 const bad=b.requests.filter(([s])=>s>=400);
 const verdict=/FAIL/.test(text)||!text||/^\s*(Running|Verifying)/.test(text)?'FAIL':'finished';
 writeFileSync(`${out}/${page}${scale==='1'?'-1x':''}${base.includes('8765')?'':'-baseline'}.txt`,`${base}verify-${page}.html · ${info} · ${((Date.now()-began)/1000).toFixed(1)} s\n${text}\n--- console ${JSON.stringify(b.log)} http>=400 ${JSON.stringify(bad)}\n`);
 if(page==='orientation-playback')writeFileSync(`${out}/${page}${base.includes('8765')?'':'-baseline'}.jpg`,await b.shot(true));
 console.log(page,scale+'x',verdict,((Date.now()-began)/1000).toFixed(1)+' s','console',b.log.length,'http errors',bad.length);
 await b.close();
}
process.exit(0); // an orphaned Chrome helper can hold the stderr pipe open
