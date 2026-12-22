// One eruption per competition. The front, warning edge and damage use the same terrain field.
const Caldera=(()=>{
 'use strict';
 const T=THREE,TAU=2*Math.PI,wait=8,duration=46,step=2.25,N=112,half=N*step/2;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
 let active=null,spent=false,panel;
 function hide(){if(panel)panel.hidden=true}
 function reset(){
  if(active){sc.remove(active.g);active.disposables.forEach(o=>o.dispose());active=null}
  spent=false;hide()
 }
 function label(a,b,danger){
  if(!panel){panel=document.createElement('div');panel.id='eruptionWarning';document.body.append(panel)}
  panel.hidden=false;panel.classList.toggle('danger',danger);
  if(panel.dataset.title===a+b)return;
  panel.dataset.title=a+b;panel.innerHTML='<strong>'+a+'</strong><span>'+b+'</span>'
 }
 function selectVent(z){
  let best,score=-Infinity;
  for(let i=0;i<42;i++){
   const a=i*2.4,d=42+5*(i%6),x=z.x+Math.sin(a)*d,w=z.z+Math.cos(a)*d,h=H(x,w);
   if(h<1||botPointBlocked(x,w,h))continue;
   const s=h-.4*Math.abs(d-54)-Math.max(0,22-Math.hypot(pl.position.x-x,pl.position.z-w))*3;
   if(s>score){score=s;best={x,z:w,y:h}}
  }
  return best||{x:z.x+43,z:z.z,y:H(z.x+43,z.z)}
 }
 const crown=r=>Math.max(0,1-Math.max(0,r-4)/12)*16;
 function spawn(z){
  const p=selectVent(z),g=new T.Group(),disposables=new Set(),keep=o=>(disposables.add(o),o);
  sc.add(g);g.position.set(p.x,p.y,p.z);
  const a=active={g,p,t:-wait,hit:0,disposables,rows:0,rocks:[],heights:new Float32Array((N+1)**2),times:new Float32Array((N+1)**2),axis:Math.atan2(z.x-p.x,z.z-p.z)};
  spent=true;
  const mat=hex=>keep(new T.MeshBasicMaterial({color:new T.Color(hex).convertSRGBToLinear()}));
  const shape=(parent,geo,m,x,y,z)=>{
   const o=new T.Mesh(geo,m);parent.add(o);o.position.set(x,y,z);return o
  };
  a.mount=new T.Group();g.add(a.mount);
  const geo=keep(new T.CylinderGeometry(4,16,16,36,6,true));
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
   const b=Math.atan2(pos.getX(i),pos.getZ(i)),s=1+.085*Math.sin(13*b)+.045*Math.sin(5*b);
   pos.setX(i,pos.getX(i)*s);pos.setZ(i,pos.getZ(i)*s);
   if(pos.getY(i)<-7)pos.setY(i,-9)
  }
  geo.computeVertexNormals();
  shape(a.mount,geo,keep(new T.MeshStandardMaterial({flatShading:true,color:0x442238,roughness:1})),0,8,0);
  const fire=mat(0xff6a18),sun=mat(0xffee6e),ember=keep(new T.IcosahedronGeometry(1,0));
  shape(a.mount,keep(new T.CylinderGeometry(4.7,4.1,1.2,30)),fire,0,15.7,0);
  shape(a.mount,keep(new T.CylinderGeometry(3.95,4.1,.3,30)),sun,0,16.24,0);
  a.mount.scale.y=.001;
  a.ejecta=new T.InstancedMesh(ember,sun,92);a.ejecta.frustumCulled=false;g.add(a.ejecta);a.ejecta.visible=false;
  const smoke=keep(new T.MeshBasicMaterial({color:0x483a5b,transparent:true,opacity:.45,depthWrite:false}));
  a.smoke=new T.InstancedMesh(ember,smoke,19);a.smoke.frustumCulled=false;g.add(a.smoke);
  const axes=keep(new T.TorusGeometry(2.9,.095,6,32));
  for(let i=0;i<7;i++){
   const b=a.axis+(i-3)*.41,d=35+i*9,dx=Math.sin(b)*d,dz=Math.cos(b)*d;
   const target=new T.Vector3(dx,Math.max(0,H(dx+p.x,dz+p.z))-p.y+.21,dz);
   const reticle=shape(g,axes,sun,dx,target.y,dz);reticle.rotation.x=Math.PI/2;
   const m=shape(g,ember,fire,0,0,0);m.scale.setScalar(1.33);
   a.rocks.push({m,target,reticle,time:1.26+i*2.13,landed:false});m.visible=reticle.visible=false
  }
  a.light=new T.PointLight(0xff6622,1.7,48);a.light.position.y=18;g.add(a.light);
  a.v=new Float32Array((N+1)**2*3);
  const indices=[];
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const k=j*(N+1)+i;indices.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)
  }
  const field=keep(new T.BufferGeometry());field.setIndex(indices);
  field.setAttribute('position',new T.BufferAttribute(a.v,3));field.setAttribute('arrival',new T.BufferAttribute(a.times,1));
  a.clock={value:-wait};
  const lava=keep(new T.ShaderMaterial({side:T.DoubleSide,uniforms:{age:a.clock},vertexShader:
   'attribute float arrival;varying float at;varying vec2 place;void main(){at=arrival;place=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
    varying float at; varying vec2 place; uniform float age;
    void main(){
     float time=age-at;
     if(time < -2.25)discard;
     float h=length(place)*1.3-age*3.;
     vec2 q=place*.89;float h1=sin(h+sin(q.y*1.43))+sin(q.y*.88+q.x*1.73+age)+cos(q.y*2.6-q.x*.87+age*.5);
     float f=smoothstep(-1.35,1.4,h1);
     vec3 col=mix(vec3(.52,.026,.05),vec3(1.,.38,.024),f);
     col=mix(col,vec3(1.,.94,.35),pow(f,5.)*.89);
     if(time<0.){
      float pulse=.5+.5*sin(age*10.);if(fract(h*.23+q.x*.17+q.y*.21)>.36)discard;
      col=mix(vec3(1.,.19,.04),vec3(1.,.92,.35),pulse);
     }else if(time<.35)col=vec3(1.,.95,.58);
     gl_FragColor=vec4(col,1.);
    }`}));
  a.field=shape(g,field,lava,0,0,0);a.field.visible=false;
  if(!window.mutedFX){const c=ac();if(c)tone(c,'sine',133,40,1.25,.13,c.currentTime)}
 }
 // Spread generation over the warning. Do not sample procedurally generated terrain every frame.
 function bake(a){
  const end=Math.min(N+1,a.rows+3);
  for(;a.rows<end;a.rows++)for(let i=0;i<=N;i++){
   const k=a.rows*(N+1)+i,x=i*step-half,z=a.rows*step-half,r=Math.hypot(x,z);
   const theta=Math.atan2(x,z)-a.axis,angle=Math.atan2(Math.sin(theta),Math.cos(theta));
   const bed=Math.max(0,H(a.p.x+x,a.p.z+z)),y=r>16?bed:Math.max(bed,a.p.y+crown(r));
   let dist=Infinity;
   for(const b of [-1.52,-.8,-.28,.26,.78,1.53,2.52,-2.6]){
    const delta=angle-b-.11*Math.sin(r*.081+b*5)-.04*Math.sin(r*.21+b);
    dist=Math.min(dist,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))*r)
   }
   const banks=5.2+Math.sin(r*.24)*1.12+Math.min(4,Math.max(0,a.p.y-bed)*.33);
   const uphill=Math.max(0,bed-a.p.y-3),edge=Math.max(0,dist-banks)*5;
   a.heights[k]=y+.29;
   a.times[k]=r<16?r/6:2.65+(r-16)*.235+edge+uphill*2;
   if(dist>banks+4||r>121||uphill>9)a.times[k]=r<16?r/6:95;
   a.v[3*k]=x;a.v[3*k+1]=a.heights[k]-a.p.y;a.v[3*k+2]=z
  }
  if(a.rows===N+1){a.field.geometry.computeBoundingSphere();a.field.visible=true}
 }
 function sample(a,x,z,data){
  const u=(x-a.p.x+half)/step,v=(z-a.p.z+half)/step;
  if(u<0||u>=N||v<0||v>=N)return Infinity;
  const i=Math.floor(u),j=Math.floor(v),k=i+(N+1)*j,s=u-i,t=v-j;
  return s+t<=1?data[k]*(1-s-t)+data[k+1]*s+data[k+N+1]*t:
   data[k+N+2]*(s+t-1)+data[k+N+1]*(1-s)+data[k+1]*(1-t)
 }
 function hot(p,lead=0){
  const a=active;
  if(!a||a.rows<=N||a.t>duration||a.t+lead<sample(a,p.x,p.z,a.times))return false;
  return p.y<sample(a,p.x,p.z,a.heights)+.43
 }
 function floor(x,z,h){
  if(!active)return h;
  const a=active;if(Math.abs(x-a.p.x)>16||Math.abs(z-a.p.z)>16)return h;
  const r=Math.hypot(x-a.p.x,z-a.p.z);
  return r>16?h:Math.max(h,a.p.y+crown(r)*a.mount.scale.y)
 }
 const dummy=new T.Object3D();
 function animate(a){
  const t=a.t,m=smooth((t+wait)/6),p=a.p;
  a.mount.scale.y=Math.max(.001,m);a.light.intensity=(1.6+.47*Math.sin(t*14))*m;
  a.clock.value=t;a.ejecta.visible=t>=0;
  for(let j=0;j<19;j++){
   const f=(t*.115+10+j*.618)%1,ang=j*2.4;
   dummy.position.set(Math.sin(ang)*f*9+10*f,16*m+39*f,Math.cos(ang)*f*9);
   dummy.scale.setScalar(m*(2+8*f)*Math.sin(Math.PI*f));dummy.rotation.set(j,f,j*.3);
   dummy.updateMatrix();a.smoke.setMatrixAt(j,dummy.matrix)
  }
  a.smoke.instanceMatrix.needsUpdate=true;
  if(t<0)return;
  for(let j=0;j<92;j++){
   const f=(t*(.4+j%3*.07)+j*.618)%1,ang=j*2.4,r=f*(6+j%16);
   dummy.position.set(Math.sin(ang)*r,16+f*(1-f)*(72+j%49)-16*f,Math.cos(ang)*r);
   dummy.scale.setScalar((1-f)*(.4+j%6*.19));dummy.rotation.set(f,ang,t);
   dummy.updateMatrix();a.ejecta.setMatrixAt(j,dummy.matrix)
  }
  a.ejecta.instanceMatrix.needsUpdate=true;
  for(const b of a.rocks){
   const dt=t-b.time,f=clamp(dt/3);
   b.m.visible=b.reticle.visible=dt>=0&&dt<3;
   if(b.m.visible){
    b.m.position.copy(b.target).multiplyScalar(f);b.m.position.y+=16*(1-f)+140*f*(1-f);
    b.reticle.scale.setScalar(1+.12*Math.sin(t*11))
   }
   if(dt>=3&&!b.landed){
    b.landed=true;const v=b.target.clone().add(p);burst(v.x,v.y+1,v.z,0xff7020,23);
    WorldAudio.play('explosion',v,.48);
    if(!Battle.watching&&pl.position.distanceTo(v)<3.1)hurt(12);
    for(const bot of competitors)if(bot.alive&&bot.active&&bot.g.position.distanceTo(v)<3.1)hitBot(bot,12,'lava')
   }
  }
 }
 function stepFrame(dt,zone,next){
  if(!spent&&zone.r<=145)spawn(next);
  const a=active;if(!a)return;
  a.t+=dt;if(a.rows<=N)bake(a);
  if(a.t>duration){reset();spent=true;return}
  animate(a);
  if(Battle.ended){hide();return}
  if(a.t<0){
   label('Извержение через '+Math.ceil(-a.t)+' с','Поднимись выше или построй лестницу',false);
   shake=Math.max(shake,.038+.06*Math.sin(a.t*4)**6)
  }else{
   if(a.t<=dt){shake=Math.max(shake,.82);WorldAudio.play('explosion',new T.Vector3(a.p.x,a.p.y+12,a.p.z),1)}
   if(a.t<4)shake=Math.max(shake,.26*(1-a.t/4));
   if(!Battle.watching&&hot(pl.position,2.25))label(hot(pl.position)?'Лава!':'Сюда течёт лава','Уходи в сторону или строй вверх',true);
   else if(a.t<4)label('Вулкан проснулся!','Обходи красные потоки',true);
   else hide();
   a.hit-=dt;
   if(a.hit<=0){
    a.hit+=.75;
    if(!Battle.watching&&!riding&&hot(pl.position))hurt(9,true,"Лава");
    for(const b of competitors)if(b.active&&b.alive&&hot(b.g.position))hitBot(b,9,'lava')
   }
  }
 }
 function evade(b,dt){
  if(!active||b.car||!hot(b.g.position,2.5))return false;
  const p=b.g.position,zone=Battle.nextZone;
  if(!b.lavaUntil||b.lavaUntil<active.t){
   let best=null,score=Infinity;
   for(let i=0;i<24;i++){
    const a=i*2.4,d=7+i*.62,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=H(x,z);
    if(y<0||hot({x,y,z},6)||botPointBlocked(x,z,y)||Battle.outside(x,z,1))continue;
    const cost=.42*d+Math.hypot(x-zone.x,z-zone.z)-.35*y;
    if(cost<score){best={x,z};score=cost}
   }
   if(!best)return false;
   b.lavaUntil=active.t+.75;botSetGoal(b,best.x,best.z,null,true)
  }
  if(!b.goal)return false;
  botMove(b,dt,7.7);if(!b.airborne)botPlay(b,'Run_swordRight');return true
 }
 function map(ctx,tc){
  if(!active)return;
  const [x,y]=tc(active.p.x,active.p.z);ctx.save();ctx.fillStyle='#ff5b28';ctx.strokeStyle='#ffe490';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+8,y+6);ctx.lineTo(x-8,y+6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
 window.eruptionFloor=floor;
 return {reset,hide,tick:stepFrame,evade,floor,hot,map,get vent(){return active?.p}}
})();
