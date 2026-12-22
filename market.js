// The same item inspector, preview and purchase flow serve both surfaces.
window.Market=(()=>{
 const P=Plunder,d=P.d,root=Fleet.overlay,by=id=>document.getElementById(id);
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const price=v=>v.toLocaleString('ru-RU')+' мон.';
 const btn=(action,label,cl='',off=false)=>`<button type="button" data-do="${action}" class="${cl}" ${off?'disabled':''}>${label}</button>`;
 const heart=id=>d.fav.includes(id)?'♥':'♡';
 const ranks=['#53eaba','#53baff','#d19aff','#ffbb43'];
 let tab='shop',pick,query='',group='',filter='',rank='',page=0,previewAudio=null,modal=null,stamp='',notice=0,returnSeason=false;
 const dailyTaken=P.chestTaken;
 const crest='<img src="assets/crest.svg" alt="">';
 const goods={car:0,boat:4,bus:8,track:12,victory:3,wake:7,land:11,frame:15};
 function icon(o){
  if(o.kind==='fleet')return Fleet.icon(o);
  if(o.kind==='loading')return `<img src="${o.art}" alt="">`;
  if(o.kind==='style')return window.portArt([8,11,14,5][o.v]);
  const n=goods[o.kind]+(['boat','bus','track','car'].includes(o.kind)?o.v%3:0);
  return seal(n).replace('class="seal"', 'class="seal goods '+o.kind+' palette'+o.v+'"')
 }
 const seal=n=>`<i aria-hidden="true" class="seal" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*100/3}%"></i>`;
 const ui=n=>window.bayIcon(n);
 const navNames={locker:'Гардероб',shop:'Магазины',tokens:'Ограбление'};
 const navPic={locker:1,shop:0,tokens:5};
 const plural=['Капитаны','Рюкзаки','Питомцы','Дельтапланы','Обёртки','Следы','Стройка','Эмоции','Сундуки','Кирки'];
 const categories=[...Fleet.cats.map((_,i)=>[plural[i],o=>o.cat===i]),
 ['Транспорт',o=>['car','boat','bus','wake'].includes(o.kind)],['Эффекты',o=>['victory','land','style'].includes(o.kind)],
 ['Музыка',o=>o.kind==='track'],['Рамки',o=>o.kind==='frame'],['Загрузка',o=>o.kind==='loading'],['Все вещи',()=>true]];
 const groupFor=o=>categories.findIndex(([,test])=>test(o));
 const activeCat=()=>categories[+group||0];
 const label=(n,s)=>ui(n)+'<span>'+s+'</span>';
 let L,focusPhone=false,section=null,lastTab='locker';
 const wallet=()=>btn('tab:tokens',label(5,P.available()),'balance gold')+btn('tab:free',label(6,coins.toLocaleString('ru-RU')),'balance');
 function head(){
  const current=navNames[tab]?tab:lastTab;
  return `<div class="topdeck">${btn('close',section!=null?'‹ Назад':navNames[tab]||!lastTab?'‹ В порт':'‹ Назад','exit')}
   <div class="destinations">${Object.entries(navNames).map(([k,n])=>btn('tab:'+k,label(navPic[k],n),current===k?'on':'')).join('')}</div>
   <div class="balances">${wallet()}</div></div>`
 }
 function rows(){
  let a=tab==='shop'?P.shops[section].ids.map(P.item):P.catalog.filter(activeCat()[1]);
  if(tab==='shop')a=a.filter(o=>!P.owned(o.id)).concat(a.filter(o=>P.owned(o.id)));
  if(filter==='owned')a=a.filter(o=>P.owned(o.id));
  if(filter==='locked')a=a.filter(o=>!P.owned(o.id));
  if(filter==='fav')a=a.filter(o=>d.fav.includes(o.id));
  if(filter==='new')a=d.recent.map(id=>a.find(o=>o.id===id)).filter(Boolean);
  return a.filter(o=>(!query||o.name.toLowerCase().includes(query.toLowerCase()))&&(!rank||String(o.rank)===rank))
 }
 function stampKey(){return [P.ads,P.daily()].join(',')}
 function state(o){
  if(P.equipped(o.id))return '✓ Надето';
  if(P.owned(o.id))return 'Есть';
  const q=P.quote([o.id]);
  if(q)return (q.price<q.value?'★ ':'')+price(q.price);
  return o.w?o.w+' ◆':o.l?'Ур. '+o.l:o.kind==='style'?'За набор':'Пропуск'
 }
 function card(o){
  const id=o.id;
  return `<button type="button" class="itemcard ${id===pick?'chosenCard':''}" data-do="pick:${id}" aria-pressed="${id===pick}" style="--tone:${ranks[o.rank]};--shade:${o.palette?.[0]||ranks[o.rank]}">
   <span class="artbox">${icon(o)}</span><span class="itemName">${o.name}</span>
   <span class="thingStatus ${P.owned(id)?'have':''}">${state(o)}</span>${d.fav.includes(id)?'<i class="love">♥</i>':''}</button>`
 }
 function tools(){
  const search=btn('search',label(10,'Поиск'),'find'+(rank||filter||query?' active':''));
  if(tab==='shop')return `<div class="tools branchTools"><strong>${P.shops[section].name}</strong>${btn('raid:'+section,label(5,P.missingFor(section).length?'Ограбить':'Собрано'),'bright',!P.missingFor(section).length)}${search}</div>`;
  return `<div class="tools">${btn('cats',icon(P.catalog.find(activeCat()[1]))+'<span>'+activeCat()[0]+' ▾</span>','bright')}${btn('tab:kits',label(12,'Комплекты'))}${search}</div>`
 }
 function artDetail(o){
  if(o.kind==='fleet'||['boat','car','bus','style'].includes(o.kind))return `<div id="tryOn" data-id="${o.id}" data-started="${performance.now()}"></div>`;
  if(o.kind==='frame')return '<div class="micon"><span class="mportframe" style="--trim:'+o.palette[2]+'">'+Fleet.icon(Fleet.current(0))+'</span></div>';
  return `<div class="micon ${o.kind}">${icon(o)}</div>`
 }
 function detail(o){
  if(!o)return '';
  const id=o.id,q=P.quote([id]),owned=P.owned(id);
  let action='';
  if(owned)action=btn('equip:'+id,P.equipped(id)?'Снять':'Надеть','main');
  else if(q)action=btn('purchase:'+id,q.price<=coins?'Купить за '+price(q.price):'Нужно ещё '+price(q.price-coins),'main',q.price>coins);
  else if(o.w)action=btn('journal','Найдено '+islandStats.wins+' из '+o.w+' жетонов','main');
  else if(o.l)action=btn('pass:'+o.l,'Пропуск · ур. '+o.l,'main');
  else if(o.kind==='style')action=btn('tab:sets','К наборам','main');
  else action=btn('tab:shop','В магазины','main');
  const alt=!owned&&P.eligible(id)?btn('raid:'+P.section(id),label(5,'1 · Весь раздел'),'secondary'):'';
  const small=o.cat===3?btn('deploy','↻ Раскрыть'):o.cat===9?btn('tools','Мастерская'):o.kind==='track'?btn('listen:'+id,'▶ Слушать'):o.cat===0&&!owned&&P.ads&&d.next==null&&d.ad.trial!==P.daily()?btn('trial:'+id,'▶ Видео · на матч'):'';
  return `<div class="inspector" style="--tone:${o.palette?.[0]||ranks[o.rank]}">
  <div class="meta">${L.phone?btn('unfocus','‹ Назад'):'<span>'+o.group+'</span>'}${small}${btn('fav:'+id,heart(id),'heart')}</div>
  ${artDetail(o)}
  <div class="caption"><h2>${o.name}</h2><p>${q&&q.price<q.value?'<s>'+price(q.value)+'</s>　★ '+price(q.price)+'<br>':''}${o.desc}</p>
  <div class="choose">${action}${alt}</div></div></div>`
 }
 function grid(){
  const list=rows(),pages=Math.max(1,Math.ceil(list.length/L.count));
  const idx=list.findIndex(o=>o.id===pick);
  if(idx>=0)page=Math.floor(idx/L.count);
  else{page=Math.max(0,Math.min(pages-1,page));pick=list[page*L.count]?.id}
  const slice=list.slice(page*L.count,(page+1)*L.count);
  const empty='Ничего не найдено';
  const step=pages>1?btn('prev','‹','round',!page)+'<span>'+(page+1)+' / '+pages+'</span>'+btn('next','›','round',page>=pages-1):'';
  const extra=tab==='locker'?btn('cats',label(2,'Все разделы')):btn('tab:free',label(6,'Монеты'));
  const sub='<span class="counter">Мои вещи · '+list.filter(o=>P.owned(o.id)).length+' / '+list.length+'</span>';
  if(!slice.length)focusPhone=false;
  return `<div class="shelf ${focusPhone?'focusPhone':''}">
    <div class="library">${tools()}<div id="mGrid">${slice.length?slice.map(card).join(''):'<div class="blank">'+ui(10)+'<h2>'+empty+'</h2>'+btn('reset','Сбросить фильтры','main')+'</div>'}</div>
    <div class="deckPages">${extra}${sub}<div>${step}</div></div></div>
    <div id="mDetail">${detail(P.item(pick))||'<div class="emptyPoster">'+seal(6)+'</div>'}</div></div>`
 }
 function size(){
  L=deckLayout(innerWidth,innerHeight);
  for(const k of ['header','gap','pad','tools','foot','main','body','cardWidth','cardHeight','font'])root.style.setProperty('--'+k,L[k]+'px');
  root.style.setProperty('--columns',L.columns);root.style.setProperty('--rows',L.rows);
  root.classList.toggle('narrow',L.phone);root.classList.toggle('short',L.low)
 }
 function draw(){
  Showcase.reset();stop();dismiss();size();root.hidden=false;root.classList.add('haven');stamp=stampKey();
  const hub=tab==='tokens'||(tab==='shop'&&section==null);
  root.classList.toggle('charted',hub);
  const content=hub?Raid.hub(tab==='tokens',L):navNames[tab]?grid():`<div class="mscroll"><div class="sectionTitle"><h2>${({sets:'Наборы',free:'Подарки',journal:'Мои жетоны',kits:'Комплекты'})[tab]}</h2>${tab==='kits'?btn('random','Перемешать'):''}</div>${({sets:collection,free:freebies,journal,kits})[tab]()}</div>`;
  root.innerHTML=head()+content+'<div id="mNotice" role="status"></div>';
  if(hub)Raid.bind();if(P.failed)message('Не удалось сохранить. Проверь доступ к хранилищу.')
 }
 function categoryDialog(){
  dialog('Что примерим?',`<div class="catgrid">${categories.map(([name,test],i)=>btn('category:'+i,icon(P.catalog.find(test))+'<span>'+name+'</span>')).join('')}</div>`,'Готово',()=>{},null,'')
 }
 function opts(a,val){return a.map(([v,n])=>`<option value="${v}" ${v===val?'selected':''}>${n}</option>`).join('')}
 function searchDialog(){
  dialog('Найти вещь',`<div class="fields"><input type="search" maxlength="48" value="${esc(query)}" id="mSearch" aria-label="Название" placeholder="Название">
   <select id="mFilter" aria-label="Вещи">${opts([['','Все вещи'],['fav','♥ Избранное'],['owned','Полученные'],['locked','Ещё нет'],['new','Недавние']],filter)}</select>
   <select id="mRank" aria-label="Редкость">${opts([['','Любая редкость'],...P.rarity.map((r,i)=>[String(i),r])],rank)}</select></div>`,'Показать',()=>{
   query=by('mSearch').value.trim();filter=by('mFilter').value;rank=by('mRank').value;
   if(tab==='locker')group=categories.length-1;
   pick=null;page=0;draw()
  },'Отмена','');
  by('mSearch').onkeydown=e=>{if(e.key==='Enter')modal.querySelector('[data-do=yes]').click()}
 }

 function collection(){
  const order=P.bundles.map((_,i)=>i);
  if(Number.isInteger(pick)&&order.includes(pick))order.unshift(...order.splice(pick,1));
  return '<div class="msets">'+order.map(i=>{
   const b=P.bundles[i];
   const q=P.quote(b.ids),count=b.ids.filter(P.owned).length;
   return `<div class="mset ${pick===i?'focusSet':''}" style="--art:url(${b.art});--tone:${b.palette[0]}"><small>НАБОР　${count} / 9</small><h2>${b.name}</h2>
   <div class="micons">${b.ids.map(id=>btn('locker:'+id,icon(P.item(id))+'<span>'+P.item(id).group+(P.owned(id)?' ✓':'')+'</span>')).join('')}</div>
   <p>За все 9 вещей — стиль «${P.item(b.reward).name}»</p>
   ${q?btn('bundle:'+i,q.price?(count?'Остальное −20% · ':'Весь набор −20% · ')+price(q.price):'Забрать коллекцию','main',q.price>coins):count===9?btn('locker:'+b.reward,'Стиль получен','main'):btn('tab:shop','Получено','',true)}</div>`
  }).join('')+'</div>'
 }
 function kits(){
  return `<div class="mkits">${Array.from({length:10},(_,i)=>{
   const p=d.presets[i],parts=p?[...p.slots,...Object.values(p.looks)].map(P.item).filter(Boolean):[];
   return `<div class="mkit"><strong>Комплект ${i+1}</strong><div class="mfaces">${parts.slice(0,6).map(o=>'<span>'+icon(o)+'</span>').join('')||'Без предметов'}</div>
    ${p?btn('load:'+i,'Надеть','main'):''}${btn('save:'+i,p?'Заменить':'Сохранить текущий')}</div>`
  }).join('')}</div>`
 }
 function journal(){
  const start=page*8;
  return `<div class="mjournal"><div class="mcoin">${crest}<h2>Жетоны · ${P.available()}</h2><p>На острове · ${islandStats.wins}　·　В подарок · ${d.giftTokens||0}　·　Вещей за жетоны · ${d.claimed}</p>
   <p>Обыскивай сундуки на острове. Жетон сохранится даже после выбывания. Один жетон открывает все недостающие вещи одного магазина навсегда.</p>
   ${btn('tab:tokens','Выбрать магазин','main')}
   ${btn('replay','↻ Повторить анимацию')}
   <p>Трофеи за все находки</p><div class="mtrophies">${P.catalog.filter(o=>o.w).map(o=>btn('locker:'+o.id,icon(o)+'<span>'+o.w+' ◆</span>')).join('')}</div></div>
   <div><h2>Журнал находок</h2>
   ${d.legacy?'<p>До обновления найдено '+d.legacy+'. Даты и места этих находок не записывались.</p>':''}
   ${d.history.slice(start,start+8).map(h=>`<div class="mrecord"><b>№ ${h.number}</b><div>${esc(h.place)}<small>${new Date(h.at).toLocaleString('ru-RU')}　·　${h.x}, ${h.z}</small></div>Сундук № ${h.chests}</div>`).join('')||'<p>Здесь появятся твои находки.</p>'}
   ${page?btn('page:'+(page-1),'Назад'):''} ${d.history.length>start+8?btn('page:'+(page+1),'Дальше'):''}</div></div>`
 }
 function freebies(){
  const next=P.item(d.next),captain=P.catalog.find(o=>o.cat===0&&!P.owned(o.id));
  const spare=P.stock().some(id=>!P.owned(id)),maxed=seasonLevel()>=40;
  const bonus=['150 монет · 30%',...(!maxed?['250 опыта · 30%']:[]),...(spare?['Новая вещь · '+(maxed?65:35)+'%']:[]),'Жетон · '+(spare?5:maxed?70:40)+'%'];
  const a=(k,label)=>btn('ad:'+k,d.ad[k]===P.daily()?'Сегодня получено':'▶ Видео · '+label,'main',P.busy||d.ad[k]===P.daily());
  return `<div class="mfree"><div class="giftTeaser">${ui(8)}<h2>Сундук дня</h2><p>100 монет и сюрприз</p><div class="giftOdds">${bonus.map(line=>'<span>'+line+'</span>').join('')}</div>${btn('daily',dailyTaken()?'Сегодня получено':'Открыть сундук','main',dailyTaken())}</div>
   <div>${ui(2)}<h2>Награды за задания</h2><p>Выполняй задания и получай опыт пропуска.</p>${btn('tasks','К заданиям','main')}</div>
   ${P.ads?`<div>${ui(7)}<h2>За просмотр</h2><p>Каждая награда доступна один раз в день.</p>${a('coins','300 монет')}${a('xp','500 XP')}
    ${next?'Следующий матч · '+next.name:captain?btn('locker:'+captain.id,'Примерить капитана на матч'):''}</div>`:''}</div>`
 }
 function message(s){const el=by('mNotice');if(!el)return;el.textContent=s;clearTimeout(notice);notice=setTimeout(()=>el.textContent='',3100)}
 function stop(){if(previewAudio){previewAudio.pause();previewAudio=null;window.rewardDucking=1}}
 function open(k='shop',id,branch=null){
  if(P.busy||PrizeShow.active||Raid.busy||Showcase.busy)return;
  section=k==='shop'?branch:null;
  if(root.hidden)returnSeason=!!by('seasonPanel')&&!by('seasonPanel').classList.contains('hide');
  if(navNames[k])lastTab=k;else if(root.hidden)lastTab=null;
  tab=k;pick=id;page=0;focusPhone=id!=null&&!!navNames[k];query=filter=rank='';group=id==null||k==='sets'?0:groupFor(P.item(id));
  if(tab==='locker'&&id==null)pick=Fleet.current(0)?.id;
  draw()
 }
 function dismiss(){if(!modal)return;modal.remove();modal=null;for(const node of root.children)node.inert=false}
 function close(force=false){
  if(P.busy)return;
  if(Showcase.busy){Showcase.back();return}
  if(Raid.busy){Raid.back();return}
  if(PrizeShow.active){PrizeShow.cancel();return}
  if(modal){dismiss();return}
  if(!force&&L?.phone&&focusPhone){focusPhone=false;draw();return}
  if(!force&&section!=null){open('shop');return}
  if(!force&&!navNames[tab]&&lastTab){open(lastTab);return}
  Showcase.reset();stop();root.hidden=true;root.innerHTML='';Fleet.invalidate();window.refreshPirateLobby();if(returnSeason)window.seasonRefresh?.()
 }
 function dialog(title,text,submit,yes,second='Отмена',art=crest){
  dismiss();modal=document.createElement('div');modal.className='mdialog';modal.setAttribute('role','dialog');
  modal.innerHTML=`<div class="sheet ${!second?'largeSheet':''}">${art?'<div class="mmedal">'+art+'</div>':''}<h2>${title}</h2><div class="explain">${text}</div>
   <div class="responses">${second?btn('later',second):''}${btn('yes',submit,'main')}</div></div>`;
  root.appendChild(modal);
  for(const node of root.children)if(node!==modal)node.inert=true;
  modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',title);
  modal.onclick=e=>{
   e.stopPropagation();const action=e.target.closest('button')?.dataset.do;if(!action)return;
   if(action.startsWith('category:')){group=+action.split(':')[1];page=0;query=filter=rank='';pick=null;draw();return}
   const old=modal;
   if(action==='yes')yes();
   if(old===modal)dismiss()
  };
  modal.querySelector('button')?.focus()
 }
 function confirmBuy(ids){
  const q=P.quote(ids),first=P.item(q?.missing[0]);if(!first)return;
  dialog('Купить '+(q.missing.length===1?'вещь?':'набор?'),q.missing.map(i=>P.item(i).name).join(' · '),
   'Купить за '+price(q.price),()=>{
    const gained=P.buy(ids,q.price);
    if(!gained){draw();message('Проверь баланс и цену');return}
    snd('pickup');refresh();draw();
    dialog(gained.length===1?first.name:'Пополнение · '+gained.length,gained.length===1?'Теперь в твоём гардеробе':gained.map(i=>P.item(i).name).join(' · '),gained.length===1?'Надеть':'В гардероб',()=>{
     if(gained.length===1&&!P.equipped(first.id))P.equip(first.id);
     open('locker',first.id)
    },'Готово',icon(first))
   },'Отмена',icon(first))
 }
 function arrive(){
  if(!d.unseen&&!d.refund&&!d.returned&&!d.receipt)return;
  if(PrizeShow.active)PrizeShow.cancel();
  open('tokens');Raid.arrive()
 }
 function refresh(){
  const el=by('legend');if(!el)return;
  el.innerHTML=ui(5)+'<span>Ограбление<small>Жетоны · '+P.available()+'</small></span>';
  by('path').lastChild.textContent=P.available();by('path').title='Пиратские жетоны';
  by('lobbyCoins').textContent=coins;el.title='Один жетон открывает целый магазин';
  const hint=by('lobbyShop').querySelector('small');if(hint)hint.textContent=P.stock().some(id=>!P.owned(id))?'Хит дня · −50%':'Всё собрано'
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');if(!b||modal||P.busy||Showcase.busy||b.disabled)return;
  const [cmd,val]=b.dataset.do.split(':'),i=+val;
  if(PrizeShow.active&&cmd!=='close')return;
  if(cmd!=='listen')stop();
  switch(cmd){
   case 'close':close(section==null&&!!navNames[tab]);break;
   case 'raid':Raid.review(i);break;
   case 'sail':Raid.page(i);draw();break;
   case 'branch':open('shop',undefined,i);break;
   case 'flip':Showcase.flip(i);draw();break;
   case 'setview':open('sets',i);break;
   case 'deal':open('shop',i,P.section(i));break;
   case 'tab':open(val);break;
   case 'locker':open('locker',i);break;
   case 'pick':{
    pick=i;focusPhone=true;
    if(L.phone){draw();break}
    root.querySelectorAll('.itemcard').forEach(el=>{const hit=el===b;el.classList.toggle('chosenCard',hit);el.setAttribute('aria-pressed',String(hit))});
    by('mDetail').innerHTML=detail(P.item(i));break
   }
   case 'unfocus':focusPhone=false;draw();break;
   case 'equip':P.equip(i);draw();message(P.equipped(i)?'Готово!':'Снято');break;
   case 'purchase':confirmBuy([i]);break;
   case 'bundle':confirmBuy(P.bundles[i].ids);break;
   case 'reset':open(tab,undefined,section);break;
   case 'prev':case 'next':page+=cmd==='next'?1:-1;pick=null;draw();break;
   case 'cats':categoryDialog();break;
   case 'search':searchDialog();break;
   case 'journal':open('journal');break;
   case 'fav':d.fav=d.fav.includes(i)?d.fav.filter(id=>id!==i):[...d.fav,i];P.save();draw();break;

   case 'pass':close(true);window.openTreasureSeason('pass',i);break;
   case 'tasks':close(true);window.openTreasureSeason('daily');break;
   case 'daily':Showcase.openGift();break;
   case 'tools':close(true);if(returnSeason)by('seasonClose')?.click();renderShop();by('shop').classList.remove('hide');break;
   case 'deploy':by('tryOn').dataset.started=performance.now();Fleet.invalidate();break;
   case 'listen':if(previewAudio){stop();b.textContent='▶ Слушать';break}
    previewAudio=new Audio('sfx/harbor-'+P.item(i).v+'.mp3');previewAudio.volume=.35;window.rewardDucking=.1;
    b.textContent='Остановить';previewAudio.onended=()=>{stop();b.textContent='▶ Слушать'};previewAudio.play().catch(stop);break;
   case 'random':P.preset(0,'random');draw();message('Случайный комплект надет');break;
   case 'save':{const save=()=>{P.preset(i,'save');draw();message('Комплект сохранён')};
    if(d.presets[i])dialog('Заменить комплект '+(i+1)+'?','Сохраним текущие вещи в этом слоте.','Заменить',save);else save();break}
   case 'load':P.preset(i,'load');message('Комплект надет');break;
   case 'page':page=i;draw();break;
   case 'replay':if(PrizeShow.play()){const crest=root.querySelector('.mcoin>img');crest?.animate?.([{transform:'translateY(0)'},{transform:'translateY(-18px) rotate(14deg) scale(1.15)',filter:'drop-shadow(0 0 23px gold) brightness(2)',offset:.4},{transform:'translateY(0)'}],{duration:4650})}break;
   case 'trial':case 'ad':
    if(!P.rewarded(cmd==='trial'?'trial':val,i,ok=>{draw();message(ok?(cmd==='trial'?'Капитан готов к следующему матчу':'Награда получена'):'Просмотр не завершён')}))message('Награда недоступна');break
  }
 });

 function install(){
  const menu=by('rail');
  menu.insertBefore(by('locker'),by('lobbyShop'));
  menu.appendChild(by('legend'));
  by('locker').innerHTML=ui(1)+'<span>Гардероб</span>';
  by('lobbyShop').innerHTML=ui(0)+'<span>Магазины<small>Хит дня · −50%</small></span>';
  const other=by('lobbyQuests');
  by('port').appendChild(other);
  other.innerHTML=ui(2)+'<span>Задания</span>';
  by('lobbyDaily').innerHTML=ui(8)+'<span>Подарки</span>';
  by('lobbyDaily').title='Подарки';by('lobbyDaily').setAttribute('aria-label','Подарки');
  by('path').setAttribute('aria-label','Награды за жетоны');
  by('lobbyCoinShop').setAttribute('aria-label','Бесплатные монеты и подарки');
  by('lobbyDaily').onclick=()=>open('free');
  by('locker').onclick=()=>open('locker');by('lobbyShop').onclick=()=>open();
  by('lobbyCoinShop').onclick=()=>open('free');by('legend').onclick=()=>open('tokens');
  by('path').onclick=()=>open('tokens');by('profile').onclick=()=>Logbook.open();
  by('rail').addEventListener('pointerover',hover);root.addEventListener('pointerover',hover);
  Regalia.apply();refresh();arrive()
 }
 let prevTone=0;
 function hover(e){if(window.mutedFX||!e.target.closest('button')||performance.now()-prevTone<110||typeof AC==='undefined'||AC?.state!=='running')return;
  prevTone=performance.now();tone(AC,'sine',670,880,.065,.025,AC.currentTime)}

 addEventListener('resize',()=>{if(!root.hidden){if(modal||Raid.busy||Showcase.busy)size();else draw()}});
 setInterval(()=>{if(document.hidden||root.hidden||Raid.busy||Showcase.busy)return;if(!modal&&!P.busy&&stamp!==stampKey())draw()},1000);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install);else queueMicrotask(install);
 return {open,close,arrive,refresh,icon,draw}
})();