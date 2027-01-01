// Contact sheets of the screenshots, to look at. node sheet.mjs FOLDER WIDTH OUTDIR TMP
import {open} from '../../../SS-08/v1/test/cdp.mjs';import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
const [,,dir,w,out,tmp]=process.argv,files=readdirSync(dir).filter(f=>/\.jpg$/.test(f)),b=await open({scale:1,width:1600,height:1000,dir:tmp});const per=+process.argv[6]||9;
for(let i=0;i<files.length;i+=per){const html='<body style="margin:0;background:#333;color:#fff;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:4px">'+files.slice(i,i+per).map(f=>`<div>${f}<br><img width=${w} src="data:image/jpeg;base64,${readFileSync(dir+'/'+f).toString('base64')}"></div>`).join('');
 const {frameTree}=await b.send('Page.getFrameTree');await b.send('Page.setDocumentContent',{frameId:frameTree.frame.id,html});await b.sleep(500);writeFileSync(`${out}/sheet-${dir.split('/').pop()}-${i/per}.jpg`,await b.shot(true))}
await b.close();
