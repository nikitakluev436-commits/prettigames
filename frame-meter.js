// On-demand display of presentation intervals, measured at the match render.
const FrameMeter = (() => {
 let panel, active=false, previous=0, elapsed=0;
 const intervals=[];
 function reset(){
  intervals.length=0;
  previous=0;
  elapsed=0;
 }
 function sample(now){
  if(!active)return;
  if(previous){
   const delta=now-previous;
   intervals.push(delta);
   elapsed+=delta;
   if(elapsed>=2000){
    const fps=intervals.length*1000/elapsed;
    intervals.sort((a,b)=>a-b);
    const p95=intervals[Math.ceil(intervals.length*.95)-1];
    panel.textContent=Math.round(fps)+' FPS · '+(1000/fps).toFixed(1)+' мс · P95 '+p95.toFixed(1)+' мс';
    intervals.length=0;
    elapsed=0
   }
  }
  previous=now
 }
 addEventListener('keydown',event=>{
  if(event.code!=='F3'||event.altKey||event.ctrlKey||event.metaKey)return;
  event.preventDefault();
  if(event.repeat)return;
  active=!active;
  if(!panel){
   panel=document.createElement('output');
   panel.style.cssText='position:fixed;left:50%;bottom:4px;transform:translateX(-50%);z-index:1000;background:#13283de8;color:#fff;padding:3px 8px;border-radius:4px;font:12px system-ui;white-space:nowrap;pointer-events:none';
   document.body.append(panel);
  }
  panel.hidden=!active;
  panel.textContent='Замер FPS…';
  reset()
 });
 document.addEventListener('visibilitychange',reset);
 return {sample,reset};
})();
