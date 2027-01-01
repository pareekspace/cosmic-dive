import {open} from './cdp.mjs';
import {writeFileSync} from 'node:fs';
const [dir,out]=process.argv.slice(2),b=await open({dir,scale:2,width:1024,height:768});
const lines=[];let bad=0;
function note(...a){const text=a.join(' ');console.log(text);lines.push(text);writeFileSync(out+'/keyboard.txt',lines.join('\n')+'\n')}
const key=async(id,key,code,v)=>{
 await b.run("document.getElementById('"+id+"').focus()");
 for(const type of ['keyDown','keyUp'])await b.send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:v,...(key==='Enter'&&type==='keyDown'?{text:'\r'}:{})});
 await b.sleep(125);
 const a=await b.run("[document.activeElement.id,...['date','speed','scale'].map(id=>document.getElementById(id).value)]");
 note(id,key,a);return a;
};
try{
 await b.send('Page.navigate',{url:'http://127.0.0.1:8765/'});for(let i=0;i<300&&!await b.run("document.getElementById('status')?.hidden").catch(()=>false);i++)await b.sleep(50);
 if((await key('nextDay',' ','Space',32))[1]!=='2026-12-30')bad++;
 if((await key('previousDay','Enter','Enter',13))[1]!=='2026-12-29')bad++;
 if((await key('speed','End','End',35))[2]!=='86400')bad++;
 if((await key('speed','Home','Home',36))[2]!=='1')bad++;
 await key('layers',' ','Space',32);
 if((await key('scale','End','End',35))[3]!=='true')bad++;
 if((await key('scale','Home','Home',36))[3]!=='enhanced')bad++;
 note(bad?'FAIL '+bad:'PASS');
}finally{await b.close()}
process.exit(0)
