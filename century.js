// Display scale used consistently in HUD, spectator view and results.
const MatchDisplay=(()=>{
 function place(raw){return Math.max(1,Math.min(151,Math.round(raw)))}
 function count(alive){return Math.max(0,Math.min(150,Math.round(alive)))}
 return {place,count}
})();
const Finale=(()=>{
 let timer,interval,returning=false;
 function clear(){
  clearTimeout(timer);clearInterval(interval);
  document.getElementById('laurels')?.remove();
  document.body.classList.remove('celebrating','elimination-active')
 }
 function fanfare(n){
  SoundSlots.once(['match_found','place_1','place_2','place_3'][n],.75,()=>originalFanfare(n))
 }
 function originalFanfare(n){
  if(window.mutedFX)return;
  const c=ac();if(!c)return;
  const notes=[[392,587,784],[392,494,587,784,988,1175,1568],[330,440,554,659,880],[294,370,440,587]][n];
  notes.forEach((f,i)=>tone(c,'triangle',f,f,.65,.105,c.currentTime+i*.105));
  tone(c,'sine',145,50,.45,.2,c.currentTime)
 }
 function port(){
  if(returning)return;returning=true;clearInterval(interval);
  const cover=document.createElement('div');cover.id='portWipe';document.body.append(cover);
  setTimeout(()=>{returnPort();cover.classList.add('sail');setTimeout(()=>{cover.remove();returning=false},520)},430)
 }
 function summary(panel){
  clear();panel.classList.remove('hide');
  const button=panel.querySelector('.result-port');const found=Plunder.d.unseen>0,label=found?'К ограблению · ':'В порт · ';let ticks=found?5:8;panel.querySelector('.result-replay').hidden=found;
  button.textContent=label+ticks;
  interval=setInterval(()=>{
   if(document.hidden||document.getElementById('matchQueue'))return;
   button.textContent=label+(--ticks);if(ticks<=0)port()
  },1000)
 }
 function rank(n,panel){
  clear();const el=document.createElement('div');el.id='laurels';el.dataset.rank=n;if(n===1)el.dataset.ceremony=Plunder.look('victory')?.v??'';
  const title=['','VICTORY ROYALE!','СЕРЕБРО','БРОНЗА'][n];
  el.innerHTML='<div class="flourish"><svg viewBox="0 0 300 80"><path fill="currentColor" d="M0 38L111 47 115 55 36 55ZM300 38L189 47 185 55 264 55ZM65 61H117L121 69ZM235 61H183L179 69ZM111 21L136 36 150 5 164 36 189 21 178 59H122ZM123 64H177L175 71H125Z"/><path fill="#134676" d="M150 29l7 13-7 10-7-10Z"/></svg><section><b>'+n+'#</b><strong>'+title+'</strong></section><small>'+['','КОРОЛЬ ОСТРОВА','ВТОРОЕ МЕСТО','ТРЕТЬЕ МЕСТО'][n]+'</small></div>';
  for(let i=0;i<94;i++){
   const f=document.createElement('i'),a=i*2.4,r=20+Math.random()*50;
   f.style.cssText='--x:'+Math.sin(a)*r+'vw;--y:'+(Math.cos(a)*r-23)+'vh;--d:'+Math.random()*.55+'s;--t:'+(2+Math.random()*1.75)+'s;background:'+(n===1&&Plunder.look('victory')?.palette||['var(--metal)','#fff','#56edff'])[i%3];el.append(f)
  }
  document.body.classList.add('elimination-active','celebrating');document.body.append(el);fanfare(n);
  timer=setTimeout(()=>summary(panel),3900)
 }
 return {rank,summary,port,clear,fanfare}
})();
