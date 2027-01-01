// Use the real animation loop, skipping the idle wait during flights and
// increasing time to its 100 ms cap during zoom settling. The clock uses
// real time in other runners. Always await fresh frames before measuring.
export async function fast(b){
 await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`
 {const frame=window.requestAnimationFrame.bind(window);let prev=0;
  window.requestAnimationFrame=fn=>frame(t=>fn(prev=Math.max(t+5000,prev+100)))}
 `});
 b.frames=n=>b.run('new Promise(done=>{let n='+n+';function f(){if(--n>0)requestAnimationFrame(f);else done(1)}requestAnimationFrame(f)})')
}
