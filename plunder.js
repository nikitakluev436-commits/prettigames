// Stable IDs for the old pass and trophies. Shop ownership is independent of pass bonuses.
window.Plunder=(()=>{
 const key='harbor.plunder.v1',dayMs=86400000;
 const d={owned:[],fav:[],recent:[],looks:{},presets:[],history:[],spent:0,unseen:0,claimed:0,ad:{},legacy:islandStats.wins};
 try{Object.assign(d,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 let rentalId=null,adBusy=false,storageError=false;
 function save(){try{localStorage.setItem(key,JSON.stringify(d));storageError=false;return true}catch{storageError=true;return false}}
 // A still-running activation is refunded once. Trophy progress and owned items are untouched.
 if(d.voyage!==2){
  if(d.until>Date.now()&&d.spent>0){d.spent--;d.refund=true}
  delete d.until;delete d.stock;d.voyage=2;save()
 }
 // Old pennants cost one token each. Restore these once, even for full collections.
 if(d.raid!==1){
  const pennant=id=>id>=200&&id<=215;
  const count=Math.min(d.spent,new Set(d.owned.filter(pennant)).size);
  d.spent-=count;d.claimed=Math.max(0,d.claimed-count);d.returned=count;
  for(const k of ['owned','fav','recent'])d[k]=d[k].filter(id=>!pennant(id));
  delete d.looks.flag;for(const p of d.presets)if(p?.looks)delete p.looks.flag;
  d.raid=1;save()
 }
 const available=()=>Math.max(0,islandStats.wins+(d.giftTokens||0)-d.spent);
 function record(o){
  const p=o.g.position,site=DesertWorld.sites.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<19);
  const loc=site?.name||POI.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<a.r+7)?.n||Regions.areas.find(([,x,z,r])=>Math.hypot(x-p.x,z-p.z)<r)?.[0]||'Тропы острова';
  d.history.unshift({at:Date.now(),place:loc,x:Math.round(p.x),z:Math.round(p.z),chests:opened,number:islandStats.wins});
  d.unseen++;save()
 }
 const kinds={car:'Машина',boat:'Катер',wake:'След машины',track:'Музыка',victory:'Победа',land:'Приземление',loading:'Загрузка',frame:'Рамка',bus:'Автобус',style:'Стиль капитана'};
 const themes=[
  {name:'Коралловый риф',palette:['#ff5940','#ffb236','#ffedb6'],names:['Барракуда','Коралловый шторм','Искры заката','Полный парус','Салют корсара','Жар прибоя','Южная бухта','Рубиновый узел','Красный закат','Пламя рифа'],art:'assets/lobby-harbor-bg.webp'},
  {name:'Полярная ночь',palette:['#15dbed','#3880ff','#b2fcff'],names:['Айсберг','Северный ветер','Морозная пыль','Тихие воды','Звёздный дождь','Синий всплеск','Ночная вахта','Ледяной узел','Небесный лёд','Северное сияние'],art:'assets/pirate-season-bg.webp'},
  {name:'Тайна глубин',palette:['#b669ff','#ff66cb','#ffdcfe'],names:['Мираж','Тень глубин','Звёздный дым','Рифы во сне','Парад туманностей','Грань миров','Остров тайн','Глаз бездны','Фиолетовый туман','Звёздный корсар'],art:'assets/bay.webp'}
 ];
 themes.push({name:'Нефритовый шторм',palette:['#0bd599','#00a49e','#ffec9c'],names:['Малахит','Морской дракон','След кометы','Ветер с востока','Нефритовый салют','Лунная волна','Золотой рейд','Змеиное кольцо','Мятный бриз','Хранитель рифа'],art:'assets/season-pass-hero.webp'});
 const rarity=['Необычный','Редкий','Эпический','Легендарный'];
 const catalog=Fleet.list.map(o=>{
  const rank=o.rank??(o.w||o.id>=46?3:o.cat===0||o.cat===3?2:o.v%3);
  return {...o,kind:'fleet',group:Fleet.cats[o.cat],desc:Fleet.use[o.cat],rank,price:[220,460,840,1280][rank]}
 });
 const bundles=[];
 themes.forEach(({name,palette,names,art},v)=>{
  const ids=[];
  Object.keys(kinds).forEach((kind,i)=>{
   const id=100+v*10+i,rank=[2,2,1,1,2,1,0,0,2,3][i];
   const desc=['Окраска гоночных машин на острове','Окраска бортов скоростного катера','Световые полосы за машиной на скорости','Звучит в порту и в матче','Особый салют при первом месте','Волна света при приземлении','Фон поиска королевской битвы','Обрамление портрета в порту','Цвет купола воздушного корабля','Аура растёт после 1, 3 и 10 побед'][i];
   catalog.push({id,kind,group:kinds[kind],v,rank,price:[180,360,620,1000][rank],name:names[i],palette,art,color:parseInt(palette[0].slice(1),16),desc});
   if(kind!=='style')ids.push(id)
  });
  bundles.push({name,ids,reward:109+v*10,palette,art})
 });
 const byId=new Map(catalog.map(o=>[o.id,o])),item=id=>byId.get(id);
 const owns=id=>d.owned.includes(id);
 function owned(id){const o=item(id);return !!o&&(o.kind==='fleet'?Fleet.owned(Fleet.list[id]):owns(id))}
 function equipped(id){const o=item(id);return !!o&&(o.kind==='fleet'?Fleet.current(o.cat)?.id===id:d.looks[o.kind]===id)}
 const look=kind=>item(d.looks[kind]);
 const shops=[
  ['Капитаны','Таверна капитанов',0],['Дельтапланы','Небесная верфь',3],['Питомцы','Остров друзей',2],
  ['Рюкзаки','Лавка путешествий',1],['Кирки','Огненная кузница',9],['Эмоции и музыка','Танцевальный причал',7,'track'],
  ['Транспорт','Гараж контрабандиста',-1,'car','boat','bus'],['Эффекты и стиль','Зал славы',-1,'victory','land','frame','loading'],
  ['Стройка','Верфь строителя',6],['Следы','Кометная бухта',5,'wake'],['Обёртки','Мастерская красок',4],['Сундуки','Сокровищница',8]
 ].map(([name,title,cat,...kinds],id)=>{
  const ids=catalog.filter(o=>(o.cat===cat&&(o.id<40||o.id>=49))||kinds.includes(o.kind)).map(o=>o.id);
  return {id,name,title,ids:ids.sort((a,b)=>(b>=49)-(a>=49))}
 });
 const shopById=new Map(shops.flatMap(s=>s.ids.map(id=>[id,s.id])));
 const section=id=>shopById.get(id),eligible=id=>shopById.has(id),stock=()=>Array.from(shopById.keys());
 const missingFor=i=>shops[i]?.ids.filter(id=>!owned(id))||[];
 // These three offers are pinned until collected. They need neither a server nor a new daily catalogue.
 const promos=[[53,55,54,15,13,12],[58,56,57,8,9,10],[50,49,52,51,130,131]];
 function offers(){
  let changed=false;
  if(!Array.isArray(d.picks))d.picks=[];
  const chosen=new Set(d.picks.filter(id=>eligible(id)&&!owned(id)));
  const result=promos.map((list,i)=>{
   let id=d.picks[i];
   if(!eligible(id)||owned(id)){
    const pool=[...list,...stock()].filter(n=>eligible(n)&&!owned(n)&&!chosen.has(n));
    const today=d.spot?.day===daily()?d.spot.id:null;
    id=pool.find(n=>n!==today)??pool[0]??null;
    if(d.picks[i]!==id){d.picks[i]=id;changed=true}
   }
   chosen.add(id);
   return {id,percent:[50,35,25][i],label:['Хит дня','Выбор команды','Совет капитана'][i]}
  }).filter(x=>x.id!==null);
  if(changed)save();
  return result
 }
 // A single inexpensive item is reserved for the local calendar day.
 // Other prices remain pinned. A purchase never rerolls today's slot.
 function dayDeal(){
  const day=daily();
  if(d.spot?.day===day&&eligible(d.spot.id))return d.spot;
  const promoted=new Set(offers().map(a=>a.id));
  const pool=stock().filter(id=>!owned(id)),candidates=pool.filter(id=>!promoted.has(id));
  const choices=candidates.length?candidates:pool;
  if(!choices.length)return null;
  const featured=choices.filter(id=>[2,3,1,9,0].includes(item(id).cat));
  const subset=featured.length?featured:choices;
  const index=Math.floor(Date.now()/dayMs)%subset.length;
  d.spot={day,id:subset[index],price:99};save();return d.spot
 }
 function quote(ids){
  if(!Array.isArray(ids)||!ids.length||!ids.every(eligible))return null;
  const missing=[...new Set(ids)].filter(id=>!owned(id));
  if(!missing.length)return null;
  const spotlight=dayDeal(),promos=offers(),bundle=bundles.some(b=>ids.length===b.ids.length&&b.ids.every(id=>ids.includes(id)));
  const value=missing.reduce((a,id)=>a+item(id).price,0);
  const price=missing.reduce((a,id)=>a+Math.min(id===spotlight?.id?spotlight.price:Infinity,Math.round(item(id).price*(100-Math.max(bundle?20:0,promos.find(p=>p.id===id)?.percent||0))/100)),0);
  return {missing,value,price}
 }
 function remember(ids){d.recent=[...new Set([...ids,...d.recent])].slice(0,40);save()}
 function grant(missing,cost,shop=null){
  const before=JSON.stringify(d),gained=missing.slice();
  d.owned.push(...missing);
  if(shop!==null){d.spent++;d.claimed+=missing.length}
  for(const b of bundles)if(!owned(b.reward)&&b.ids.every(owned)){d.owned.push(b.reward);gained.push(b.reward)}
  if(shop!==null)d.receipt={shop,gained,base:missing.length};
  remember(gained);
  if(storageError){delete d.receipt;Object.assign(d,JSON.parse(before));return null}
  coins-=cost;upd();window.refreshPirateLobby?.();return gained
 }
 function buy(ids,expected){
  const q=quote(ids);
  if(!q||q.price!==expected||q.price>coins)return null;
  return grant(q.missing,q.price)
 }
 function rob(i,preview){
  if(!Number.isInteger(i)||!available()||d.receipt||!Array.isArray(preview))return null;
  const ids=missingFor(i);
  if(!ids.length||ids.length!==preview.length||ids.some((id,k)=>preview[k]!==id))return null;
  return grant(ids,0,i)
 }
 // The complimentary chest is independent of purchases, tokens and ads.
 const dailyKey='ptg_lobby_daily_v1';
 function chestTaken(){
  if(d.gift?.day===daily())return true;
  try{return JSON.parse(localStorage.getItem(dailyKey)||'{}').day===daily()}catch{return false}
 }
 function dailyChest(){
  if(chestTaken())return null;
  const day=daily(),before=JSON.stringify(d);
  const draw=Math.random(),pool=stock().filter(id=>!owned(id));
  const gift={day,coins:100,xp:0,token:0,items:[]};
  if(draw<.30)gift.coins+=150;
  else if(draw<.60&&(window.seasonLevel?.()??40)<40)gift.xp=250;
  else if(draw<.95&&pool.length){
   const id=pool[Math.floor(Math.random()*pool.length)];
   gift.items.push(id);d.owned.push(id);
   for(const b of bundles)if(!owned(b.reward)&&b.ids.every(owned)){
    d.owned.push(b.reward);gift.items.push(b.reward)
   }
   d.recent=[...new Set([...gift.items,...d.recent])].slice(0,40)
  }else{gift.token=1;d.giftTokens=(d.giftTokens||0)+1}
  d.gift=gift;
  if(!save()){
   for(const k of Object.keys(d))delete d[k];
   Object.assign(d,JSON.parse(before));return null
  }
  try{localStorage.setItem(dailyKey,JSON.stringify({day}))}catch{}
  window.__addCoins(gift.coins);
  if(gift.xp)window.seasonAward(gift.xp,'gift');
  window.refreshPirateLobby?.();
  return gift
 }
 function equip(id){
  const o=item(id);if(!owned(id))return;
  if(o.kind==='fleet')Fleet.equip(Fleet.list[id]);
  else {d.looks[o.kind]=equipped(id)?null:id;save();window.Regalia?.apply()}
 }
 function preset(i,action){
  if(i<0||i>=10)return;
  if(action==='save')d.presets[i]={slots:[...Fleet.slots],looks:{...d.looks}};
  if(action==='load'&&d.presets[i]){
   const p=d.presets[i];d.looks={};
   for(const [kind,id] of Object.entries(p.looks))if(owned(id)&&item(id).kind===kind)d.looks[kind]=id;
   Fleet.apply(p.slots)
  }
  if(action==='random'){
   const pick=a=>a[Math.floor(Math.random()*a.length)]?.id??-1;
   Fleet.apply(Fleet.cats.map((_,c)=>pick(catalog.filter(o=>o.cat===c&&owned(o.id)))));
   for(const kind in kinds)d.looks[kind]=pick(catalog.filter(o=>o.kind===kind&&owned(o.id)))
  }
  save();window.Regalia?.apply()
 }
 function beginMatch(){rentalId=d.next??null;d.next=null;save()}
 function endMatch(){rentalId=null;Fleet.invalidate()}
 const rental=c=>Fleet.list[rentalId]?.cat===c?Fleet.list[rentalId]:null;
 let provider=null;
 function connect(){if(!provider)window.sdkReady?.then(s=>{if(s?.adv?.showRewardedVideo)provider=s.adv}).catch(()=>{})}
 connect();window.addEventListener('load',connect);
 const daily=()=>new Date().toLocaleDateString('en-CA');
 function rewarded(kind,id,cb){
  if(!provider||adBusy||d.ad[kind]===daily()||!['coins','xp','trial'].includes(kind))return false;
  if(kind==='trial'&&(Fleet.list[id]?.cat!==0||owned(id)||d.next!=null))return false;
  adBusy=true;let closed=false,reward=false;
  function end(){if(closed)return;closed=true;adBusy=false;window.rewardDucking=1;cb(reward)}
  const callbacks={onOpen(){if(!closed)window.rewardDucking=0},onRewarded(){
   if(closed||reward||d.ad[kind]===daily())return;
   reward=true;d.ad[kind]=daily();
   if(kind==='coins')window.__addCoins(300);
   if(kind==='xp')seasonAward(500,'video');
   if(kind==='trial')d.next=id;
   save()
  },onClose:end,onError:end};
  try{provider.showRewardedVideo({callbacks})?.catch?.(end)}catch{end()}
  return true
 }
 return {d,save,record,owns,owned,equipped,look,available,eligible,shops,section,missingFor,offers,dayDeal,dailyChest,chestTaken,stock,item,catalog,rarity,themes,bundles,rob,buy,quote,equip,remember,preset,rental,beginMatch,endMatch,rewarded,daily,
  get ads(){return !!provider},get busy(){return adBusy},get failed(){return storageError}}
})();
