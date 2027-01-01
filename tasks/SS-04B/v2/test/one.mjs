// node one.mjs <temp> <url> <scale>: prints the page report when it is done.
import {open} from './cdp.mjs';const [T,url,scale]=process.argv.slice(2);const b=await open({scale:+scale,dir:T});await b.send('Page.navigate',{url});let t='',n=0;
while(n++<1100){await b.sleep(500);t=await b.run("document.querySelector('pre')?.innerText??''").catch(e=>{if(/exited/.test(e))throw e;return ''});if(t&&!/^\s*Running/.test(t)||/FAIL/.test(t))break}
console.log(t);if(b.log.length>1)console.log('LOG',b.log.join('\n'));await b.close();
process.exit(0); // an orphaned Chrome helper can hold the stderr pipe open
