# Run once before the candidate freeze. The legacy suite needs the controls visible.
from pathlib import Path
import sys
root=Path('tasks/UI-01')
src=Path('tasks/FIX-01/v3/test')
out=root/sys.argv[1]/'test'
for d in ('logs','faults','browser','dock','route','shots','visual'):
    (out/d).mkdir(exist_ok=True,parents=True)
for f in src.iterdir():
    if f.suffix not in ('.py','.mjs','.sh') and f.name!='jobs.txt': continue
    if f.name.startswith('own-') or f.stem in ('typed','supplement','short','compare'): continue
    code=f.read_text()
    if f.name=='baseline.py':
        code=code.replace('    assert hashlib','    if f in ("explorer.css","verify-earth-playback.js","verify-tools.js"): source=Path("tasks/UI-01/baseline").resolve()/f\n    assert hashlib')
    if f.name=='parallel.sh':
        code=code.replace('tasks/FIX-01/v3','tasks/UI-01/'+sys.argv[1]).replace('/private/tmp/fix01-test.', '/private/tmp/ui01-test.')
        code=code.replace(' export TEST_PORT=$port',''' export TEST_PORT=$port
 # Preserve untouched starts, timing gates and faults. Reveal controls for UI regressions.
 case $cmd[1] in
  dock|route|shots|stress|interaction|keyboard|edges|note|controls|viewer|messages|late-mobile|perf) export UI01_REVEAL=1 ;;
 esac''')
    if f.name=='cdp.mjs':
        code=code.replace(" const run=async expression",''' if(process.env.UI01_REVEAL)await send('Page.addScriptToEvaluateOnNewDocument',{source:\x60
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
 },{once:true});\x60});
 const run=async expression''')
    (out/f.name).write_text(code)
