// Island performances. Geometry and effects are shared where possible and released after each event.
const Spectacle=(()=>{
 const T=THREE,V=T.Vector3,root=new T.Group(),textures={},owned=new Set();
 const names={disco:'Диско-арена',tornado:'Торнадо',meteor:'Падение метеорита',supply:'Воздушная поставка',rift:'Разлом гравитации',crab:'Гигантский краб',ice:'Ледяное поле'};
 const hues=[0x53eaff,0xff65c9,0xffcf55,0x9a83ff,0x6effa7];
 const loader=new T.TextureLoader(), shared=new Map(), V0=new V(), V1=new V();
 const eventFrustum=new T.Frustum(),eventProjection=new T.Matrix4(),eventBounds=new T.Sphere();
 let serial=0,voiceBusy=false,voiceBlocked=false,iceX=0,iceZ=0,windX=0,windZ=0,current=null,clock=0,next=7,sequence=0,ui=null,toast=null,toastUntil=0,voice=null,dancing=false;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const addOwned=o=>(owned.add(o),o);
 // A radial fallback also works when local browser security prevents loading image files.
 function fallback(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const f=g.createRadialGradient(64,64,1,64,64,63);f.addColorStop(0,'#fff');f.addColorStop(.25,'#ffffff78');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return t
 }
 const glow=fallback();
 function texture(name){
  if(!textures[name]){
   const t=loader.load('spectacle_assets/'+name+'.png',()=>{},undefined,()=>{});
   t.wrapS=t.wrapT=T.RepeatWrapping;if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;
   textures[name]=t
  }return textures[name]
 }
 function material(kind,color,opacity=1,map=null){
  const key=[kind,color,opacity,map||''].join('|');if(shared.has(key))return shared.get(key);
  const opts={color:new T.Color(color).convertSRGBToLinear(),transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1};
  if(map)opts.map=map==='glow'?glow:texture(map);
  let m;
  if(kind==='lit')m=new T.MeshPhongMaterial({...opts,shininess:55,specular:0x777777,emissive:opts.color,emissiveIntensity:.13,emissiveMap:opts.map||null});
  else m=new T.MeshBasicMaterial({...opts,...(kind==='light'?{blending:T.NormalBlending,depthWrite:false,transparent:true}:{})});
  shared.set(key,m);return m
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0,own=false){
  if(own)addOwned(geo);const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function group(parent){const g=new T.Group();parent.add(g);return g}
 const sphere=new T.SphereGeometry(1,22,14),rock=new T.IcosahedronGeometry(1,2),tile=new T.PlaneGeometry(1,1);
 const ring=new T.TorusGeometry(1,.028,7,72),cone=new T.CylinderGeometry(1,.06,1,32,1,true);
 const pebble=new T.IcosahedronGeometry(1,0), dummy=new T.Object3D();
 function halo(g,col,x,y,z,size,map=null){
  const m=new T.Sprite(new T.SpriteMaterial({map:map?texture(map):glow,color:new T.Color(col).convertSRGBToLinear(),transparent:true,blending:T.NormalBlending,depthWrite:false,opacity:.48}));
  addOwned(m.material);g.add(m);m.position.set(x,y,z);m.scale.set(size,size,1);return m
 }
 function circle(g,col,r,y,alpha=.7){
  const m=mesh(g,ring,material('light',col,alpha),0,y,0);
  m.rotation.x=Math.PI/2;m.scale.setScalar(r);return m
 }
 function decal(g,p,r,N=64,R=10){
  const pos=[],uv=[],idx=[];
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,d=r*j/R,x=Math.cos(a)*d,z=Math.sin(a)*d;
   pos.push(x,Hs(p.x+x,p.z+z)-p.y+.20,z);uv.push(.5+x/(r*2),.5+z/(r*2));
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return mesh(g,geo,material('light',0xffffff,.85,'event_sigil'),0,0,0,true)
 }
 function sparks(g,count,mat){
  const m=new T.InstancedMesh(pebble,mat,count);m.frustumCulled=false;g.add(m);
  const seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  return {m,seeds}
 }
 function instance(batch,fn){
  for(let i=0;i<batch.seeds.length;i++){
   const s=batch.seeds[i];dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
   fn(dummy,s,i);dummy.updateMatrix();batch.m.setMatrixAt(i,dummy.matrix)
  }batch.m.instanceMatrix.needsUpdate=true
 }
 function light(g,color,x,y,z,power,range){
  const l=new T.PointLight(color,power,range,2);l.position.set(x,y,z);g.add(l);return l
 }
 function pulseRing(g,col,r,y){const m=circle(g,col,r,y,.8);return m}
 const TAU=Math.PI*2, arc=TAU/5;
 const chord=[329.63,392,440,493.88,587.33];
 function bell(n,delay=0,oct=1){
  if(window.mutedFX)return;
  const c=ac();if(!c)return;
  const t=c.currentTime+delay,hz=chord[n]*oct;
  tone(c,'sine',hz,hz,.62,.128,t);tone(c,'sine',hz*2,hz*2,.28,.037,t);tone(c,'triangle',hz,hz,.12,.023,t)
 }
 function badge(parent,text,col,x,y,z,size){
  const cv=document.createElement('canvas');cv.width=cv.height=192;
  const c=cv.getContext('2d');c.beginPath();c.arc(96,96,85,0,TAU);
  c.fillStyle='#09163e';c.fill();c.lineWidth=11;c.strokeStyle='#'+col.toString(16).padStart(6,'0');c.stroke();
  c.fillStyle='#fff';c.font='900 94px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,96,92);
  const tex=addOwned(new T.CanvasTexture(cv));tex.encoding=T.sRGBEncoding;
  const m=new T.Sprite(addOwned(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false})));
  m.position.set(x,y,z);m.scale.set(size,size,1);parent.add(m);return m
 }
 function stash(x,y,z,rare){
  const c=sharedChest();c.g.position.set(x,y,z);c.open=false;c.t=0;c.gold=c.rare=!!rare;c.inScene=false;
  chests.push(c);indexChest(c);burst(x,y+1,z,rare?0xffc132:0x63ffee,13);return c
 }
 function banner(e,title,detail,kind=''){
  const id=title+'|'+detail+kind;if(e.banner===id)return;e.banner=id;
  ui.className='trialBanner '+kind;
  ui.innerHTML='<strong>'+title+'</strong><span>'+detail+'</span>'
 }
 function sector(g,a,b,r0,r1,y,mat){
  const v=[],ix=[];
  for(let j=0;j<=24;j++){
   const t=a+(b-a)*j/24,n=j*2;
   for(const r of [r0,r1])v.push(r*Math.cos(t),y,r*Math.sin(t));
   if(j)ix.push(n-2,n-1,n,n,n-1,n+1)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);
  return mesh(g,geo,mat,0,0,0,true)
 }
 function extend(e){
  const previous=e.tune[e.tune.length-1];
  const i=Math.floor(Math.random()*(previous==null?5:4));
  e.tune.push(i>=previous?i+1:i)
 }
 function disco(g,e){
  e.pads=[];e.tune=[];for(let i=0;i<3;i++)extend(e);
  e.phase='idle';e.index=0;e.round=1;e.timer=0;e.duration=39;
  e.axis=Math.atan2(e.p.z-pl.position.z,e.p.x-pl.position.x);
  let level=e.p.y;
  for(let i=0;i<36;i++)for(const r of [2.6,5,7.1])level=Math.max(level,ground(e.p.x+r*Math.cos(i*TAU/36),e.p.z+r*Math.sin(i*TAU/36)));
  g.position.y=e.level=level+.13;
  mesh(g,new T.CylinderGeometry(7.25,7.48,2.2,64),material('lit',0x1c174a),0,-1.1,0,true);
  circle(g,0xa2eeff,7.25,-.05);circle(g,0xf76dff,1.93,.04);
  sector(g,0,TAU,0,1.9,.028,material('basic',0x222b69));
  const center=badge(g,'♫',0xffcf55,0,1.85,0,1.6);e.sign=center;
  for(let i=0;i<5;i++){
   const a=e.axis+arc*i,x=Math.cos(a),z=Math.sin(a),col=hues[i],l=a-arc*.48,h=a+arc*.48;
   const mat=addOwned(material('basic',col).clone()),base=mat.color.clone();
   const tile=sector(g,l,h,2.1,6.92,.052,mat);
   for(const [u,v] of [[2.06,2.22],[6.8,7.02]])sector(g,l,h,u,v,.076,material('basic',col));
   const note=badge(g,''+(i+1),col,5.75*x,.95,5.75*z,1.46),glow=halo(g,col,4.75*x,.62,4.75*z,5.4);
   e.pads.push({a,tile,mat,base,note,glow,pulse:0});
   for(let j=-2;j<=2;j++){
    const b=a+j*.159;
    const dot=mesh(g,pebble,material('basic',col),7.12*Math.cos(b),.16,7.12*Math.sin(b));dot.scale.set(.115,.19,.115)
   }
  }
  e.spark=sparks(g,55,material('light',0xfff5ae,.88));
  e.cursor=group(g);circle(e.cursor,0xffffff,.54,.19,.95);circle(e.cursor,0xffe462,.72,.17,.72);
  e.cursor.visible=false;
  const shaft=addOwned(new T.CylinderGeometry(1.15,.22,5.3,12,1,true));
  for(const p of e.pads){
   const m=addOwned(material('light',hues[e.pads.indexOf(p)],.19).clone());
   p.beam=mesh(g,shaft,m,6.42*Math.cos(p.a),2.72,6.42*Math.sin(p.a))
  }
 }
 function replay(e,wait){
  e.phase='listen';e.armed=false;e.timer=wait;e.index=0;e.active=-1;e.lastHint=''
 }
 function tap(e,i){
  const p=e.pads[i];p.pulse=1;bell(i);e.active=i;
  burst(e.p.x+Math.cos(p.a)*4.5,e.level+.28,e.p.z+Math.sin(p.a)*4.5,hues[i],8)
 }
 // A sector can only be committed by a real jump followed by a ground contact.
 function jump(){
  const e=current;
  if(e?.kind==='disco'&&e.phase==='play')e.armed=Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z)<8.5
 }
 function land(){
  const e=current;if(e?.kind!=='disco'||!e.armed)return;
  e.armed=false;if(e.phase!=='play')return;
  const p=pl.position,x=p.x-e.p.x,z=p.z-e.p.z,r=Math.hypot(x,z);
  if(Math.abs(p.y-e.level)>.25||r<2.14||r>7.02)return;
  const f=(Math.atan2(z,x)-e.axis)/arc,i=Math.round(f);
  if(Math.abs(f-i)>.45){e.lastHint='Чуть ближе к середине сектора';return}
  const n=(i%5+5)%5;
  if(e.tune[e.index]!==n){
   e.phase='retry';e.timer=1.05;e.pads[n].pulse=.42;bell(0,0,.5);return
  }
  tap(e,n);e.index++;e.lastHint='';
  if(e.index!==e.tune.length)return;
  e.phase=e.round===4?'win':'bonus';e.timer=e.round===4?5:2.2;
  const count=e.round===4?4:e.round;
  for(let j=0;j<count;j++){
   const a=e.axis+(e.round*2.5+j)*TAU/10,r=9.8+(j%2)*1.2;
   for(let k=0;k<32;k++){
    const b=a+.2*k,x=e.p.x+Math.cos(b)*r,z=e.p.z+Math.sin(b)*r,y=ground(x,z);
    if(y<.5||botPointBlocked(x,z,y)||nearChests(x,z,3).some(c=>c.g.position.distanceToSquared(new V(x,y,z))<6))continue;
    stash(x,y,z,e.round>=3);break
   }
  }
  [0,2,4].forEach((n,j)=>bell(n,.14*j,1.5));
  if(e.phase==='win'){
   e.duration=e.age+5;
   for(const p of e.pads)burst(e.p.x+6*Math.cos(p.a),e.level+2.6,e.p.z+6*Math.sin(p.a),hues[e.pads.indexOf(p)],15)
  }
 }
 function danceTick(e,dt,distance){
  const t=e.age;const inside=distance<7.32&&Math.abs(pl.position.y-e.level)<3;
  if(e.phase==='idle'&&inside){replay(e,.68);e.duration=t+120;toast.hidden=true}
  if(!inside&&distance>11&&e.phase!=='idle'&&e.phase!=='win'&&e.phase!=='bonus'){
   e.phase='idle';e.armed=false;e.duration=Math.min(e.duration,t+21)
  }
  if(e.phase==='idle'){
   banner(e,'Диско-арена · '+Math.round(distance)+' м','Войди в круг и запомни мелодию')
  }else{
   e.timer-=dt;
   if(e.timer<=0){
    if(e.phase==='bonus'){e.round++;extend(e);replay(e,.65)}
    else if(e.phase==='retry')replay(e,.3);
    else if(e.phase==='listen'){
     if(e.index<e.tune.length){tap(e,e.tune[e.index++]);e.timer=.82-.04*e.round}
     else{e.phase='play';e.index=0;e.active=-1}
    }
   }
   const tune=e.tune.map((i,j)=>j<e.index?'<b style="--note:#'+hues[i].toString(16).padStart(6,'0')+'">'+(i+1)+'</b>':'<b>•</b>').join('');
   const subtitle=e.phase==='retry'?'Послушай ещё раз':e.phase==='bonus'?'Есть! Сундуки за кругом':e.phase==='win'?'Финал! Забирай сокровища':e.phase==='listen'?'Запомни ноты':e.lastHint||'Повтори прыжками';
   banner(e,subtitle+' · '+e.round+'/4',e.phase==='retry'||e.phase==='win'||e.phase==='bonus'?'Награды остаются на карте':tune,'music')
  }
  e.cursor.visible=false;
  if(inside&&e.phase==='play'){
   const x=pl.position.x-e.p.x,z=pl.position.z-e.p.z,a=(Math.atan2(z,x)-e.axis)/arc;
   e.cursor.visible=distance>=2.14&&distance<=7.02&&Math.abs(a-Math.round(a))<=.45;
   e.cursor.position.set(x,0,z)
  }
  e.sign.visible=e.phase==='idle';e.sign.position.y=2+.2*Math.sin(t*3);
  for(const [i,p] of e.pads.entries()){
   p.pulse=Math.max(0,p.pulse-dt*1.65);
   const f=e.phase==='win'?.7+.3*Math.cos(t*9+i):smooth(p.pulse*1.45);
   p.mat.color.copy(p.base).multiplyScalar(.43+f*.6).lerp(V0Color,f*.48);
   p.tile.position.y=.035*f;
   p.beam.visible=f>.01;p.beam.material.opacity=.26*f;
   p.beam.scale.y=.36+.64*f;p.beam.position.y=2.65*p.beam.scale.y+.15;
   p.note.position.y=.96+f*.78+.08*Math.sin(3*t+i);p.note.scale.x=p.note.scale.y=1.48+.75*f;
   p.glow.material.opacity=.12+f*.8
  }
  instance(e.spark,(o,s)=>{
   const a=s[0]*TAU+t*.4,h=(s[1]+t*.39)%1,r=7.25-.62*h;
   o.position.set(r*Math.cos(a),.24+h*(e.phase==='win'?6:1.5),r*Math.sin(a));o.scale.setScalar((1-h)*.115)
  })
 }
 const V0Color=new T.Color(0xffffff);

 // Open-ended funnel. Twisted bands narrow and fade out before their tips.
 function stream(g,j){
  const v=[],colors=[],ix=[];
  for(let i=0;i<=80;i++){
   const f=i/80,a=f*TAU*(1.25+.12*(j%4))+j*2.4,r=1.45+12*f*f+j%3*.57;
   const width=(.42+f*2.3)*Math.sin(Math.PI*f)**.45;
   for(const s of [-1,1]){
    v.push(Math.cos(a)*(r+s*width*.44),f*(46+(j%3)*4)+s*width,Math.sin(a)*(r+s*width*.44));
    colors.push(.5+.4*f,.68+.3*f,1)
   }
   const k=i*2;if(i)ix.push(k-2,k-1,k,k-1,k+1,k)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(ix);
  const mat=addOwned(new T.MeshBasicMaterial({color:j%2?0x70cbff:0xdeeaff,vertexColors:true,transparent:true,opacity:j%3?.44:.72,side:T.DoubleSide,depthWrite:false}));
  return mesh(g,geo,mat,0,0,0,true)
 }
 function tornado(g,e){
  e.phase='draw';e.duration=43;e.swirl=group(g);e.bands=[];
  for(let i=0;i<10;i++)e.bands.push(stream(e.swirl,i));
  e.grit=sparks(e.swirl,110,material('lit',0x677bb4));
  e.spray=sparks(e.swirl,65,material('light',0xa6fbff,.86));
  halo(e.swirl,0x6df6ff,0,3,0,13);halo(e.swirl,0x4e88ff,0,18,0,21);
  e.axis=0;e.rings=[];e.passed=0;e.last=pl.position.clone()
 }
 function launch(e){
  e.phase='lift';e.duration=e.age+38;e.launchTime=e.age;e.liftFrom=pl.position.clone();diveAge=99;
  if(glide)closeGlide();
  skyd=1;vy=62;glideFolded=true;fallPoseBlend=0;hvx=hvz=windX=windZ=0;
  const zone=Battle.nextZone,dx=zone.x-e.p.x,dz=zone.z-e.p.z;
  e.axis=Math.hypot(dx,dz)>26?Math.atan2(dx,dz):yaw+Math.PI;
  const fx=Math.sin(e.axis),fz=Math.cos(e.axis);
  e.fx=fx;e.fz=fz;e.top=Math.max(e.p.y+102,116);
  const gap=clamp((Math.hypot(dx,dz)+.62*zone.r-48)/8,25,38);
  for(let i=0;i<8;i++){
   const along=gap*(i+1),offset=[0,5,11,5,-6,-11,-6,0][i]*(gap/38);
   const pos=new V(e.p.x+along*fx+offset*fz,0,e.p.z+along*fz-offset*fx);
   pos.x=clamp(pos.x,-1160,1160);pos.z=clamp(pos.z,-766,766);
   const drop=along*.096;
   e.top=Math.max(e.top,ground(pos.x,pos.z)+drop+32);
   e.rings.push({pos,drop})
  }
  e.finish=e.rings[7].pos.clone().add(new V(45*fx,0,45*fz));
  e.top=Math.max(e.top,ground(e.finish.x,e.finish.z)+e.rings[7].drop+45);
  e.finish.y=e.top-e.rings[7].drop-10;
  e.gates=group(e.g);
  for(const [i,r] of e.rings.entries()){
   r.pos.y=e.top-r.drop+1;
   r.g=group(e.gates);r.g.position.copy(r.pos).sub(e.p);r.g.rotation.y=e.axis;
   const rim=mesh(r.g,ring,material('light',0x45dfff,.82));rim.scale.setScalar(9.25);r.rim=rim;
   const haloRing=mesh(r.g,ring,material('light',0x47e5ff,.26));haloRing.scale.setScalar(9.85);
   const core=mesh(r.g,ring,material('basic',0xfff8bf));core.scale.setScalar(8.68);
   r.mark=badge(r.g,''+(i+1),0xffd452,0,11,0,3.95);
   r.ticks=group(r.g);
   for(let j=0;j<8;j++){
    const a=j*TAU/8,m=mesh(r.ticks,pebble,material('basic',j%2?0xffffff:0xffe84e),9.58*Math.cos(a),9.58*Math.sin(a),0);
    m.scale.set(.97,.46,.47);m.rotation.z=a
   }
  }
  e.gates.visible=false;
  SoundSlots.once('launch_pad',.75);toast.hidden=true;
  burst(pl.position.x,pl.position.y+1,pl.position.z,0x54ebff,28)
 }
 function deploy(e){
  const q=pl.position;
  q.set(e.p.x,e.top,e.p.z);vy=-2.5;skyd=0;glideFolded=false;yaw=Math.atan2(-e.fx,-e.fz);pitch=.17;
  if(glide)closeGlide();openGlide();
  Object.assign(GlideFlight.current,{speed:26,x:e.fx,z:e.fz,view:e.axis,vertical:-2.7,vx:26*e.fx,vz:26*e.fz});
  e.phase='race';e.start=e.age;e.last.copy(q);e.duration=e.age+30;e.gates.visible=true;stopVoice();bell(4);
 }
 // Islands outlive the trial. Their resources are freed on the next match reset.
 const islands=[];
 function buildIsland(e){
  const p=e.finish,g=new T.Group(),slabs=[],water=[],trees=group(g);sc.add(g);g.position.copy(p);
  const island={g,p,slabs,trees,water,obstacles:[],age:0,ready:false,geo:[]};islands.push(island);
  function shape(geo){island.geo.push(geo);return geo}
  const drum=shape(new T.CylinderGeometry(15,13,2.4,48)),top=mesh(g,drum,material('lit',0x75c960),0,-1.2,0);
  island.top=top;
  const platform=shape(new T.CylinderGeometry(12,15,4,32));
  mesh(g,platform,material('lit',0x995637),0,-3.6,0);
  for(let i=0;i<19;i++){
   const a=i*2.4,h=4+i%6,r=i?11:0,chunk=mesh(g,pebble,material('lit',[0x594284,0xad705c,0x775489][i%3]),r*Math.cos(a),-4-h*.33,r*Math.sin(a));
   chunk.scale.set(5.5,h,5.5);chunk.rotation.y=a;slabs.push({chunk,y:chunk.position.y})
  }
  const unit=shape(new T.BoxGeometry(1,1,1)),stem=shape(new T.CylinderGeometry(.22,.42,4,8));
  for(let i=0;i<4;i++){
   const a=e.axis+(i<2?1:-1)*(1.07+i%2*.93),x=11*Math.sin(a),z=11*Math.cos(a);
   mesh(trees,stem,material('lit',0xb66135),x,2,z);
   island.obstacles.push([x+p.x,z+p.z,.71,4]);
   for(let j=0;j<7;j++){
    const b=j*TAU/7,leaf=mesh(trees,pebble,material('lit',j%2?0x30d992:0x138c64),x+1.3*Math.sin(b),4.24+(j%2)*.31,z+1.3*Math.cos(b));
    leaf.rotation.set(.26*Math.sin(j),b,0);leaf.scale.set(.79,.31,2)
   }
   const stream=mesh(g,unit,material('light',0x62efff,.69),15*Math.sin(a),-7,15*Math.cos(a));stream.rotation.y=a;water.push(stream)
  }
  const arch=group(trees);arch.rotation.y=e.axis;
  for(const x of [-4,4]){
   island.obstacles.push([p.x+x*e.fz+7*e.fx,p.z-x*e.fx+7*e.fz,1.05,5.2]);
   mesh(arch,unit,material('lit',0xffcb75),x,2.6,7).scale.set(1.3,5.2,1.3);
   for(const h of [.55,4.6])mesh(arch,unit,material('lit',0x168896),x,h,7).scale.set(1.74,.64,1.75)
  }
  mesh(arch,unit,material('lit',0xe08141),0,5.55,7).scale.set(11,1,2);
  mesh(arch,pebble,material('basic',0x66fff1),0,6.4,7).scale.set(1.28,1.64,1.28);
  const pad=group(arch);pad.position.z=10;
  circle(pad,0xffd847,1.78,.19);circle(pad,0x6ffcff,1.3,.2);
  mesh(pad,shape(new T.CylinderGeometry(1.7,1.8,.19,24)),material('lit',0x086a97),0,.09,0);
  island.pad=[p.x+10*e.fx,p.z+10*e.fz,p.y,37];island.axis=e.axis;
  islandTick(0)
 }
 function islandTick(dt){
  for(const s of islands){
   const {p,g,water,slabs,trees}=s,t=s.age+=dt;
   if(t<2){
    g.position.y=p.y-14*(1-smooth(t/1.16));s.top.scale.setScalar(.005+.995*smooth((t-.23)/.82));
    slabs.forEach(({chunk,y},i)=>chunk.position.y=y-15*(1-smooth((t-i*.024)/.68)));
    trees.scale.setScalar(.001+.999*smooth((t-.65)/.64))
   }
   water.forEach((m,i)=>{const h=13+2*Math.sin(i+t*4);m.scale.set(1.64+.3*Math.sin(i+t*5),h,.6);m.position.y=-h*.5-.38});
   if(!s.ready&&t>=1.22){
    s.ready=true;PADS.push(s.pad);
    for(let j=0;j<5;j++){
     const a=s.axis+(j-2)*.84;stash(p.x+6*Math.sin(a),p.y,p.z+6*Math.cos(a),true)
    }
    burst(p.x,p.y+3,p.z,0xffd044,28)
   }
  }
 }
 function resetIslands(){
  for(const s of islands){sc.remove(s.g);s.geo.forEach(g=>g.dispose());const i=PADS.indexOf(s.pad);if(i>=0)PADS.splice(i,1)}
  islands.length=0
 }
 function islandContact(q){
  for(const s of islands){
   const y=q.y-s.p.y;if(!s.ready||y<-.6||y>5.3)continue;
   for(const [x,z,r,h] of s.obstacles){
    const dx=q.x-x,dz=q.z-z,d=dx*dx+dz*dz;
    if(y>=h||d>=r*r)continue;
    const f=r/Math.sqrt(d||1);q.x=x+(d?dx*f:r);q.z=z+dz*f
   }
  }
 }
 function trialFloor(x,z,py,h){
  const e=current;
  if(e?.kind==='disco'&&e.level!=null){
   const d=Math.hypot(x-e.p.x,z-e.p.z);
   if(d<=7.26)h=Math.max(h,e.level);
   else if(d<9.2)h+=(Math.max(h,e.level)-h)*smooth((9.2-d)/1.94)
  }
  for(const s of islands)if(s.ready&&py>=s.p.y-.72&&(x-s.p.x)**2+(z-s.p.z)**2<225)h=Math.max(h,s.p.y);
  return h
 }

 function vortexTick(e,dt,distance){
  const q=pl.position,t=e.age;
  e.swirl.visible=e.phase==='draw'||e.phase==='lift';
  if(e.swirl.visible){
   for(let i=0;i<e.bands.length;i++)e.bands[i].rotation.y=-t*(2.7+.12*i);
   for(const b of [e.grit,e.spray])instance(b,(o,s)=>{
    const h=(s[0]+t*(.14+.15*s[2]))%1,a=s[1]*TAU-t*(3+s[3]),r=1.7+12*h*h+3*s[2];
    o.position.set(Math.cos(a)*r,50*h,Math.sin(a)*r);o.rotation.set(a,a*2,h*3);
    const u=(.12+s[3]*.31)*Math.sin(h*Math.PI);o.scale.set(u,u*.5,b===e.grit?u:u*4)
   })
  }
  if(e.phase==='draw'){
   banner(e,'Торнадо · '+Math.round(distance)+' м','Войди в воронку, чтобы взлететь');
   if(!riding&&!Pilot.active&&!Travel.mount&&!zip&&!inCan){
    if(glide&&distance<30&&q.y<e.p.y+37){
     const f=(1-distance/30)*dt*2.6;
     q.x+=(e.p.x-q.x)*f;q.z+=(e.p.z-q.z)*f
    }
    if(distance<7&&q.y<e.p.y+24)launch(e)
   }
  }else if(e.phase==='lift'){
   banner(e,'Взлетаем!','Дельтаплан раскроется сам');
   if(glide)closeGlide();skyd=1;glideFolded=true;
   const u=clamp((t-e.launchTime)/1.84),a=u*8,drift=2.5*Math.sin(u*Math.PI);
   const pull=smooth(u*3);
   q.x=e.liftFrom.x+(e.p.x-e.liftFrom.x)*pull+drift*Math.sin(a);q.z=e.liftFrom.z+(e.p.z-e.liftFrom.z)*pull+drift*Math.cos(a);
   q.y=e.liftFrom.y+(e.top-e.liftFrom.y)*(1-(1-u)**1.34);vy=52*(1-u);hvx=hvz=0;
   const delta=Math.atan2(-e.fx,-e.fz)-yaw;
   yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*5);pitch+=(.17-pitch)*Math.min(1,dt*4);
   if(u>=1)deploy(e)
  }else if(e.phase==='race'){
   const r=e.rings[e.passed],fly=GlideFlight.current;
   for(let j=e.passed;j<8;j++){
    const gate=e.rings[j];gate.ticks.rotation.z=t*(j%2?1:-1);gate.mark.visible=j===e.passed;
    gate.rim.material=material('light',j===e.passed?0xffcf38:0x45dfff,.82);
    gate.g.scale.setScalar((j===e.passed?1+.026*Math.sin(t*6):1)*(.01+.99*smooth((t-e.start-.042*j)/.3)))
   }
   const dx=r.pos.x-q.x,dz=r.pos.z-q.z,d=Math.hypot(dx,dz);
   const remaining=Math.max(0,Math.ceil(30-(t-e.start)));
   const angle=Math.atan2(dx,dz)-Math.atan2(-Math.sin(yaw),-Math.cos(yaw));
   const hint=Math.cos(angle)<.55?(Math.sin(angle)>0?'← Поверни влево':'Поверни вправо →'):'W — разгон • A / D — поворот';
   banner(e,remaining+' с　◆　Кольца '+e.passed+'/8',glide?hint:'Раскрой дельтаплан!',remaining<6?'urgent':'race');
   if(fly&&glide){
    // Small vertical lift in the wind lane, with horizontal steering left to the player.
    if(d<52&&Math.cos(angle)>.35){
     const dy=r.pos.y-1-q.y;
     fly.vertical+=(clamp(dy*Math.max(14,fly.speed)/Math.max(7,d),-6.5,6)-fly.vertical)*(1-Math.exp(-dt*8))
    }
    // Intersect the swept flight segment with the gate plane, including reverse passes.
    const prev=(e.last.x-r.pos.x)*e.fx+(e.last.z-r.pos.z)*e.fz,now=-dx*e.fx-dz*e.fz;
    if(prev*now<=0||Math.abs(now)<1.3){
     const v=V1.copy(e.last).lerp(q,clamp(prev/(prev-now||1))).sub(r.pos);v.y+=1;
     if(v.lengthSq()<9.25**2){
      r.g.visible=false;e.passed++;bell((e.passed-1)%5,0,e.passed>5?1.5:1);
      fly.speed=Math.min(42,fly.speed+4);
      burst(q.x,q.y+1,q.z,0x8dffff,18);
      if(e.passed===8){
       buildIsland(e);e.phase='won';e.duration=t+7;e.won=t;
       [0,2,4].forEach((n,i)=>bell(n,i*.14,2));
       banner(e,'8 из 8!','Остров сокровищ прямо по курсу')
      }
     }
    }
   }
   e.last.copy(q);
   if(e.phase==='race'&&remaining===0){e.phase='lost';e.duration=t+3;e.gates.visible=false;banner(e,'Время вышло','Кольца пройдены · '+e.passed+'/8')}
  }else if(e.phase==='won'){
   const fly=GlideFlight.current;
   if(fly&&t-e.won<4&&q.y>e.finish.y&&Math.hypot(q.x-e.finish.x,q.z-e.finish.z)<54){
    const dx=e.finish.x-q.x,dz=e.finish.z-q.z,d=Math.hypot(dx,dz);
    if(d>1&&!(k.KeyA||k.KeyD||k.KeyS||k.ArrowLeft||k.ArrowRight)){
     const a=Math.atan2(fly.x,fly.z),b=Math.atan2(dx,dz)-a,c=a+Math.atan2(Math.sin(b),Math.cos(b))*Math.min(1,dt*5);
     fly.x=Math.sin(c);fly.z=Math.cos(c)
    }
    fly.speed=Math.min(fly.speed,clamp(d*.96,1,24));fly.vertical=-3.8
   }
  }
 }

 function meteor(g,e){
  decal(g,e.p,17);
  const body=group(g);mesh(body,rock,material('lit',0xffbe75,1,'meteor_stone')).scale.set(2.7,3.1,2.4);
  halo(body,0xff792c,0,0,0,10);
  const flames=[];
  for(let i=0;i<28;i++){
   const m=halo(g,i%3?0xff6428:0xffdf8a,0,0,0,4,'fire_vapor');flames.push(m)
  }
  const smoke=halo(g,0xffcb64,0,0,0,14);
  const rings=[pulseRing(g,0xffb83e,1,.36),pulseRing(g,0xff723b,1,.38)];
  const lamp=light(g,0xff742e,0,4,0,160,65);
  const ejecta=group(g);ejecta.visible=false;
  for(let i=0;i<20;i++){
   const a=i*2.4,r=3+(i%5)*1.25,m=mesh(ejecta,rock,material('lit',0xb36845,1,'meteor_stone'),Math.cos(a)*r,.35,Math.sin(a)*r);
   m.scale.set(.35+(i%3)*.23,.22+(i%4)*.13,.45+(i%2)*.28);m.rotation.y=a
  }
  Object.assign(e,{body,flames,smoke,rings,lamp,ejecta,pts:sparks(g,240,material('light',0xffac55,.95))})
 }
 function beamLink(g,mat,a,b,r){
  const d=new V().subVectors(b,a),m=mesh(g,new T.CylinderGeometry(1,1,1,8),mat,0,0,0,true);
  m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,d.length(),r);
  m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return m
 }
 function supply(g,e){
  decal(g,e.p,11);const fall=group(g),canopy=group(fall);canopy.position.y=9;
  const palette=[0xf15182,0xffca63,0x51dfe9,0xffe9b0];
  for(let j=0;j<12;j++){
   const geo=new T.SphereGeometry(5,5,12,j*Math.PI/6,Math.PI/6,0,Math.PI/2);
   mesh(canopy,geo,material('lit',palette[j%4]),0,0,0,true).scale.y=.6
  }
  circle(canopy,0xffdb88,5,0,.85);
  const cord=material('lit',0xeac98c);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   beamLink(fall,cord,new V(Math.cos(a)*4.8,9,Math.sin(a)*4.8),new V(Math.cos(a)*1.15,2,Math.sin(a)*1.15),.045)
  }
  const body=group(fall);mesh(body,new T.BoxGeometry(2.8,2.1,2.8),material('lit',0x275884),0,1.15,0,true);
  for(const x of [-1,1])for(const z of [-1,1]){
   mesh(body,new T.BoxGeometry(.20,2.25,.20),material('lit',0xffbf54),x*1.34,1.15,z*1.34,true)
  }
  for(const y of [.25,2.12])mesh(body,new T.BoxGeometry(2.95,.16,2.95),material('lit',0xe6b451),0,y,0,true);
  mesh(body,new T.OctahedronGeometry(.62),material('lit',0x66fff1),0,1.2,1.5,true);
  const beacon=halo(g,0x62ecff,0,2,0,7);
  const column=mesh(g,cone,material('light',0x63deff,.16),0,13,0);column.scale.set(2,24,2);
  Object.assign(e,{fall,canopy,beacon,rings:[pulseRing(g,0xffdb72,4,.28)]})
 }
 function rift(g,e){
  decal(g,e.p,13);
  const gate=group(g);gate.position.y=6;
  const inner=mesh(gate,new T.TorusGeometry(4.6,.16,9,64),material('light',0x80f9ff,.9),0,0,0,true);
  const outer=mesh(gate,new T.TorusGeometry(5.35,.32,8,64),material('lit',0x8246d3,1,'prism_foil'),0,0,0,true);
  const portal=mesh(gate,new T.CircleGeometry(4.5,64),material('light',0xb68aff,.38,'event_sigil'),0,0,0,true);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),material('lit',0x86edff),52);
  gate.add(shards);addOwned(shards.geometry);
  const pts=sparks(g,160,material('light',0xb899ff,.8));
  halo(gate,0x995dff,0,0,-.6,15);
  Object.assign(e,{gate,inner,outer,portal,shards,pts,lastLift:-10})
 }
 function crab(g,e){
  const actor=group(g),body=group(actor);
  const shell=material('lit',0xf37255,1,'meteor_stone'),dark=material('lit',0x6a3344),gold=material('lit',0xffbb66);
  mesh(body,sphere,shell,0,3,0).scale.set(4.3,2.3,3.2);
  mesh(body,sphere,dark,0,2.3,0).scale.set(4.1,1.3,3.0);
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7;
   const plate=mesh(body,rock,material('lit',j%2?0xf79b69:0xd96349),Math.sin(a)*2.35,4.45,Math.cos(a)*1.75);
   plate.scale.set(1.05,.65,1.15);plate.rotation.y=a
  }
  const legs=[];
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const leg=group(actor);leg.position.set(side*2.5,2.5,-2.1+j*1.35);
   beamLink(leg,dark,new V(0,0,0),new V(side*2.6,-.05,(j-1.5)*.48),.32);
   beamLink(leg,shell,new V(side*2.6,-.05,(j-1.5)*.48),new V(side*3.5,-2.4,(j-1.5)*.7),.25);
   const tip=mesh(leg,pebble,gold,side*3.5,-2.35,(j-1.5)*.7);tip.scale.setScalar(.35);legs.push(leg)
  }
  const claws=[];
  for(const side of [-1,1]){
   beamLink(body,dark,new V(side*1.7,4.2,1.8),new V(side*1.8,5.6,2.3),.22);
   const eye=mesh(body,sphere,material('light',0x88fff3,.95),side*1.8,5.7,2.4);eye.scale.setScalar(.48);
   const claw=group(actor);claw.position.set(side*3.2,2.6,2.2);
   beamLink(claw,dark,new V(0,0,0),new V(side*1.9,.15,2.1),.44);
   const palm=mesh(claw,rock,shell,side*2,.25,2.3);palm.scale.set(1.3,1.15,1.5);
   for(const s of [-1,1]){
    const path=new T.CatmullRomCurve3([new V(side*2+s*.56,.35,2.8),new V(side*2+s*1.0,.45,3.8),new V(side*2+s*.22,.45,4.8)]);
    mesh(claw,new T.TubeGeometry(path,12,.34,7),gold,0,0,0,true)
   }claws.push(claw)
  }
  const lamp=light(actor,0xff7050,0,4,0,65,27);
  Object.assign(e,{actor,body,legs,claws,lamp,lastPush:-10})
 }
 function ice(g,e){
  decal(g,e.p,15);
  const pos=[],uv=[],idx=[],N=48,R=7;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,r=(13+Math.sin(a*7)*.9)*j/R,x=Math.cos(a)*r,z=Math.sin(a)*r;
   pos.push(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.24,z);uv.push(.5+x/28,.5+z/28);
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  mesh(g,geo,material('lit',0x8de3ff,.68,'cyclone_cloud'),0,0,0,true);
  const crystals=new T.InstancedMesh(rock,material('lit',0x9deaff),45);g.add(crystals);
  for(let i=0;i<45;i++){
   const a=i*2.39996,r=10+(i%5)*.82,x=Math.cos(a)*r,z=Math.sin(a)*r;
   dummy.position.set(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.5,z);
   dummy.rotation.set(Math.sin(a)*.24,a,Math.cos(a)*.24);dummy.scale.set(.22+(i%3)*.13,.65+(i%5)*.45,.22+(i%3)*.13);
   dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix)
  }crystals.instanceMatrix.needsUpdate=true;
  Object.assign(e,{pts:sparks(g,170,material('light',0xd9f9ff,.9))})
 }
 function ground(x,z){
  const y=Hs(x,z);return Number.isFinite(y)?y:0
 }
 function arenaSite(x,y,z){
  if(nearChests(x,z,8).some(c=>Math.hypot(c.g.position.x-x,c.g.position.z-z)<8))return false;
  for(const c of FrontierWorld.circleNear(x,z))if(c.hi>y&&c.lo<y+2&&Math.hypot(x-c[0],z-c[1])<7.4+c[2])return false;
  for(const q of FrontierWorld.boxNear(x,z))if(y+2>q[7]&&q[8]>y+.1&&x>q[0]-7&&x<q[1]+7&&z>q[2]-7&&z<q[3]+7)return false;
  for(let j=0;j<12;j++){
   const a=j*TAU/12,u=x+Math.cos(a)*7,v=z+Math.sin(a)*7,h=ground(u,v);
   if(Math.abs(h-y)>1.22||botPointBlocked(u,v,h))return false
  }
  return true
 }
 function choose(kind){
  const p=pl.position;cam.getWorldDirection(V0);V0.y=0;V0.normalize();
  for(let i=0;i<80;i++){
   const ang=(i===0?0:rnd(-1.25,1.25)),dx=V0.x*Math.cos(ang)-V0.z*Math.sin(ang),dz=V0.x*Math.sin(ang)+V0.z*Math.cos(ang);
   const d=rnd(25,55),x=p.x+dx*d,z=p.z+dz*d,y=ground(x,z);
   if(y<1||Math.abs(y-H(x,z))>1.4||botPointBlocked(x,z,y)||Battle.outside(x,z,12))continue;
   if([ground(x+5,z),ground(x-5,z),ground(x,z+5),ground(x,z-5)].some(h=>Math.abs(h-y)>3))continue;
   if(kind==='disco'&&!arenaSite(x,y,z))continue;
   return new V(x,y,z)
  }
  if(kind==='disco')return null;
  const x=p.x+V0.x*18,z=p.z+V0.z*18,y=ground(x,z);
  return y>0?new V(x,y,z):null
 }
 function stopVoice(){if(voice){voice.pause();voice.removeAttribute('src');voice.load();voice=null}voiceBusy=voiceBlocked=false}
 function audioTick(){
  if(!voice)return;
  if(window.mutedFX){stopVoice();return}
  if(document.hidden||paused||Battle.ended||Battle.watching){if(!voice.paused)voice.pause();return}
  if(voice.paused&&!voice.ended&&!voiceBusy&&!voiceBlocked){
   const a=voice;voiceBusy=true;
   a.play().catch(e=>{if(voice===a)voiceBlocked=true}).finally(()=>{if(voice===a)voiceBusy=false})
  }
 }
 document.addEventListener('visibilitychange',audioTick);
 for(const name of ['pointerdown','keydown'])document.addEventListener(name,e=>{
  if(e.isTrusted&&voiceBlocked){voiceBlocked=false;audioTick()}
 },true);
 function playVoice(kind){
  stopVoice();if(window.mutedFX)return;
  voice=new Audio('spectacle_assets/event_'+kind+'.wav');voice.volume=.32;voice.loop=!['meteor','supply'].includes(kind);audioTick()
 }
 function clear(){
  stopVoice();if(ui)ui.className="";root.clear();for(const o of owned)o.dispose();owned.clear();current=null;windX=windZ=0;
  if(dancing){pl.rotation.z=0;dancing=false}if(ui)ui.hidden=true;if(toast)toast.hidden=true
 }
 function reset(){clear();resetIslands();serial=0;iceX=iceZ=0;clock=0;next=7;sequence=0;if(!root.parent)sc.add(root)}
 function callout(title,detail="СОБЫТИЕ НА ОСТРОВЕ"){
  if(!toast){toast=document.createElement('div');toast.id='spectacleToast';document.body.append(toast)}
  toast.innerHTML='<small>'+detail+'</small><strong>'+title+'</strong>';
  toast.hidden=false;toast.classList.remove('arrive');void toast.offsetWidth;toast.classList.add('arrive');toastUntil=clock+4
 }
 function say(kind){callout(names[kind])}
 function trigger(kind,p=null,force=false){
  if(!names[kind]||gameMode!=='competition'||(!force&&current))return false;
  if(current?.phase&&!['idle','draw','lost'].includes(current.phase))return false;
  if(kind==='disco'&&p&&!arenaSite(p.x,p.y,p.z))p=null;
  p=p?.clone()||choose(kind);if(!p)return false;
  clear();if(!root.parent)sc.add(root);
  const g=group(root);g.position.copy(p);
  const e={id:++serial,kind,p,g,age:0,duration:kind==='tornado'?32:kind==='disco'?28:kind==='crab'?30:23,hit:false};
  current=e;({disco,tornado,meteor,supply,rift,crab,ice})[kind](g,e);say(kind);if(kind!=='disco')playVoice(kind);
  if(!ui){ui=document.createElement('div');ui.id='spectacleStatus';document.body.append(ui)}
  ui.hidden=false;return true
 }
 function reward(p){
  for(let i=0;i<2;i++){
   const x=p.x+(i?3:-3),z=p.z+2,y=ground(x,z);
   if(botPointBlocked(x,z,y))continue;
   const c=sharedChest();c.g.position.set(x,y,z);c.open=false;c.t=0;c.rare=true;c.gold=true;c.inScene=false;
   chests.push(c);indexChest(c)
  }
 }
 function tick(dt){
  if(gameMode!=='competition'||paused||Battle.ended||Battle.watching)return;
  islandTick(dt);
  if(!current&&(riding||skyd||glide||Pilot.active||Travel.mount))return;
  clock+=dt;
  if(toast&&clock>toastUntil)toast.hidden=true;
  if(!current&&clock>=next&&Battle.zone.r>150){
   const order=['disco','tornado','meteor','supply','rift','crab','ice'];
   if(trigger(order[sequence%order.length])){sequence++;next=clock+32+Math.random()*5}
   else {sequence++;next=clock+2}
  }
  const e=current;if(!e)return;
  e.age+=dt;const t=e.age,g=e.g,p=e.p;
  if(window.mutedFX&&voice)stopVoice();
  const distance=Math.hypot(pl.position.x-p.x,pl.position.z-p.z);
  if(voice)voice.volume=.32*Math.max(0,1-distance/180);
  if(ui&&e.kind!=='disco'&&e.kind!=='tornado')ui.textContent='◆  '+names[e.kind]+'  ·  '+Math.round(distance)+' м  ·  '+Math.ceil(e.duration-t)+' с';
  if(e.kind==='disco'){
   danceTick(e,dt,distance)
  }else if(e.kind==='tornado'){
   vortexTick(e,dt,distance)
  }else if(e.kind==='ice'){
   instance(e.pts,(o,s)=>{const a=s[0]*Math.PI*2+t*.2,r=2+s[1]*15;
    o.position.set(Math.cos(a)*r,((s[2]*10+t*(.5+s[3]))%10)+.4,Math.sin(a)*r);
    o.scale.setScalar(.035+s[3]*.06);o.rotation.y=a});
  }else if(e.kind==='supply'){
   const f=smooth(t/8);e.fall.position.set(Math.sin(t*1.4)*(1-f)*2,65*(1-f),Math.cos(t*1.1)*(1-f)*2);
   e.fall.rotation.y=t*.15;e.canopy.visible=f<1;e.beacon.visible=f>=1;
   e.rings[0].scale.setScalar(4+Math.sin(t*3)*.35);
   if(f>=1&&!e.hit){e.hit=true;reward(p);say('supply')}
  }else if(e.kind==='rift'){
   e.gate.rotation.y=Math.sin(t*.6)*.35;e.inner.rotation.z=t*.7;e.outer.rotation.z=-t*.45;e.portal.rotation.z=t*.4;
   for(let i=0;i<52;i++){
    const a=i*2.39996+t*(.5+(i%3)*.1),r=5.6+(i%5)*.22;
    dummy.position.set(Math.cos(a)*r,Math.sin(a)*r,Math.sin(a*2+t)*.7);
    dummy.rotation.set(a,t,a*.5);dummy.scale.set(.11,.38,.11);dummy.updateMatrix();e.shards.setMatrixAt(i,dummy.matrix)
   }e.shards.instanceMatrix.needsUpdate=true;
   instance(e.pts,(o,s)=>{const a=s[0]*Math.PI*2+t*1.7,f=(s[1]+t*.3)%1,r=3+f*5;
    o.position.set(Math.cos(a)*r,1+f*12,Math.sin(a)*r);o.scale.setScalar(.04+s[2]*.09)});
   if(distance<4&&t-e.lastLift>4&&!riding&&!Pilot.active&&!Travel.mount){
    vy=Math.max(vy,22);skyd=1;e.lastLift=t
   }
  }else if(e.kind==='crab'){
   const a=t*.22,x=Math.sin(a)*10,z=Math.cos(a)*8;
   e.actor.position.set(x,ground(p.x+x,p.z+z)-p.y,z);e.actor.rotation.y=a+Math.PI/2;
   e.body.position.y=Math.sin(t*3.8)*.16;
   e.legs.forEach((leg,i)=>{leg.rotation.z=Math.sin(t*5+i*Math.PI*.7)*.16});
   e.claws.forEach((c,i)=>{c.rotation.x=Math.sin(t*2.8+i)*.22});
   const q=pl.position,dx=q.x-(p.x+x),dz=q.z-(p.z+z),d=Math.hypot(dx,dz);
   if(d<5&&d>.1&&t-e.lastPush>1){hvx+=dx/d*7;hvz+=dz/d*7;vy=Math.max(vy,4);e.lastPush=t}
  }else if(e.kind==='meteor'){
   const f=clamp(t/5),u=1-smooth(f),x=65*u,y=88*u+3,z=-28*u;
   if(!e.hit){
    e.body.position.set(x,y,z);e.body.rotation.set(t*1.8,t*1.1,0);
    e.flames.forEach((m,i)=>{const k=(i+1)/28;
     m.position.set(x+k*18*u+Math.sin(i*2.4+t*4)*k*2,y+k*24*u,z-k*8*u+Math.cos(i*2.4+t*3)*k*2);
     const s=(2+5*k)*Math.max(.05,u);m.scale.set(s,s,1);m.visible=f<1});
    e.lamp.position.set(x,y,z);
    if(f>=1){
     e.hit=true;e.hitAt=t;e.body.visible=false;e.ejecta.visible=true;e.smoke.position.set(0,4,0);
     const impact=new V(p.x,p.y+1.2,p.z);
     if(GameSpace.blastNear(impact,pl.position,13)){
      hurt(22,false,impact);vy=Math.max(vy,5);skyd=0
     }
     reward(p);say('meteor')
    }
   }
   if(e.hit){
    const s=t-e.hitAt;
    e.rings.forEach((r,i)=>{const rad=Math.max(.1,(s-i*.23)*13);r.visible=s>i*.23&&s<2.3;r.scale.setScalar(rad)});
    e.smoke.visible=s<5;const k=Math.max(.1,1-s/5);e.smoke.scale.set(18*(2-k),18*(2-k),1);
    e.lamp.intensity=160*Math.max(0,1-s/5);
    instance(e.pts,(o,r,i)=>{const q=Math.min(s,2.7),a=r[0]*Math.PI*2,rad=q*(3+r[1]*8);
     o.position.set(Math.cos(a)*rad,1+Math.max(0,(6+r[2]*9)*q-4.9*q*q),Math.sin(a)*rad);
     o.scale.setScalar(s<2.7?.05+r[3]*.18:.001);o.rotation.set(a,t*4,0)});
   }else{e.smoke.visible=false;e.rings.forEach(r=>r.visible=false)}
  }
  if(e.age>=e.duration){next=Math.max(next,clock+5);clear()}
 }
 function slide(dt,dx,dz){
  const e=current,q=pl.position;
  const on=e?.kind==='ice'&&Math.hypot(q.x-e.p.x,q.z-e.p.z)<13;
  const n=Math.hypot(dx,dz)||1,drag=Math.exp(-dt*(on?.95:5));
  iceX=(iceX+(on?dx/n*4*dt:0))*drag;iceZ=(iceZ+(on?dz/n*4*dt:0))*drag;
  let wx=0,wz=0;
  if(e?.kind==='tornado'&&e.phase==='draw'&&q.y<e.p.y+34){
   const x=e.p.x-q.x,z=e.p.z-q.z,d=Math.max(.1,Math.hypot(x,z));
   if(d<32){
    const f=(1-d/32)*118/d;
    wx=(x-z*.39)*f;wz=(z+x*.39)*f
   }
  }
  const wdrag=Math.exp(-dt*1.8);
  windX=(windX+wx*dt)*wdrag;windZ=(windZ+wz*dt)*wdrag;
  const speed=Math.hypot(windX,windZ);if(speed>17){windX*=17/speed;windZ*=17/speed}
  return {x:(iceX+windX)*dt,z:(iceZ+windZ)*dt}
 }
 function pose(){
  const e=current,ok=e?.kind==='disco'&&Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z)<18&&!ads&&!build&&!glide&&!riding&&!Pilot.active&&!Travel.mount&&
   !(k.KeyW||k.KeyA||k.KeyS||k.KeyD||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight);
  if(ok){pl.rotation.z=Math.sin(e.age*5)*.11;dancing=true}
  else if(dancing){pl.rotation.z=0;dancing=false}
 }
 function map(ctx,tc,big){
  if(!current&&!islands.length)return;
  for(const s of islands){
   const [x,y]=tc(s.p.x,s.p.z);ctx.fillStyle='#ffdc61';ctx.fillRect(x-4,y-4,8,8)
  }
  if(!current||current.phase==='won')return;
  const point=current.phase==='race'?current.rings[current.passed].pos:current.p;
  const [x,y]=tc(point.x,point.z);
  ctx.save();ctx.fillStyle='#ff67c8';ctx.strokeStyle='#ffe28c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,big?7:4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()
 }
 window.eventFloor=trialFloor;
 return {reset,clear,tick,pose,slide,jump,land,islandContact,audioTick,trigger,map,get target(){return current},get active(){return current?.kind||null}}
})();
