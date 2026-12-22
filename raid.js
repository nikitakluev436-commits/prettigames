// Permanent shops and one shared, resumable, post-match ceremony.
window.Raid=(()=>{
 const P=Plunder,d=P.d,$=id=>document.getElementById(id);
 const themes=['#ff864e','#3fc3ff','#29ebba','#ffac40','#ff6752','#cc66ff','#24c9ff','#ffc640','#62d8ad','#8d9bff','#ff68bc','#ffd863'];
 const motifs=['✦','✧','♥','◆','✷','♫','❯','★','◆','✧','✿','✦'];
 const names=['Команда в сборе!','Крылья на волю!','У тебя новые друзья!','Всё с собой!','Кузница открыта!','Музыку на палубу!','Полный вперёд!','Твой звёздный час!','Пора строить!','Курс на звёзды!','Свежие краски!','Сокровища твои!'];
 const token='<img class="rToken" src="assets/crest.svg" alt="Жетон">';
 const drawArt=i=>'<div class="rWindow"><i class="rArt" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100/3+'%"></i></div>';
 const fill=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const button=(doIt,name,cl='',disabled=false)=>'<button type="button" data-do="'+doIt+'" class="'+cl+'" '+(disabled?'disabled':'')+'>'+name+'</button>';
 const tag=(doIt,name,cl='')=>'<button type="button" data-raid="'+doIt+'" class="'+cl+'">'+name+'</button>';
 const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const pieces=n=>n+' '+(n%10===1&&n%100!==11?'вещь':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'вещи':'вещей');
 const emblem=id=>Market.icon(P.item(id));
 let side=0,pages=[0,0],count=3,max=4,phase='',preview=[],selection=0,start=0,handle=0,lastShot=-1,frame=null,prize=[],done=false,hadFocus;
 const veil=document.createElement('div');veil.id='raidStage';veil.hidden=true;veil.setAttribute('role','dialog');veil.setAttribute('aria-modal','true');document.body.appendChild(veil);
 function page(n){pages[side]=(max+n)%max}
 function hub(raid,L){
  side=+raid;
  count=(L.phone?2:3)*(raid&&!L.low?2:1);max=Math.ceil(P.shops.length/count);
  const num=pages[side]=Math.min(pages[side],max-1);
  const full=P.stock().every(P.owned);
  const offers=raid?null:Showcase.list();
  const tiles=P.shops.slice(num*count,(num+1)*count).map(({id,name,ids},i)=>{
   const n=P.missingFor(id).length;
   return button((raid?'raid:':'branch:')+id,`${drawArt(id)}<span class="rCount">${n?raid?'+'+pieces(n):(ids.length-n)+' / '+ids.length:'✓ Собрано'}</span>
   <span class="rShopName">${name}<b>›</b></span>`,'rStore'+(!n?' rComplete':''),raid&&!n)
  }).join('');
  const nav=`<div class="rPaging">${button('sail:'+(num-1),'‹','rTurn')}<span>${num+1} / ${max}</span>${button('sail:'+(num+1),'›','rTurn')}</div>`;
  return `<section class="rHub ${raid?'rMap':''} ${full&&raid?'rAll':''}">
   ${raid?`<div class="rHeadline"><div>${token}<div><h2>${full?'Коллекция собрана!':'Выбери магазин для ограбления'}</h2><p>${full?'Оставшиеся жетоны сохранятся.':'1 жетон открывает весь раздел навсегда'}</p></div></div>${button('journal','Мои жетоны')}</div>`:
   offers}
   <div class="rBrowse"><h2>${raid?'Карта сокровищ':'Все магазины'}</h2>${nav}</div>
   <div class="rTiles">${tiles}</div>
   ${raid?`<div class="rFoot">${P.available()?'Жетоны сохраняются':'Ищи жетоны в сундуках на острове'}${button('close','В порт','rLater')}</div>`:''}
   </section>`
 }
 let lastScroll=-Infinity;
 function bind(){
  Showcase.bind();
  const el=Fleet.overlay.querySelector('.rTiles');if(!el)return;
  let point;
  el.onwheel=e=>{
   const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(Math.abs(dx)<12||e.ctrlKey||phase||performance.now()-lastScroll<420)return;
   if(el.parentNode.scrollHeight>el.parentNode.clientHeight+2&&Math.abs(e.deltaY)>Math.abs(e.deltaX))return;
   e.preventDefault();lastScroll=performance.now();page(pages[side]+Math.sign(dx));Market.draw()
  };
  el.ontouchstart=e=>{point=e.touches[0]};
  el.ontouchend=e=>{
   if(!point)return;
   const t=e.changedTouches[0],x=t.clientX-point.clientX,y=t.clientY-point.clientY;point=null;
   if(Math.abs(x)>50&&Math.abs(x)>1.6*Math.abs(y)){page(pages[side]-Math.sign(x));Market.draw()}
  }
 }
 function sound(type,n=0){
  if(window.mutedFX)return;
  const c=ac();if(!c)return;const now=c.currentTime;
  if(type==='wind'){tone(c,'noise',120,200,.62,.04,now);tone(c,'sine',130,540,.5,.064,now);return}
  if(type==='lock'){tone(c,'triangle',340,58,.48,.2,now);tone(c,'noise',300,500,.16,.075,now);tone(c,'sine',1661,1318,.5,.043,now+.08);return}
  const tune=type==='gold'?[0,7,12,16,19,24]:type==='map'?[0,4,7,12]:[0,7,12];
  tune.forEach((i,j)=>{
   const f=261.63*2**((i+[0,2,5,7][n%4])/12),at=now+j*.08;
   tone(c,'triangle',f*.99,f,.53,.08,at);tone(c,'sine',2*f,2*f,.63,.026,at)
  })
 }
 function show(k,html,i=0){
  if(!phase)hadFocus=document.activeElement;
  phase=k;veil.className='rStage r'+k;veil.style.setProperty('--accent',themes[i]);
  Fleet.overlay.inert=true;$('start').inert=true;
  veil.innerHTML=html;veil.hidden=false;
  veil.querySelector('button')?.focus({preventScroll:true})
 }
 function clear(){
  cancelAnimationFrame(handle);handle=0;phase='';veil.hidden=true;veil.innerHTML='';
  frame=null;Fleet.invalidate();Fleet.overlay.inert=false;$('start').inert=false;
  window.rewardDucking=1;hadFocus?.focus?.({preventScroll:true});hadFocus=null
 }
 function sparks(n=32){
  return '<div class="rSparks" aria-hidden="true">'+fill(n,i=>'<i style="--x:'+((i*37+5)%100)+'%;--w:'+(4+i%7)+'px;--t:'+((i*13)%29*.08)+'s;--c:'+['#ffdc42','#ff7995','#ffffff','#52ffdc'][i%4]+'"></i>')+'</div>'
 }
 function arrive(){
  if(d.receipt){selection=d.receipt.shop;return result()}
  const n=d.unseen,refund=(d.returned||0)+Number(!!d.refund);
  if(!n&&!refund)return;
  d.unseen=0;d.returned=0;d.refund=false;P.save();
  const next=P.shops.find(s=>P.missingFor(s.id).length);
  pages[1]=Math.floor((next?.id??0)/count);Market.draw();
  const note=(n?'За матч найдено · '+n:'')+(refund?(n?'　·　':'')+'Возвращено · '+refund:'');
  show('Intro',`<div class="rSun"></div><div class="rParchment">
   <svg class="rRoute" viewBox="0 0 740 300" fill="none" aria-hidden="true">
   <path d="M2 239 Q99 85 181 162 T300 193 Q356 129 244 132 T188 214 Q276 301 392 177 T583 143 T691 78" stroke="#ae632c" stroke-dasharray="12 9" stroke-width="6"/><path d="M668 54l48 48m-3-51l-43 54" stroke="#de4626" stroke-width="14" stroke-linecap="round"/></svg>
   ${token}<h1>${n?(n===1?'Жетон найден!':'Жетоны найдены!'):'Жетоны вернулись!'}</h1><p>${note}</p></div>${sparks(22)}${tag('map','Выбрать магазин','rGold')}`);
  sound('map');start=performance.now();handle=requestAnimationFrame(animate)
 }
 function items(ids,buttons=false,base=ids.length){
  return ids.map((id,j)=>{
   const o=P.item(id);
   const html='<span class="rSquare">'+emblem(id)+'</span><b>'+o.name+'</b>'+(j>=base?'<em>Бонус</em>':'')+(buttons?'<small>'+(P.equipped(id)?'✓ Надето':'Надеть')+'</small>':'');
   return buttons?tag('wear:'+id,html,'rGood'):'<div class="rGood">'+html+'</div>'
  }).join('')
 }
 function review(i){
  const shop=P.shops[i];if(!shop||phase)return;
  selection=i;preview=P.missingFor(i);if(!preview.length)return;
  const bonus=P.bundles.filter(b=>!P.owned(b.reward)&&b.ids.every(id=>P.owned(id)||preview.includes(id))).map(b=>b.reward);
  const can=P.available()>0;
  show('Review',`<div class="rSheet">
   <header>${drawArt(i)}<div><small>${shop.title}</small><h1>${shop.name}</h1></div>${tag('back','‹ Назад')}</header>
   <div class="rSummary"><b>Навсегда · ${pieces(preview.length)}${bonus.length?' + бонус':''}</b><span>Уже есть · ${shop.ids.length-preview.length}</span></div>
   <div class="rShelf">${items(preview.concat(bonus),false,preview.length)}</div>
   <footer><div>${token}${can?'Останется · '+(P.available()-1):'Ищи жетон в сундуках'}</div>
    ${can?tag('take','Открыть всё за 1 жетон','rGold'):tag('store','За монеты','rGold')}</footer></div>`,i)
 }
 function flourish(i){
  const wind=i===1||i===9;
  const waves=wind?'<div class="rWind">'+fill(22,k=>'<b style="top:'+((k*37)%99)+'%;--lag:'+(k*.047)+'s"></b>')+'</div>':'';
  return waves+'<div class="rMotif">'+fill(14,k=>'<span style="--a:'+k*360/14+'deg;--delay:'+(1.09+(k%5)*.12)+'s">'+motifs[i]+'</span>')+'</div>'
 }
 function take(){
  if(phase!=='Review')return;
  const gained=P.rob(selection,preview);
  if(!gained){clear();Market.draw();return}
  Market.refresh();
  if(reduced())return result();
  window.rewardDucking=.37;
  const shop=P.shops[selection];
  // Show the three headline items on stage. The receipt below contains every item.
  prize=gained.slice(0,3);
  if(selection===6)prize=['car','boat','bus'].map(k=>gained.find(id=>P.item(id).kind===k)).filter(id=>id!=null);
  if(!prize.length)prize=gained.slice(0,3);
  show('Show',`${drawArt(selection)}<div class="rAura"></div><div class="rSun"></div>
   ${flourish(selection)}<div id="raidTheatre"></div><div class="rFlash"></div>
   <div class="rDoor rLeft"></div><div class="rDoor rRight"></div><div class="rKey">${token}</div>
   <div class="rShowTitle"><small>${shop.title}</small><h1>${names[selection]}</h1></div>
   <div id="rLabel"></div>${sparks(48)}${tag('skip','Пропустить ›','rSkip')}`,selection);
  start=performance.now();lastShot=-1;done=false;sound('wind');handle=requestAnimationFrame(animate)
 }
 function animate(now){
  const age=now-start;
  if(phase==='Intro'){
   if(age>=1850||reduced()){clear();return}
  }else if(phase==='Show'){
   if(age>=675&&!done){done=true;sound('lock')}
   const shot=Math.floor((age-1050)/1400);
   if(shot>=prize.length){result();return}
   if(shot>=0&&shot!==lastShot){
    lastShot=shot;
    const id=prize[shot],o=P.item(id),is3d=o.kind==='fleet'||['car','boat','bus'].includes(o.kind);
    $('raidTheatre').innerHTML='<div class="rTake take'+selection+'" '+(is3d?'id="rActor"':'')+'>'+(is3d?'':'<div class="rEmblem">'+emblem(id)+'</div>')+'</div>';
    frame=is3d?{id,box:$('rActor'),start:now,shop:selection}:null;
    if(frame){frame.box.dataset.id=id;frame.box.dataset.started=now}
    $('rLabel').textContent=o.name;sound('chime',selection+shot)
   }
  }else return;
  handle=requestAnimationFrame(animate)
 }
 function result(){
  const receipt=d.receipt;if(!receipt)return;
  cancelAnimationFrame(handle);frame=null;window.rewardDucking=1;
  selection=receipt.shop;const shop=P.shops[selection];
  show('Result',`<div class="rSun"></div>${sparks(38)}<div class="rSheet">
   <header>${drawArt(selection)}<div><small>${shop.name} · +${pieces(receipt.gained.length)}</small><h1>Всё твоё!</h1></div>${tag('port','В порт')}</header>
   <div class="rSummary"><b>Добавлено в гардероб</b><span>Жетоны · ${P.available()}</span></div>
   <div class="rShelf">${items(receipt.gained,true,receipt.base)}</div>
   <footer>${P.available()&&P.stock().some(id=>!P.owned(id))?tag('more','Ещё ограбление'):''}${tag('closet','В гардероб','rGold')}</footer></div>`,selection);
  sound('gold',selection)
 }
 function leave(action){
  const id=d.receipt?.gained[0];delete d.receipt;P.save();clear();
  if(action==='more'){
   const next=P.shops.find(s=>P.missingFor(s.id).length);
   if(next)pages[1]=Math.floor(next.id/(deckLayout(innerWidth,innerHeight).phone?4:innerHeight<510?3:6));
   Market.open('tokens')
  }
  else if(action==='closet')Market.open('locker',id);
  else Market.close(true)
 }
 function back(){
  if(phase==='Show')result();
  else if(phase==='Result')leave('port');
  else clear()
 }
 function act(cmd){
  const [key,arg]=cmd.split(':');
  if(key==='take')take();
  else if(key==='store'){clear();Market.open('shop',undefined,selection)}
  else if(key==='wear'&&d.receipt?.gained.includes(+arg)){
   if(!P.equipped(+arg))P.equip(+arg);
   veil.querySelectorAll('[data-raid^="wear:"]').forEach(b=>b.querySelector('small').textContent=P.equipped(+b.dataset.raid.split(':')[1])?'✓ Надето':'Надеть');
   sound('chime',selection)
  }else if(['more','closet','port'].includes(key))leave(key);
  else if(['skip','map','back'].includes(key))back()
 }
 veil.onclick=e=>{const cmd=e.target.closest('[data-raid]')?.dataset.raid;if(cmd)act(cmd)};
 addEventListener('keydown',e=>{
  if(!phase&&!Fleet.overlay.hidden&&Fleet.overlay.classList.contains('charted')&&!Fleet.overlay.querySelector('.mdialog')&&['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();page(pages[side]+(e.key==='ArrowRight'?1:-1));Market.draw();return
  }
  if(!phase||e.key!=='Tab')return;
  const keys=Array.from(veil.querySelectorAll('button')),first=keys[0],last=keys.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 });
 return {hub,page,bind,arrive,back,review,get busy(){return !!phase},get frame(){return frame}}
})();
