// One reusable studio for the three storefronts and the complimentary daily chest.
// No extra WebGL contexts, and no new work in the active match.
window.Showcase=(()=>{
 const T=THREE,P=Plunder,root=Fleet.overlay,$=id=>document.getElementById(id);
 const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 const btn=(action,label,cl='')=>'<button type="button" class="'+cl+'" data-do="'+action+'">'+label+'</button>';
 const icon=id=>Market.icon(P.item(id));
 let page=0,total=0,panel=null,entries=[],last=-Infinity,scene,camera,studioSize='',chest=null,run=null;
 const layer=document.createElement('div');layer.id='dailyScene';layer.hidden=true;
 layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Сундук дня');
 document.body.appendChild(layer);
 function list(){
  const special=P.dayDeal(),promos=P.offers().filter(a=>a.id!==special?.id);
  const sets=P.bundles.map((b,i)=>({b,i,q:P.quote(b.ids),remaining:b.ids.filter(id=>!P.owned(id))}))
    .sort((a,b)=>Number(!!b.q)-Number(!!a.q)||b.i-a.i);
  const deals=[];
  function single(id,label,day=false){
   const o=P.item(id),q=P.quote([id]);
   deals.push({ids:[id],name:o.name,label,day,q,action:(q?'deal:':'locker:')+id});
  }
  function pack(s){
   if(!s)return;
   const {i,b,q,remaining}=s;
   const models=[b.ids[0],b.ids[1],b.ids[8]].sort((a,c)=>Number(P.owned(a))-Number(P.owned(c)));
   deals.push({ids:models,name:b.name,label:q?(remaining.length===9?'Комплект · 9':'Добрать · '+remaining.length):'Комплект',q,action:'setview:'+i,pack:true})
  }
  if(special)single(special.id,'Предложение дня',true);
  else single(55,'Из коллекции');
  if(promos.length)single(promos[0].id,promos[0].label);
  else if(!special)single(58,'Из коллекции');
  pack(sets.shift());
  for(const p of promos.slice(1))single(p.id,p.label);
  for(const set of sets)if(set.q||!promos.length)pack(set);
  total=Math.ceil(deals.length/3);page=Math.min(page,total-1);
  const slice=deals.slice(page*3,page*3+3);
  const controls=total>1?'<div class="rPaging">'+btn('flip:-1','‹','rTurn')+'<span>'+(page+1)+' / '+total+'</span>'+btn('flip:1','›','rTurn')+'</div>':'';
  const cards=slice.map(({ids,action,name,q,label,day,pack},i)=>{
   const discount=q&&!day?' −'+(pack?20:Math.round(100*(1-q.price/q.value)))+'%':'';
   const cash=q?'<s>'+q.value+'</s><strong>'+bayIcon(6)+q.price+'</strong>':'<strong>✓ Есть</strong>';
   return btn(action,`<span class="coinModel" data-models="${ids.join(',')}"><span class="backupArt">${icon(ids[0])}</span></span>
    <span class="rText"><em>${label+discount}</em><b>${name}</b><span class="rCost">${cash}</span></span>`,
    'rOffer offer'+i+' liveOffer'+(pack?' fullPack':''))
  }).join('');
  return `<div class="rHeadline dealHeadline"><h2>${P.stock().every(P.owned)?'Коллекция собрана!':'Предложения за монеты'}</h2>
   <div>${btn('tab:sets','Наборы','bright')}${controls}</div></div>
   <div class="coinDeck"><div class="rDeals" style="--deals:${slice.length}">${cards}</div><div id="saleViewport"></div></div>`
 }
 function flip(delta){if(total)page=(page+delta+total)%total}
 function bind(){
  const els=Array.from(root.querySelectorAll('[data-models]'));
  if(!els.length)return;
  panel=$('saleViewport');
  entries=els.map(el=>({el,ids:el.dataset.models.split(',').map(Number)}));
 }
 function reset(){
  for(const e of entries)for(const obj of e.assets||[])obj.rig?.dispose();
  if(scene)scene.children.filter(g=>g.isGroup).forEach(g=>scene.remove(g));
  panel=null;entries=[];last=-Infinity;studioSize='';
 }
 // The frame, the music record and effects use the colours of the actual item.
 const primitives=new Map(),materials=new Map();
 function piece(g,type,color,x,y,z,u,v,w){
  if(!primitives.has(type))primitives.set(type,type==='ring'?new T.TorusGeometry(1,.066,10,52):type==='disk'?new T.CylinderGeometry(1,1,1,40):new T.OctahedronGeometry(1));
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,metalness:.38,roughness:.29}));
  const m=new T.Mesh(primitives.get(type),materials.get(color));m.position.set(x,y,z);m.scale.set(u,v,w);g.add(m);return m
 }
 function prop(o,make){
  if(o.kind==='loading')return null;
  if(o.kind==='fleet'&&o.cat===8){
   const {g,glow,lid}=mkChest();g.remove(glow);g.position.y=-.53;
   const model=new T.Group();model.add(g);
   for(let j=0;j<12;j++)piece(model,'gem',j%2?0xffed76:[0xff421e,0x28ffff,0x985bff,0xffcb37,0x33ffc8,0xfa49ae][o.v],0,0,0,.056,.084,.056);
   return {model,lid,o}
  }
  if(o.kind==='fleet'||['boat','car','bus'].includes(o.kind))return {...make(o,true,true),o};
  const model=new T.Group(),[a,b,c]=o.palette;
  if(o.kind==='track'){
   piece(model,'disk',0x170f3a,0,0,0,.93,.11,.93).rotation.x=Math.PI/2;
   piece(model,'disk',a,0,0,.08,.44,.06,.44).rotation.x=Math.PI/2;
   piece(model,'ring',c,0,0,.12,.14,.14,.4);
   for(let j=0;j<3;j++){const r=.61+j*.14;piece(model,'ring',j===2?a:b,0,0,.062,r,r,.18)}
  }else if(o.kind==='frame'){
   const hero=make(P.item(Fleet.current(0)?.id??0),true,true);
   hero.model.scale.setScalar(.85);model.add(hero.model);
   piece(model,'ring',a,0,0,.4,1,1,1);piece(model,'ring',c,0,0,.41,.91,.91,.45);
   return {model,o,rig:hero.rig}
  }else{
   const subject=o.kind==='wake'?Regalia.vehicle(P.item(100+10*o.v)).clone():null;
   if(subject)model.add(subject);
   for(let j=0;j<3;j++)piece(model,'ring',o.palette[j],0,-.48,0,.85,.85,.54).rotation.x=1.35;
   for(let j=0;j<22;j++)piece(model,'gem',o.palette[j%3],0,0,0,.045,.12,.045);
  }
  return {model,o}
 }
 function pose(asset,t,bundleIndex){
  const {model:g,o,rig,lid}=asset,k=o.cat;
  const n=bundleIndex;
  const large=n<=0;
  const tilt=Math.sin(t*1.4);
  g.scale.setScalar(n===-1?1:large?.8:.53);
  g.position.set(large?0:n===1?-.54:.52, (n===-1?0:large?-.34:.48)+.064*Math.sin(t*2.3+n),large?0:-1.6);
  g.rotation.set(0,(asset.yaw2??-.23)+.43*tilt,0);
  if(rig&&k===2){
   rig.pet.rotation.y=.12;g.position.y+=Math.abs(Math.sin(t*2.5))*.13-.04;g.rotation.z=.09*Math.sin(t*3)
  }else rig?.pose(t,0,k===7?o.v:-1);
  if(k===3){
   const wing=g.children[0].children[0],fold=.17*Math.cos(t*3.5);
   wing.children[0].rotation.z=-fold;wing.children[1].rotation.z=fold;
   g.rotation.z=.135*tilt;g.rotation.x=.13*Math.sin(2.1*t);
  }
  if(k===6)g.children[0].children.forEach((m,i)=>m.position.y=.5-(i>>1));
  if(k===9)g.rotation.z=.26*Math.sin(t*1.85);
  if(k===5||lid){
   if(lid)lid.rotation.x=-.52-.39*Math.sin(2*t);
   g.children.slice(1).forEach((m,i)=>{
    const f=(t*.78+i/12)%1;m.position.set(Math.sin(i*3.7)*.69,(lid ? .16 : -1)+f*(lid ? .91 : 2.1),Math.cos(i*3.7)*.5);m.rotation.y=t*4
   })
  }
  if(o.kind==='track')g.rotation.z=t*1.9;
  if(['wake','victory','land'].includes(o.kind)){
   const offset=o.kind==='wake'?1:0;
   g.children.slice(offset).forEach((m,i)=>{
    const f=(t*.63+i*.31)%1;
    if(i<3){const s=.38+.65*f;m.scale.set(s,s,.38);m.position.y=-.78+f*.34}
    else{const r=.24+f*.73;m.position.set(r*Math.cos(i*6.9+t),-.67+f*1.48,r*Math.sin(i*6.9+t));m.rotation.z=t+i}
   })
  }
 }
 function prepare(env){
  if(scene)return;
  scene=new T.Scene();scene.environment=env;
  camera=new T.OrthographicCamera(-1,1,1,-1,.1,24);camera.position.z=6;
  scene.add(new T.HemisphereLight(0xfff6eb,0xaacaff,.78));
  for(const [x,y,z,color,power] of [[3,4,6,0xffefd7,1],[-4,2,-2,0xffdc8a,.94],[-2,2,4,0x9bdfff,.32]]){
   const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light)
  }
 }
 function drawIn(r,box,clip,s,exposure){
  const a=box.w/box.h;
  Object.assign(camera,{left:-a*s,right:a*s,top:s,bottom:-s});camera.updateProjectionMatrix();
  r.setViewport(box.x,box.y,box.w,box.h);r.setScissor(clip.x,clip.y,clip.w,clip.h);r.setScissorTest(true);
  r.toneMappingExposure=exposure;r.render(scene,camera)
 }
 function render(ms,setup,make){
  if(!panel)return false;
  if(document.hidden)return true;
  const gift=run!==null;
  const host=panel.getBoundingClientRect();
  if(!host.width||!host.height)return true;
  const scale=Math.min(devicePixelRatio||1,2,(gift?1460:2560)/Math.max(host.width,host.height));
  const width=Math.max(1,Math.round(host.width*scale)),height=Math.max(1,Math.round(host.height*scale));
  const size=width+'x'+height;
  if(size===studioSize&&ms-last<(gift?15:32))return true;
  last=ms;
  let r;
  try{
   const studio=setup();r=studio.renderer;prepare(studio.environment);
   if(r.domElement.parentNode!==panel)panel.replaceChildren(r.domElement);
   if(size!==studioSize){r.setSize(width,height,false);studioSize=size}
   r.autoClear=false;r.setScissorTest(false);r.clear();
   if(gift){
    const box={x:0,y:0,w:width,h:height};
    const actor=giftModel((ms-run.start)*.001);scene.add(actor);
    drawIn(r,box,box,Math.max(1.15,1.14*height/width),1.09);
    scene.remove(actor);panel.classList.add('lit')
   }else for(const [i,entry] of entries.entries()){
    const {el,ids}=entry,b=el.getBoundingClientRect();
    const x=Math.round((b.left-host.left)*scale),y=Math.round((host.bottom-b.bottom)*scale);
    const w=Math.round(b.width*scale),h=Math.round(b.height*scale),left=Math.max(x,0),end=Math.min(x+w,width);
    if(end<=left||h<1||y+h<0||y>=height)continue;
    if(!entry.assets)entry.assets=ids.map(id=>prop(P.item(id),make)).filter(Boolean);
    if(!entry.assets.length)continue;
    const t=reduce() ? .43 : ms*.001+i*1.3;
    entry.assets.forEach((obj,j)=>{pose(obj,t,ids.length>1?j:-1);scene.add(obj.model)});
    const glider=entry.assets[0].o.cat===3;
    drawIn(r,{x,y,w,h},{x:left,y:Math.max(0,y),w:end-left,h:Math.min(y+h,height)-Math.max(0,y)},Math.max(glider ? .92 : 1.14,1.2*h/w),glider ? .69 : 1.01);
    entry.assets.forEach(obj=>scene.remove(obj.model));el.classList.add('lit')
   }
  }catch(e){
   console.warn('Не удалось показать объёмную витрину',e);
   for(const entry of entries)entry.el.classList.remove('lit');
   panel.classList.remove('lit');panel=null
  }finally{
   if(r){r.autoClear=true;r.setScissorTest(false);r.setViewport(0,0,width,height);r.toneMappingExposure=.96}
  }
  return true
 }
 function giftModel(age){
  if(!chest){
   const {g,lid,glow}=mkChest();g.remove(glow);
   const body=new T.Group(),root=new T.Group();g.position.y=-.54;body.add(g);root.add(body);
   const coins=[];
   for(let i=0;i<30;i++){
    const coin=piece(root,'disk',i%3?0xffb315:0xffe973,0,0,0,.079,.024,.079);
    coins.push(coin)
   }
   chest={body,root,lid,coins}
  }
  const {body,root,lid,coins}=chest,t=Math.max(age,0);
  const clamp=a=>Math.max(0,Math.min(1,a)),smooth=a=>clamp(a)**2*(3-2*clamp(a));
  const pop=smooth((t-1.28)/.31),charge=smooth((t-.41)/.89)*(1-pop);
  const jump=Math.sin(Math.PI*clamp((t-1.14)/.74)),bob=Math.sin(23*t);
  body.rotation.set(.16+.19*jump,-.38+.28*Math.sin(4*t)+charge*.105*bob,charge*.072*Math.sin(39*t));
  const squeeze=.085*Math.sin(19*t)*charge;
  const size=(.57+.43*smooth(t/.38)+.16*jump)*(1-.2*smooth((t-2.09)/.28));
  body.scale.set(size*(1+squeeze*.48),size*(1-squeeze),size);
  body.position.y=.61*(1-smooth(t/.34))-.19*Math.abs(Math.sin(12*t))*(1-smooth(t/.63))+.32*jump-.07*charge;
  lid.rotation.x=-pop*(1.69+.2*Math.sin(14*(t-1.28))*Math.exp(-3*Math.max(0,t-1.6)));
  coins.forEach((m,i)=>{
   const f=clamp((t-1.32-i%5*.044)/1.19);
   m.visible=f>0&&f<1;
   if(!m.visible)return;
   m.position.set((i%2?-1:1)*(.07+f*(.63+(i*17%13)*.17)),.23+(1.06+(i%4)*.24)*4*f*(1-f)-1.7*f,.28+Math.sin(i*2.3)*f);
   m.rotation.set(i+8*f,f*6+i,f*9);m.scale.set(.088,.02,.088).multiplyScalar(1-f*f)
  });
  return root
 }
 function note(kind){
  if(window.mutedFX)return;
  const c=ac();if(!c)return;
  const at=c.currentTime;
  if(kind==='spring'){
   tone(c,'sine',114,50,.23,.11,at);tone(c,'triangle',430,850,.18,.068,at+.03);return
  }
  if(kind==='lift'){
   tone(c,'noise',100,500,.3,.036,at);tone(c,'sine',220,1130,.46,.086,at);return
  }
  const scale=kind==='reveal'?[0,7,12,16,19,24]:[0,4,7,12];
  scale.forEach((n,i)=>{
   const pitch=293.66*2**(n/12),t=at+.064*i;
   tone(c,'triangle',pitch*.98,pitch,.55,.066,t);
   tone(c,'sine',pitch*2,pitch*2,.45,.028,t+.03)
  })
 }
 const scatter=()=>'<div class="giftStars" aria-hidden="true">'+Array.from({length:35},(_,i)=>'<i style="--a:'+i*137.51+'deg;--t:'+i%7*.055+'s;--r:'+(18+i%9*3)+'vmin">✦</i>').join('')+'</div>';
 function openGift(){
  if(run||Raid.busy||P.chestTaken())return;
  const got=P.dailyChest();
  if(!got){Market.draw();return}
  reset();run={gift:got,start:performance.now(),cue:0,step:'opening'};root.inert=true;$('start').inert=true;
  window.rewardDucking=.44;
  layer.hidden=false;layer.className='chestOpening';
  layer.innerHTML=`<div class="giftBeams"></div><h1>Сундук дня</h1><div class="giftFloor"></div>
    <div class="giftFallback">${bayIcon(8)}</div><div id="giftViewport"></div><div class="giftFlash"></div>${scatter()}
    <button type="button" class="skipGift" data-gift="skip">Пропустить ›</button>`;
  panel=$('giftViewport');layer.querySelector('button')?.focus();note('spring');
  if(reduce()){reveal();return}
  run.raf=requestAnimationFrame(giftTick)
 }
 function giftTick(now){
  if(run?.step!=='opening')return;
  const elapsed=now-run.start;
  if(elapsed>=2350){reveal();return}
  const next=elapsed>=1340?3:elapsed>=885?2:elapsed>=412?1:0;
  if(next!==run.cue){run.cue=next;note(['','spring','lift','reveal'][next])}
  run.raf=requestAnimationFrame(giftTick)
 }
 function reveal(){
  if(!run||run.step!=='opening')return;
  cancelAnimationFrame(run.raf);reset();run.step='prize';window.rewardDucking=1;
  const gift=run.gift,id=gift.items[0];
  const title=gift.token?'Пиратский жетон':id!=null?P.item(id).name:gift.xp?'+'+gift.xp+' опыта':'+'+gift.coins+' монет';
  const reward=gift.token?'<img src="assets/crest.svg" alt="">':id!=null?icon(id):bayIcon(gift.xp?2:6);
  const extra=gift.items.slice(1).map(n=>' + '+P.item(n).name).join('');
  layer.className='chestReward '+(gift.token?'goldPrize':id!=null?'skinPrize':'');
  layer.innerHTML=`<div class="giftBeams"></div>${scatter()}<article>
   <div class="giftTag">Сундук дня · Получено</div><div class="giftPrize">${reward}</div>
   <h1>${title}</h1>${gift.coins===100?'<p>+100 монет'+extra+'</p>':''}
   <div class="giftButtons">${gift.token?'<button data-gift="tokens">К магазинам</button>':id!=null?'<button data-gift="equip">Надеть</button>':''}
   <button data-gift="ok">Готово</button></div></article>`;
  layer.querySelector('[data-gift=ok]')?.focus();note('won')
 }
 function closeGift(action){
  const id=run.gift.items[0];
  run=null;layer.hidden=true;layer.innerHTML='';root.inert=false;$('start').inert=false;
  Fleet.invalidate();window.refreshPirateLobby?.();
  if(action==='equip'&&id!=null){if(!P.equipped(id))P.equip(id);Market.open('locker',id)}
  else if(action==='tokens')Market.open('tokens');
  else Market.draw()
 }
 function back(){if(!run)return;if(run.step==='opening')reveal();else closeGift('ok')}
 layer.onclick=e=>{
  const action=e.target.closest('[data-gift]')?.dataset.gift;
  if(!run||!action)return;
  if(action==='skip')reveal();else if(run.step==='prize')closeGift(action)
 };
 return {reset,list,bind,render,flip,openGift,back,get busy(){return !!run}}
})();
