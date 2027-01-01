"""External Chrome measurement only. No rendering or application logic."""
import functools, http.server, json, math, os, select, subprocess, tempfile, threading, time
from pathlib import Path

chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
root = Path(__file__).resolve().parent
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root/'public'))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
profile = tempfile.TemporaryDirectory()
r, send = os.pipe()
recv, w = os.pipe()
args = [chrome, '--user-data-dir='+profile.name, '--no-first-run', '--no-default-browser-check',
        '--remote-debugging-pipe', '--disable-background-networking', 'about:blank']
pid = os.posix_spawn(chrome, args, os.environ, file_actions=[
    (os.POSIX_SPAWN_DUP2,r,3),(os.POSIX_SPAWN_DUP2,w,4)])
os.close(r)
os.close(w)
pending = b''
seq = 0
session = None

def call(method, params=None, tab=False):
    global pending, seq
    seq += 1
    msg = dict(id=seq,method=method,params=params or {})
    if tab:
        msg['sessionId'] = session
    data = json.dumps(msg).encode()+b'\0'
    while data:
        data = data[os.write(send,data):]
    while True:
        while b'\0' not in pending:
            if not select.select([recv],[],[],30)[0]:
                raise TimeoutError(method)
            chunk = os.read(recv,65536)
            if not chunk:
                raise EOFError(method)
            pending += chunk
        raw,pending = pending.split(b'\0',1)
        obj = json.loads(raw)
        if obj.get('method')=='Runtime.exceptionThrown':
            print(obj,flush=True)
        if obj.get('id')==seq:
            if 'error' in obj:
                raise RuntimeError(obj)
            return obj['result']

def evaluate(expr):
    result = call('Runtime.evaluate',dict(expression=expr,returnByValue=True,awaitPromise=True),True)
    if 'exceptionDetails' in result:
        raise RuntimeError(result)
    return result['result'].get('value')

def memory():
    processes = call('SystemInfo.getProcessInfo')['processInfo']
    rss = {}
    for p in processes:
        if p['type'].lower() in ('renderer','gpu','browser'):
            value = subprocess.check_output(['ps','-o','rss=','-p',str(p['id'])])
            rss[p['type']] = rss.get(p['type'],0)+int(value)*1024
    return dict(rssBytes=rss,heap=call('Runtime.getHeapUsage',{},True))

# Instrument actual API calls, not just the browser's refresh timer.
probe = """
document.addEventListener("click", e=>{if(e.isTrusted){e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener("DOMContentLoaded",()=>{document.querySelector("h1").textContent="Automated benchmark — controls locked for 40 seconds";});
window.stats={times:[],uploads:[],updates:0,hidden:0,angles:[],errors:[]};
const proto=WebGL2RenderingContext.prototype;
for(const name of ['bufferData','bufferSubData','uniform2f','drawArrays']){
 const real=proto[name];
 proto[name]=function(...a){
   const s=window.stats;
   if(name==='bufferData')s.uploads.push([a[1].byteLength,a[2]]);
   if(name==='bufferSubData')s.updates++;
   if(name==='uniform2f')s.angle=a[1];
   if(name==='drawArrays'){
     if(a[0]!==this.POINTS||a[1]!==0)s.errors.push('unexpected mode/offset');
     if(s.target&&s.target!==a[2])s.errors.push('tier changed');if(s.target===a[2]){
       s.times.push(performance.now());s.angles.push(s.angle);
       if(document.hidden)s.hidden++;
     }
     s.count=a[2];
   }
   return real.apply(this,a);
 };
}
"""
try:
    version=call('Browser.getVersion')['product']
    target=call('Target.createTarget',{'url':'about:blank'})['targetId']
    session=call('Target.attachToTarget',dict(targetId=target,flatten=True))['sessionId']
    call('Runtime.enable',{},True)
    call('Page.enable',{},True)
    call('Page.addScriptToEvaluateOnNewDocument',dict(source=probe),True)
    call('Page.navigate',dict(url='http://127.0.0.1:%d/benchmark.html'%server.server_port),True)
    call('Page.bringToFront',{},True)
    time.sleep(3)
    print(version,evaluate('[document.body.innerText,stats.count,stats.uploads,document.visibilityState]'),flush=True)
    report=dict(chrome=version,gpu=call('SystemInfo.getInfo')['gpu']['devices'],runs=[])
    for index,count in enumerate([100000,500000,1000000]):
        evaluate('document.querySelectorAll("button")[%d].click()'%index)
        time.sleep(2)
        assert evaluate('stats.count')==count, evaluate('[document.body.innerText,stats.count]')
        evaluate('Object.assign(stats,{times:[],angles:[],hidden:0,target:%d});true'%count)
        samples=[]
        for _ in range(5):
            time.sleep(2)
            samples.append(memory())
        data=evaluate('stats.target=0;stats')
        times=data.pop('times')
        angles=data.pop('angles')
        assert len(times)>2 and times[-1]-times[0]>9700 and not data['hidden'] and len(set(angles))>2, (len(times),data,len(set(angles)))
        assert data['uploads']==[[12000000,35044]] and not data['updates'] and not data['errors']
        ms=[b-a for a,b in zip(times,times[1:])]
        ordered=sorted(ms)
        pct={str(p):ordered[math.ceil(len(ms)*p/100)-1] for p in [50,95,99]}
        check=evaluate("""(()=>{const g=document.querySelector('canvas').getContext('webgl2');
          return [g.drawingBufferWidth,g.drawingBufferHeight,g.getBufferParameter(g.ARRAY_BUFFER,g.BUFFER_SIZE),g.getError(),g.isContextLost()]})()""")
        assert check==[1280,720,12000000,0,False],check
        summary=dict(points=count,frames=len(ms),fps=1000*len(ms)/sum(ms),percentileMs=pct,gl=check)
        print(summary,samples[-1],flush=True)
        report['runs'].append(dict(**summary,probe=data,intervalsMs=ms,memory=samples))
        (root/'chrome-results.json').write_text(json.dumps(report,indent=2))
finally:
    try:
        call('Browser.close')
    finally:
        os.close(send)
        os.waitpid(pid,0)
        server.shutdown()
        profile.cleanup()
