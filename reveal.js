// Pirate token reveal. All artwork is native SVG; the original reveal sound
// plays from start to finish. No video, canvas capture, or build step is used.
const PrizeShow=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>(x=clamp(x),x*x*(3-2*x));
 const ease=x=>(x=clamp(x),1-(1-x)**3);
 const phase=(t,a,b)=>smooth((t-a)/(b-a));
 const duration=4.65;
 let interactive=false,choice=null,choosing=false;
 function controls(){
  if(choice)return;
  choice=document.createElement('div');choice.id='tokenChoice';choice.setAttribute('role','group');choice.setAttribute('aria-label','Жетон сохранён. Матч продолжается');
  choice.innerHTML='<button type="button" data-choice="stay"><kbd>SPACE</kbd>Продолжить матч</button><button type="button" data-choice="leave"><kbd>Shift</kbd>Досрочно завершить</button>';
  choice.onpointerdown=e=>e.stopPropagation();
  choice.onclick=e=>{const b=e.target.closest('[data-choice]');if(b)decide(b.dataset.choice==='leave')}
 }
 function decide(leave){
  if(!active||!choosing||document.hidden||paused||Battle.ended||Battle.watching)return;
  if(leave){cancel();Battle.finish(false,true)}
  else finish()
 }
 function keyChoice(e){
  if(!choosing||paused||document.hidden||e.ctrlKey||e.altKey||e.metaKey||!['Space','ShiftLeft','ShiftRight'].includes(e.code))return;
  if(e.repeat)return;
  e.preventDefault();e.stopImmediatePropagation();
  decide(e.code!=='Space')
 }
 function prompt(){
  if(choosing)return;
  controls();choosing=true;host.classList.add('keepToken');document.body.appendChild(choice);
  window.addEventListener('keydown',keyChoice,true)
 }
 const audio=new Audio('sfx/reveal.mp3');
 audio.preload='auto';audio.volume=1;
 function amplify(){
  if(boost||typeof ac!=='function'||location.protocol==='file:')return;
  try{const c=ac();if(c?.state!=='running'||!c.createMediaElementSource)return;
   const gain=c.createGain();gain.gain.value=2.65;gain.connect(c.destination);
   boost=c.createMediaElementSource(audio);boost.connect(gain)
  }catch{}
 }
 function unlockAudio(){
  if(active||unlocking)return;
  unlocking=true;audio.muted=true;
  const attempt=audio.play();
  if(!attempt||!attempt.then){unlocking=false;audio.muted=!!window.mutedFX;return}
  attempt.then(()=>{
   unlocking=false;if(!active){audio.pause();try{audio.currentTime=0}catch{}}
   audio.muted=!!window.mutedFX;
   document.removeEventListener('pointerdown',unlockAudio,true);
   document.removeEventListener('keydown',unlockAudio,true);
  }).catch(()=>{unlocking=false;audio.muted=!!window.mutedFX});
 }
 document.addEventListener('pointerdown',unlockAudio,true);
 document.addEventListener('keydown',unlockAudio,true);
 let clock=0,boost=null;
 let host=null,nodes=null,sparks=[],active=false,done=null,raf=0,start=0,elapsed=0,unlocking=false;
 let seed=0x6ac31d;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const rot=(n,fn)=>repeat(n,i=>`<g transform="rotate(${i*360/n})">${fn(i)}</g>`);
 const wing=`
  <ellipse cx="273" cy="0" rx="91" ry="23" fill="url(#pr-halo)" opacity=".72"/>
  <path d="M237 -13 Q286 -22 365 -9 L353 2 Q287 1 239 12Z" fill="url(#pr-tail)"/>
  <path d="M242 1 Q297 -3 356 0 L343 12 Q291 8 239 15Z" fill="#b85b13" opacity=".8"/>
  <path d="M246 -8 Q293 -15 345 -8 M260 5 Q296 1 330 3" fill="none" stroke="#fff2a5" stroke-width="1.3" opacity=".9"/>
  <path d="M224 -49 L271 -32 L250 -31 L262 -23 L239 -28 L255 47 L219 35 L236 34 L222 -20 L209 -31 L227 -26Z" fill="#7b360c" transform="translate(2 3)"/>
  <path d="M224 -49 L271 -32 L250 -31 L262 -23 L239 -28 L255 47 L219 35 L236 34 L222 -20 L209 -31 L227 -26Z" fill="url(#pr-gold)" stroke="#fff0a1" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M226 -40 L252 -32 L234 -32 L247 39 L231 34 L239 35 L226 -24Z" fill="#ac5919" opacity=".72"/>
  <path d="M224 -47 L231 -25 L242 33 M231 -38 L253 -32" fill="none" stroke="#fff7b9" stroke-width="2.3" stroke-linecap="round"/>
  <path d="M202 -22 L219 -19 M212 20 L225 25 M269 -28 L285 -24" stroke="#ffdb6c" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>`;
 const defs=`
 <defs>
  <linearGradient id="pr-gold" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
   <stop stop-color="#fffbd0"/><stop offset=".19" stop-color="#ffe584"/><stop offset=".46" stop-color="#f6b92e"/><stop offset=".72" stop-color="#d68118"/><stop offset="1" stop-color="#8f3908"/>
  </linearGradient>
  <linearGradient id="pr-edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9bc"/><stop offset=".22" stop-color="#e9a32c"/><stop offset=".5" stop-color="#fff0a1"/><stop offset=".76" stop-color="#a9570e"/><stop offset="1" stop-color="#f8be3c"/></linearGradient>
  <linearGradient id="pr-plate" x1=".05" y1="0" x2=".9" y2="1"><stop stop-color="#ffec94"/><stop offset=".22" stop-color="#e9a333"/><stop offset=".5" stop-color="#b66a16"/><stop offset=".76" stop-color="#f1b944"/><stop offset="1" stop-color="#ffdf70"/></linearGradient>
  <linearGradient id="pr-face" x1=".15" y1="0" x2=".8" y2="1"><stop stop-color="#fffbc8"/><stop offset=".23" stop-color="#ffe476"/><stop offset=".52" stop-color="#f8b82b"/><stop offset=".83" stop-color="#dc8314"/><stop offset="1" stop-color="#a64b0b"/></linearGradient>
  <linearGradient id="pr-text" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff8bc"/><stop offset=".39" stop-color="#ffe276"/><stop offset=".72" stop-color="#ffc23d"/><stop offset="1" stop-color="#f49a20"/></linearGradient>
  <linearGradient id="pr-tail" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff1a1"/><stop offset=".3" stop-color="#ffcc49"/><stop offset=".76" stop-color="#dd8621"/><stop offset="1" stop-color="#e89a2a" stop-opacity="0"/></linearGradient>
  <radialGradient id="pr-halo"><stop stop-color="#fffbc8" stop-opacity=".95"/><stop offset=".22" stop-color="#ffe36d" stop-opacity=".8"/><stop offset=".53" stop-color="#ffb929" stop-opacity=".36"/><stop offset="1" stop-color="#ff9b16" stop-opacity="0"/></radialGradient>
  <radialGradient id="pr-dark"><stop stop-color="#251509" stop-opacity=".66"/><stop offset=".54" stop-color="#32190a" stop-opacity=".38"/><stop offset="1" stop-color="#32190a" stop-opacity="0"/></radialGradient>
  <radialGradient id="pr-ring"><stop offset=".5" stop-color="#fff3a6" stop-opacity="0"/><stop offset=".78" stop-color="#fff3a6" stop-opacity=".1"/><stop offset=".91" stop-color="#ffe894" stop-opacity=".9"/><stop offset="1" stop-color="#ffb52a" stop-opacity="0"/></radialGradient>
  <linearGradient id="pr-shine" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fffbe0" stop-opacity=".1"/><stop offset=".58" stop-color="#fffde8" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <pattern id="pr-etch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0M-2 2L2 -2M5 9L9 5" stroke="#663005" stroke-width=".55" opacity=".35"/></pattern>
  <clipPath id="pr-clip"><rect x="-46" y="-46" width="92" height="92" rx="1"/></clipPath>
  <path id="pr-star" d="M0 -10 L1.7 -2.1 L8 0 L1.7 1.8 L0 10 L-1.7 1.8 L-8 0 L-1.7 -2.1Z"/>
  <path id="pr-shard" d="M-7 -2 L8 0 L-3 4Z"/>
 </defs>`;
 function markup(){
  const ticks=rot(40,i=>`<path d="M0 -31 L0 -${i%5===0?37:34}" stroke="${i%5===0?'#fff2ad':'#e6a331'}" stroke-width="${i%5===0?1.7:.8}"/>`);
  const points=rot(8,i=>`<path d="M-5 -23 L0 -${i%2===0?45:34} L5 -23Z" fill="url(#pr-edge)" stroke="#a65b11" stroke-width=".8"/><path d="M0 -${i%2===0?43:33} L0 -24 L4 -23Z" fill="#fff4a9" opacity=".85"/>`);
  const rays=repeat(30,i=>{
   const len=66+(i*37%76),w=2+(i*7%9);
   return `<path d="M0 0 L-${w} -${len} L${w*.4} -${len+6}Z" transform="rotate(${i*12})" fill="#ffcf55" opacity="${i%3===0?.6:.26}"/>`
  });
  const rivets=repeat(12,i=>{
   const x=[-39,-13,13,39][i%4],y=i<4?-39:i<8?39:0;
   return i<8?`<circle cx="${x}" cy="${y}" r="1.4" fill="#7c390a"/><circle cx="${x-.4}" cy="${y-.5}" r=".8" fill="#fff0a3"/>`:
    `<circle cx="${i<10?-39:39}" cy="${i%2?-13:13}" r="1.25" fill="#fff0a3"/>`
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 320" preserveAspectRatio="xMidYMid meet" aria-hidden="true" style="display:block;width:100%;height:auto;overflow:visible">
   ${defs}
   <g id="pr-back"><ellipse cx="410" cy="188" rx="345" ry="123" fill="url(#pr-dark)"/></g>
   <g id="pr-ghost" opacity="0"><text x="410" y="213" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="1000" font-size="65" textLength="700" lengthAdjust="spacingAndGlyphs" fill="#ffbd43">ПИРАТСКИЙ ЖЕТОН</text></g>
   <g id="pr-flare"><ellipse cx="410" cy="97" rx="151" ry="104" fill="url(#pr-halo)"/><g id="pr-rays" transform="translate(410 97)">${rays}</g></g>
   <g id="pr-wave"><circle cx="0" cy="0" r="42" fill="url(#pr-ring)"/></g>
   <g id="pr-wings"><g id="pr-left">${wing}</g><g id="pr-right">${wing}</g></g>
   <g id="pr-streaks"><ellipse cx="410" cy="219" rx="216" ry="8" fill="url(#pr-halo)"/><path d="M207 219 H613" stroke="url(#pr-edge)" stroke-width="1" opacity=".8"/></g>
   <g id="pr-token">
    <g id="pr-plate-group">
     <rect x="-48" y="-45" width="98" height="98" rx="2" fill="#723106"/>
     <rect x="-49" y="-49" width="98" height="98" rx="2" fill="url(#pr-edge)" stroke="#fff4a8" stroke-width="1.8"/>
     <rect x="-45" y="-45" width="90" height="90" fill="url(#pr-plate)" stroke="#9b4f0a" stroke-width="1.5"/>
     <rect x="-42" y="-42" width="84" height="84" fill="url(#pr-etch)" opacity=".65"/>
     <path d="M-45 40 L-45 -45 L45 -45 L40 -40 L-40 -40Z" fill="#fff1a6" opacity=".78"/>
     <path d="M-44 45 L45 45 L45 -44 L40 -39 L40 39Z" fill="#a24f0b" opacity=".85"/>
     <path d="M-35 -34 L-27 -27 M35 -34 L27 -27 M-35 34 L-27 27 M35 34 L27 27" stroke="#ffdf76" stroke-width="1.1"/>
     ${rivets}
     <g id="pr-compass">
      <circle cx="1.5" cy="2.5" r="38" fill="#773909"/>
      <circle r="37" fill="url(#pr-edge)" stroke="#fff3ad" stroke-width="1.1"/>
      <circle r="31" fill="#7c3d0c" stroke="#a65a0e" stroke-width="1"/>
      ${ticks}${points}
      <circle r="23.8" fill="#a75b0e"/>
      <circle r="22.4" fill="url(#pr-face)" stroke="#ffe794" stroke-width="1.2"/>
      <path d="M-15 -8 Q-7 -20 7 -17" fill="none" stroke="#fffbcf" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
      <path d="M-6 -13 H10 V-7 H0 V-2 H8 V4 H0 V14 H-6Z" fill="#87410b" transform="translate(1.4 1.8)"/>
      <path d="M-6 -13 H10 V-7 H0 V-2 H8 V4 H0 V14 H-6Z" fill="#fff4a1" stroke="#ffe17a" stroke-width=".7"/>
     </g>
     <g clip-path="url(#pr-clip)"><rect id="pr-sheen" x="-75" y="-70" width="43" height="140" fill="url(#pr-shine)"/></g>
    </g>
   </g>
   <g id="pr-caption">
    <text x="410" y="185" text-anchor="middle" font-family="system-ui, sans-serif" font-size="23" font-weight="1000" letter-spacing="1.4" fill="#59300e" stroke="#59300e" stroke-width="3" stroke-linejoin="round" transform="translate(0 2)">ТЫ НАШЁЛ</text>
    <text x="410" y="185" text-anchor="middle" font-family="system-ui, sans-serif" font-size="23" font-weight="1000" letter-spacing="1.4" fill="#fff8dd">ТЫ НАШЁЛ</text>
   </g>
   <g id="pr-title">
    <text x="410" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="33" font-weight="1000" textLength="330" lengthAdjust="spacingAndGlyphs" fill="#813b0c" stroke="#813b0c" stroke-width="4" stroke-linejoin="round" transform="translate(0 3)">ПИРАТСКИЙ ЖЕТОН</text>
    <text x="410" y="228" text-anchor="middle" font-family="system-ui, sans-serif" font-size="33" font-weight="1000" textLength="330" lengthAdjust="spacingAndGlyphs" fill="url(#pr-text)" stroke="#ffda69" stroke-width=".55" paint-order="stroke fill">ПИРАТСКИЙ ЖЕТОН</text>
   </g>
   <g id="pr-reward"><text x="410" y="260" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="750" letter-spacing="1" fill="#fff1b7" stroke="#53300e" stroke-width="2.5" paint-order="stroke fill">ТЕБЯ ЖДЁТ ОГРАБЛЕНИЕ</text></g>
   <g id="pr-sparks"></g>
  </svg>`
 }
 function warm(){
  if(host)return;
  host=document.createElement('div');
  host.setAttribute('aria-hidden','true');
  host.style.cssText='position:fixed;left:50%;top:clamp(18px,3vh,48px);width:min(1440px,95vw,151vh);transform:translateX(-50%);z-index:901;pointer-events:none;user-select:none;';
  host.innerHTML=markup();
  const q=id=>host.querySelector('#pr-'+id);
  nodes=Object.fromEntries(['back','ghost','flare','rays','wave','wings','left','right','streaks','token','plate-group','compass','sheen','caption','title','reward','sparks'].map(n=>[n,q(n)]));
  // Each spark has a fixed trajectory, so frame rate cannot change the effect.
  seed=0x6ac31d;sparks=[];
  for(let i=0;i<62;i++){
   const e=document.createElementNS('http://www.w3.org/2000/svg','use');
   e.setAttribute('href',i%4===0?'#pr-star':'#pr-shard');
   e.setAttribute('opacity','0');
   e.setAttribute('fill',['#fff9bd','#ffd050','#ff9c24','#ffe79a'][i%4]);
   nodes.sparks.appendChild(e);
   const a=rnd()*Math.PI*2;
   sparks.push({e,a,delay:i<40?.42+rnd()*.35:1.1+rnd()*1.75,
    life:.55+rnd()*.8,speed:45+rnd()*125,size:.42+rnd()*1.05,spin:(rnd()-.5)*320,visible:false,
    y: i<40?97:182});
  }
 }
 const attr=(n,k,v)=>nodes[n].setAttribute(k,String(v));
 const transform=(n,v)=>attr(n,'transform',v);
 const opacity=(n,v)=>attr(n,'opacity',Math.max(0,Math.min(1,v)).toFixed(3));
 function draw(t){
  const exit=interactive?1:1-phase(t,3.93,duration);
  const intro=phase(t,0,.22),burst=phase(t,.36,.78),open=ease((t-.65)/.72);
  opacity('back',intro*exit*.78);
  opacity('ghost',Math.sin(Math.PI*clamp((t-.52)/1.15))*.12);
  opacity('flare',intro*exit*(.13+.87*Math.sin(Math.PI*clamp((t-.25)/1.05))));
  transform('rays',`translate(410 97) rotate(${(t*10).toFixed(2)})`);
  const w=clamp((t-.46)/.95);
  transform('wave',`translate(410 97) scale(${(.55+w*3.15).toFixed(3)})`);
  opacity('wave',Math.sin(Math.PI*w)*.85*exit);
  opacity('token',intro*exit);
  const pop=1+.19*Math.sin(Math.PI*clamp((t-.38)/.72));
  const lift=72*(1-ease(t/.43))-4*Math.sin(t*3.1)*burst;
  const flip=1-.88*Math.sin(Math.PI*clamp((t-.27)/.65))**10;
  transform('token',`translate(410 ${(91+lift).toFixed(2)}) scale(${(pop*flip).toFixed(3)} ${pop.toFixed(3)})`);
  transform('plate-group',`rotate(${(-13*(1-burst)+3.3*Math.sin(t*2.6)).toFixed(2)})`);
  opacity('compass',phase(t,.37,.76));
  transform('compass',`rotate(${(-135*(1-ease((t-.32)/.8))).toFixed(2)})`);
  const shine=((t*.65+.18)%1)*180-83;
  transform('sheen',`translate(${shine.toFixed(2)} 0) rotate(-18)`);
  const spread=.18+.82*open;
  opacity('wings',open*exit);
  transform('left',`translate(410 216) scale(${(-spread).toFixed(3)} ${(.5+.5*open).toFixed(3)})`);
  transform('right',`translate(410 216) scale(${spread.toFixed(3)} ${(.5+.5*open).toFixed(3)})`);
  opacity('streaks',open*exit*.82);
  const cap=ease((t-.76)/.37),title=ease((t-.98)/.43);
  opacity('caption',cap*exit);transform('caption',`translate(0 ${((1-cap)*12).toFixed(2)})`);
  opacity('title',title*exit);transform('title',`translate(410 ${(228+(1-title)*15).toFixed(2)}) scale(${(.83+.17*title).toFixed(3)}) translate(-410 -228)`);
  opacity('reward',phase(t,1.45,1.85)*exit*.94);
  for(const s of sparks){
   const u=(t-s.delay)/s.life;
   if(u<=0||u>=1){if(s.visible){s.e.setAttribute('opacity','0');s.visible=false}continue}
   s.visible=true;
   const d=s.speed*(1-(1-u)**2),x=410+Math.cos(s.a)*d*1.55,y=s.y+Math.sin(s.a)*d*.85+u*u*24;
   const k=s.size*Math.sin(Math.PI*u)*(1-.45*u);
   s.e.setAttribute('transform',`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(s.a*57.3+s.spin*u).toFixed(1)}) scale(${k.toFixed(2)})`);
   s.e.setAttribute('opacity',((1-u)*exit*.94).toFixed(2));
  }
 }
 function cleanup(){
  active=false;window.rewardDucking=1;cancelAnimationFrame(raf);raf=0;
  document.removeEventListener('visibilitychange',visibility);
  window.removeEventListener('keydown',keyChoice,true);
  choice?.remove();host?.classList.remove('keepToken');host?.remove();
  choosing=interactive=false;
 }
 function finish(){
  if(!active)return;
  const cb=done;done=null;cleanup();
  // The sound is allowed to finish naturally, including its final tail.
  cb?.();
 }
 function tick(now){
  if(!active||document.hidden)return;
  const t=(elapsed+Math.max(0,now-start))/1000;
  if(!interactive&&t>=duration){finish();return}
  clock=t;
  window.rewardDucking=.28+.72*phase(t,3.7,4.6);
  if(t>1.90){
   const running=!interactive||!paused;
   host.style.visibility=running?'visible':'hidden';
   if(interactive&&t>=3.24&&running)prompt();
   if(choosing)choice.hidden=!running;
   if(running)draw((t-1.90)*1.69)
  }
  raf=requestAnimationFrame(tick);
 }
 function visibility(){
  if(!active)return;
  cancelAnimationFrame(raf);
  if(document.hidden){elapsed+=Math.max(0,performance.now()-start);audio.pause();return}
  start=performance.now();audio.muted=!!window.mutedFX;if(!audio.ended&&clock<duration)audio.play().catch(()=>{});
  raf=requestAnimationFrame(tick);
 }
 function play(cb,matchChoice=false){
  if(active)return false;
  interactive=matchChoice;warm();amplify();clock=0;window.rewardDucking=.28;host.style.visibility='hidden';active=true;done=cb;elapsed=0;start=performance.now();
  document.body.appendChild(host);draw(0);
  try{audio.currentTime=0}catch{}
  audio.muted=!!window.mutedFX;
  document.addEventListener('visibilitychange',visibility);
  if(!document.hidden){audio.play().catch(()=>{});raf=requestAnimationFrame(tick)}
  return true
 }
 function cancel(){
  done=null;if(active)cleanup();
  audio.pause();try{audio.currentTime=0}catch{}
 }
 function sync(){const muted=!!window.mutedFX;if(audio.muted!==muted)audio.muted=muted}
 return {play,warm,cancel,sync,get choosing(){return choosing},get time(){return clock},get active(){return active}};
})();

// The chest remains in the collision index while its visual rises.
const TokenBeacon=(()=>{
 let medal,reflection,clearance,baseY,glowsRoot,root,glows=[],rings=[],rays=[],dust,mat,age=0,chest=null,callback=null;
 const dummy=new THREE.Object3D(),color=new THREE.Color();
 function gradient(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,247,190,.95)');
  g.addColorStop(.38,'rgba(255,187,54,.48)');g.addColorStop(1,'rgba(255,135,15,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)
 }
 function rayTexture(){
  const c=document.createElement('canvas');c.width=64;c.height=128;
  const x=c.getContext('2d'),h=x.createLinearGradient(0,0,64,0);
  h.addColorStop(0,'#fff0');h.addColorStop(.5,'#fff');h.addColorStop(1,'#fff0');
  x.fillStyle=h;x.fillRect(0,0,64,128);
  x.globalCompositeOperation='destination-in';const v=x.createLinearGradient(0,0,0,128);
  v.addColorStop(0,'#fff0');v.addColorStop(.38,'#fff');v.addColorStop(.8,'#fff8');v.addColorStop(1,'#fff0');
  x.fillStyle=v;x.fillRect(0,0,64,128);return new THREE.CanvasTexture(c)
 }
 function warm(){
  if(root)return;
  const T=THREE,glow=gradient(),ray=rayTexture();
  root=new T.Group();root.visible=false;sc.add(root);
  reflection=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:glow,color:0xffba32,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
  reflection.rotation.x=-Math.PI/2;reflection.visible=false;sc.add(reflection);
  medal=new T.Group();root.add(medal);
  const disc=(g,c,z)=>{const m=new T.Mesh(g,new T.MeshPhongMaterial({color:c,emissive:0x703004,shininess:90,specular:0xfffce1}));m.position.z=z;medal.add(m);return m};
  disc(new T.CylinderGeometry(.46,.46,.115,40),0xffb42b,0).rotation.x=Math.PI/2;
  for(const sign of [-1,1]){
   disc(new T.TorusGeometry(.4,.033,6,40),0xffed89,sign*.065);
   disc(new T.CircleGeometry(.34,32),0x843207,sign*.064).rotation.y=sign===1?0:Math.PI;
   for(let k=0;k<8;k++){const a=k*Math.PI/4,r=k%2?.18:.225;
    const m=disc(new T.OctahedronGeometry(1),k%2?0xffb925:0xfff89a,sign*.085);
    m.position.set(Math.cos(a)*r,Math.sin(a)*r,sign*.085);m.scale.set(r*.77,.067,.028);m.rotation.z=a}
  }
  disc(new T.SphereGeometry(.155,16,10),0xffe282,0);
  
  for(const [size,col] of [[7,0xff9b20],[3.8,0xffdc72],[2.1,0xffffd5]]){
   const m=new T.SpriteMaterial({map:glow,color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const s=new T.Sprite(m);s.position.y=1;root.add(s);glows.push({s,size})
  }
  const ringGeo=new T.TorusGeometry(1,.035,6,48);
  for(let i=0;i<3;i++){
   const m=new T.MeshBasicMaterial({color:i===1?0xffe49b:0xffa52a,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const r=new T.Mesh(ringGeo,m);r.rotation.x=Math.PI/2;root.add(r);rings.push(r)
  }
  const rayGeo=new T.PlaneGeometry(1,1);
  const rayMat=new T.MeshBasicMaterial({map:ray,color:0xffbe46,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  for(let i=0;i<12;i++){
   const r=new T.Mesh(rayGeo,rayMat);root.add(r);rays.push(r)
  }
  mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  dust=new T.InstancedMesh(new T.OctahedronGeometry(1),mat,32);dust.frustumCulled=false;root.add(dust);
  for(let i=0;i<32;i++){color.setHex([0xffc14d,0xffe797,0xff8d26][i%3]);dust.setColorAt(i,color)}
  dust.instanceColor.needsUpdate=true
 }
 function begin(c,done){
  clear();warm();chest=c;callback=done;age=0;c.fxLocked=true;c.fxLift=0;
  const {x,y,z}=c.g.position;clearance=4.96;baseY=y;c.fxBase=y;
  for(const [a,b,d,e,h] of PLAT)if(h>y+.8&&x>=a-.5&&x<=b+.5&&z>=d-.45&&z<=e+.45)clearance=Math.min(clearance,h-y-.32);
  for(const q of FrontierWorld.boxNear(x,z))if(!q.inactive&&q[7]>y+.8&&x>q[0]-.45&&x<q[1]+.45&&z>q[2]-.36&&z<q[3]+.36)clearance=Math.min(clearance,q[7]-y);
  reflection.position.set(x,y+.07,z);reflection.visible=true;reflection.material.opacity=0;
  root.position.copy(c.g.position);root.visible=true;medal.visible=false;tick(0)
 }
 function tick(dt){
  if(!chest)return;
  age=PrizeShow.active?PrizeShow.time:age+dt;
  const t=age,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
  const rise=ease((t-.18)/1.26),fall=ease((t-2.1)/1.12),burst=ease((t-1.84)/.1);
  const power=(.08+.76*ease(t/1.85)+.42*burst)*(1-ease((t-1.97)/1.21));
  chest.fxLift=Math.max(0,Math.min(2.82,clearance-1.86))*rise*(1-fall);
  chest.fxTilt=(Math.sin(t*36)*.048+Math.sin(t*11)*.026)*(1-burst);
  root.position.y=baseY+chest.fxLift;
  const r=2+power*5;reflection.scale.set(r,r,1);reflection.material.opacity=power*.94;
  medal.visible=t>=1.89&&t<3.16;
  if(medal.visible){
   const f=ease((t-1.89)/.51);medal.scale.setScalar(f*(1-ease((t-2.71)/.45)));
   medal.position.y=Math.min(clearance-.48-chest.fxLift,.92+f*1.75);
   medal.rotation.set(.16,t*6.7,.21)
  }
  for(const {s,size} of glows){s.scale.setScalar(size*(.48+.62*power));s.material.opacity=Math.min(1,power*.93)}
  rings.forEach((r,i)=>{
   const u=(t*.82+i/3)%1,rad=.6+u*3.6;
   r.position.y=.12+u*1.5;r.scale.setScalar(rad);r.material.opacity=(1-u)*power*.85
  });
  rays.forEach((r,i)=>{
   const a=i*Math.PI/6+t*.5,reach=2+power*2.3;
   r.position.set(Math.sin(a)*reach*.45,1.0+Math.cos(a*2)*.3,Math.cos(a)*reach*.45);
   r.rotation.set(.65+Math.cos(i*2.4)*.65,a,0,'YXZ');r.scale.set(.32+power*.26,reach,1)
  });
  // All rays share one material.
  rays[0].material.opacity=power*.62;
  for(let i=0;i<32;i++){
   const u=(t*(.48+(i%5)*.06)+i*.6180339)%1,a=i*2.39996+t*.75,r=.4+u*2.8;
   dummy.position.set(Math.cos(a)*r,.45+u*3.6,Math.sin(a)*r);
   dummy.rotation.set(a,t*3,i);dummy.scale.setScalar((.025+(i%4)*.012)*(1-u)*power);
   dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix)
  }
  dust.instanceMatrix.needsUpdate=true;mat.opacity=power;
  if(t>=1.9&&chest.fxLocked){chest.fxLocked=false;const cb=callback;callback=null;cb?.()}
  if(t>=3.25)clear()
 }
 function clear(){
  if(reflection)reflection.visible=false;
  if(chest){chest.fxLift=chest.fxTilt=0;chest.g.position.y=baseY;chest.fxBase=null;chest.fxLocked=false}
  chest=null;callback=null;if(root)root.visible=false
 }
 return {warm,begin,tick,clear,get active(){return !!chest}}
})();
