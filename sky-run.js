// The studio lends its WebGL context to the flight for the duration of the search.
(()=>{
'use strict';
const T=THREE, SEARCH=4.5, clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>(x=clamp(x),x*x*(3-2*x));
const colors=['#ff5539','#24f4ff','#b574ff','#ffbf34','#16ffbe','#ff55b6'];
function pilot(box){
 const {renderer:r,environment}=Fleet.prepareStudio(),scene=new T.Scene(),cam=new T.OrthographicCamera(-1.44,1.44,1.44,-1.44,.1,12);
 const trial=Plunder.d.next,rig=sculpt([trial==null?Fleet.current(0):Fleet.list[trial],Fleet.current(1)]),pivot=new T.Group();
 cam.position.z=5;scene.environment=environment;
 scene.add(pivot,new T.HemisphereLight(0xeefaff,0x9cc4ff,.77));
 for(const [x,y,z,col,n] of [[4,5,6,0xfff3db,.95],[-3,2,-4,0x69ffff,1.85],[-1,-3,3,0xc9efff,.42]]){
  const light=new T.DirectionalLight(col,n);light.position.set(x,y,z);scene.add(light)
 }
 const get=n=>rig.root.getObjectByName(n);
 get('base').visible=false;rig.root.position.y=-1.02;pivot.add(rig.root);
 const pick=get('pick'),coin=get('coin'),feet=[new T.Vector3(),new T.Vector3()];
 let size=0;
 return {
  render(t,x,y,d,hit,dash,reduced){
   const n=Math.min(880,Math.max(320,Math.ceil(Math.min(innerWidth,innerHeight)*.54*Math.min(2,devicePixelRatio+.45)/32)*32));
   if(!size){box.replaceChildren(r.domElement);r.setScissorTest(false);r.setRenderTarget(null)}
   if(n!==size){size=n;r.setSize(n,n,false)}
   box.style.width=box.style.height=d+'px';box.style.transform='translate3d('+(x-d*.5)+'px,'+(y-d*.5)+'px,0)';
   const turn=reduced?0:ease((t-1.74)/1.28)*Math.PI*2,fan=Math.sin(t*3.1);
   rig.pose(t,0,-1,true);Regalia.hero(rig,t);if(pick)pick.visible=false;if(coin)coin.visible=false;
   pivot.rotation.set(-.46+.075*fan-.27*dash,.21+.21*Math.sin(t*2)+turn,-2.04+.07*fan-.23*hit-.19*dash,'ZYX');
   rig.head.rotation.set(.34+.09*fan,-.23+.14*Math.sin(t*2.5),.1+.055*fan);
   for(const {k,leg,shin,arm,fore} of rig.limbs){
    const beat=Math.sin(5*t+k);
    arm.rotation.set(-.32+.12*beat,0,k*(1.37+.14*beat+.32*hit-.99*dash));
    fore.rotation.set(-.4+.14*beat,0,-k*(.25+.15*beat));
    leg.rotation.set(-.26+.22*beat,0,k*(.38+.1*fan-.22*dash));shin.rotation.x=.64+.24*beat;
   }
   r.render(scene,cam);
   for(let i=0;i<2;i++){
    const q=feet[i].set(0,-.35,.05).applyMatrix4(rig.limbs[i].shin.matrixWorld).project(cam);
    q.x=x+q.x*d*.5;q.y=y-q.y*d*.5
   }
   return feet
  },
  dispose(){rig.dispose();Fleet.invalidate()}
 }
}
// Bake one translucent cloud from five overlapping noise octaves. Both parallax
// layers reuse it, so no per-frame pixel processing or extra WebGL context is needed.
let cloudBank;
function cloud(){
 if(cloudBank)return cloudBank;
 const w=512,h=256,cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d'),image=ctx.createImageData(w,h),pixels=image.data;
 const density=new Float32Array(w*h);
 let seed=8029;
 for(let step=64;step>=4;step/=2){
  const cols=w/step+2,grid=new Float32Array(cols*(2+h/step)),power=.57*Math.pow(step/64,.72);
  for(let j=0;j<grid.length;j++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   grid[j]=seed/4294967296-.5
  }
  for(let j=0;j<h;j++){
   const y=j/step,b=Math.floor(y),v=ease(y-b);
   for(let i=0;i<w;i++){
    const x=i/step,a=Math.floor(x),u=ease(x-a),k=b*cols+a;
    const low=grid[k]+(grid[k+1]-grid[k])*u,high=grid[k+cols]+(grid[k+cols+1]-grid[k+cols])*u;
    density[j*w+i]+=power*(low+v*(high-low))
   }
  }
 }
 for(let i=0;i<w;i++){
  const x=2*i/w-1,offset=.1*Math.cos(8*x)-.08*Math.sin(13*x);
  for(let j=0;j<h;j++){
   const y=2*j/h-1,k=i+j*w;
   const d=density[k]+.48-1.05*x*x-1.23*(y+offset)*(y+offset);
   const light=clamp(.55-y*.75+density[k]*.68);
   pixels[4*k]=181+74*light;pixels[4*k+1]=221+34*light;pixels[4*k+2]=255;
   pixels[4*k+3]=239*ease((d+.21)/.65)*ease((1-Math.max(Math.abs(x),Math.abs(y)))*7)
  }
 }
 ctx.putImageData(image,0,0);cloudBank=cv;return cv
}
if(typeof requestIdleCallback==='function')requestIdleCallback(cloud);
function wind(dive){
 if(window.mutedFX)return;
 const c=ac();if(!c)return;
 const at=c.currentTime;
 tone(c,'sine',dive?230:105,dive?48:520,.66,.081,at);
 tone(c,'noise',100,100,dive?.62:.82,dive?.046:.019,at);
 if(!dive)[440,660,880].forEach((n,i)=>tone(c,'sine',n,n,.55,.027,at+.14*i))
}
// Sky effects are drawn on the two existing canvases, behind and in front of the rig.
const TAU=2*Math.PI;
function tradeWinds(ctx,p,t){
 const {x,y,width}=p;
 // The beacon moves with the background crop (source 1774 x 887).
 const lx=x+width*(257/1774),ly=y+width*(443/1774);
 ctx.save();ctx.translate(lx,ly);
 const sweep=Math.sin(t*2.28-.3),light=.12+.88*Math.pow(1-sweep*sweep,4);
 ctx.globalCompositeOperation='lighter';
 const fan=ctx.createLinearGradient(0,0,width*.29,0);
 fan.addColorStop(0,'#fff5b2');fan.addColorStop(1,'#ffe89900');
 ctx.save();ctx.rotate(-.085+.065*sweep);ctx.scale(sweep,1);ctx.fillStyle=fan;
 ctx.globalAlpha=.34*(1-light);ctx.beginPath();ctx.moveTo(0,0);
 ctx.lineTo(width*.29,-width*.021);ctx.lineTo(width*.29,width*.021);ctx.closePath();ctx.fill();ctx.restore();
 const size=width*(.014+.034*light),aura=ctx.createRadialGradient(0,0,0,0,0,size);
 aura.addColorStop(0,'#fff');aura.addColorStop(.15,'#ffce53');aura.addColorStop(1,'#ff773300');
 ctx.globalAlpha=.45+light*.5;ctx.fillStyle=aura;ctx.fillRect(-size,-size,size*2,size*2);
 ctx.globalAlpha=light;ctx.scale(1,.045);ctx.fillRect(-size*1.9,-size*1.9,size*3.8,size*3.8);ctx.restore();
 // A tiny flock crossing the distant island. The wing tips trail the shoulders.
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(let i=0;i<7;i++){
  const a=i*2.4,r=width*(.0044+.0017*Math.sin(a)),beat=Math.sin(i+t*(4.8+.25*i));
  ctx.save();ctx.translate(lx+width*(.017+.037*t+.046*Math.cos(a)),ly+width*(-.006-.008*t+.022*Math.sin(a)+.003*beat));
  ctx.rotate(.13*Math.sin(a+t*1.4));ctx.scale(r,r);ctx.beginPath();
  ctx.moveTo(-1.5,-.19-.62*beat);ctx.quadraticCurveTo(-.68,-.53,.02,0);ctx.quadraticCurveTo(.34,-.47,1.17,-.28-.56*beat);
  ctx.strokeStyle='#164783';ctx.globalAlpha=.56;ctx.lineWidth=.31;ctx.stroke();
  ctx.strokeStyle='#fffdf3';ctx.globalAlpha=.94;ctx.lineWidth=.19;ctx.stroke();ctx.restore()
 }
 ctx.restore()
}
// Project the boot soles, then advect their paths in screen space. Samples age in seconds.
function jetWake(c,paths,feet,t,u,dash,ink){
 for(let i=0;i<2;i++){
  const path=paths[i],foot=feet[i],side=i?1:-1;
  if(path.length&&(t-path[0].t>.13||t<path[0].t))path.length=0;
  if(!path.length||t-path[0].t>=1/100)path.unshift({t,x:foot.x,y:foot.y,dash});
  while(path.length>1&&t-path[path.length-1].t>.59)path.pop();
  const n=path.length;if(n<2)continue;
  const col=i?'#ffd575':ink;
  for(let j=0;j<n;j++){
   const q=path[j],age=t-q.t,z=age/.59;
   const drift=age*1.42+(dash-q.dash)*.32;
   const roll=side*z*(.053+.11*Math.sin(z*6-t*4));
   q.px=q.x-u*(drift*.86+roll*.51);q.py=q.y-u*(drift*.51-roll*.86)
  }
  const first=path[0],last=path[n-1];
  for(const [r,color,alpha] of [[.018,col,.33],[.006,col,.94],[.0023,'#ffffff',1]]){
   const g=c.createLinearGradient(first.px,first.py,last.px,last.py);
   g.addColorStop(0,color);g.addColorStop(.94,color+'00');c.fillStyle=g;c.globalAlpha=alpha;
   c.beginPath();
   for(const direction of [1,-1])for(let j=0;j<n;j++){
    const q=path[direction===1?j:n-j-1],half=u*r*(1-(t-q.t)/.59)*direction;
    c.lineTo(q.px+half*.51,q.py-half*.86)
   }
   c.closePath();c.fill()
  }
 }
}
// Broken rings of condensation shed from the shoulders on entry, spin and boost.
function pressure(c,x,y,u,t,color){
 if(t<=0||t>=1)return;
 const s=1-Math.pow(1-t,2),r=u*(.095+s*.245);
 c.save();c.translate(x-u*t*.38,y-u*t*.227);c.rotate(.54);c.scale(.43,1);
 c.globalCompositeOperation='lighter';c.lineCap='round';
 const opacity=Math.sin(Math.PI*t)*(1-t);
 for(let i=0;i<5;i++){
  const a=i*TAU/5+s*(i%2?1.15:.92);
  c.beginPath();c.arc(0,0,r,a,a+1.05);
  c.strokeStyle=color;c.globalAlpha=opacity*.32;c.lineWidth=r*.09;c.stroke();
  c.strokeStyle='#deffff';c.globalAlpha=opacity*.87;c.lineWidth=r*.012;c.stroke()
 }
 c.restore()
}
// The compass opens behind the captain just before the dash.
function compass(c,x,y,u,age){
 if(age<-.21||age>.58)return;
 const open=ease((age+.21)/.43),v=clamp((age-.12)/.46),alpha=open*(1-v*v);
 const radius=u*(.155+.088*open+.32*v*v);
 c.save();c.translate(x,y);c.rotate(-.45*(1-open)+v*.3);c.scale(radius,radius);
 c.globalAlpha=.85*alpha;c.lineWidth=.009;c.strokeStyle='#fff3ad';
 c.beginPath();c.arc(0,0,.865,0,TAU);c.stroke();
 c.beginPath();c.arc(0,0,.91,0,TAU);c.strokeStyle='#ddffff';c.lineWidth=.004;c.stroke();
 c.beginPath();for(let i=0;i<80;i++){
  const a=i*TAU/80,dx=Math.cos(a),dy=Math.sin(a),k=i%5?.883:.935;
  c.moveTo(dx*.825,dy*.825);c.lineTo(k*dx,k*dy)
 }
 c.strokeStyle='#ffe498';c.lineWidth=.008;c.stroke();
 for(let i=0;i<8;i++){
  const R=i%2?.99:1.18;
  for(const side of [-1,1]){
   c.beginPath();c.moveTo(0,R);c.lineTo(.075*side,.76);c.lineTo(0,.695);c.closePath();
   c.fillStyle=side<0?'#ffbe49':'#fffbe1';c.fill()
  }
  c.rotate(TAU/8)
 }
 c.restore()
}
function starSpray(c,x,y,u,t){
 if(t<0||t>.82)return;
 const v=t/.82,p=1-(1-v)**3;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';c.lineCap='round';
 for(let i=0;i<46;i++){
  const a=i*2.4,r=u*(.11+p*(.13+.29*(.5+.5*Math.cos(i*3.72)))),len=u*(.003+.085*v)*(1.3-.8*p);
  c.globalAlpha=Math.sin(v*Math.PI)*(.58+.38*Math.cos(i));c.lineWidth=u*(i%4?.0018:.004);
  c.strokeStyle=i%3?'#ffce61':'#6ef6ff';c.beginPath();c.moveTo(r*Math.sin(a),r*Math.cos(a));
  c.lineTo((r+len)*Math.sin(a),(r+len)*Math.cos(a));c.stroke()
 }
 c.restore()
}
function atmosphere(el){
 const back=el.querySelector('.skyFx'),front=el.querySelector('.skyMist'),plate=el.querySelector('.skyPlate'),puff=cloud(),
  c=back.getContext('2d'),f=front.getContext('2d'),trail=Fleet.current(5),ink=trail?.id===47?'#41ffee':colors[trail?.v]||'#2ce9ff';
 const paths=[[],[]];
 let width=0,height=0;
 function bloom(ctx,x,y,r,col,alpha){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.29,col);g.addColorStop(1,col+'00');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function layers(t,w,h,x,y,u,hit,dash,cover,reduced,feet){
  if(w!==width||h!==height){
   width=w;height=h;
   const imageWidth=Math.max(w,h*2);
   plate.style.width=imageWidth+'px';plate.style.height=imageWidth/2+'px';
   paths.forEach(path=>path.length=0);
   const ratio=Math.min(devicePixelRatio,1.5,1920/Math.max(w,h));
   for(const a of [back,front]){a.width=Math.round(w*ratio);a.height=Math.round(h*ratio);a.getContext('2d').setTransform(a.width/w,0,0,a.height/h,0,0)}
  }
  const flight=(reduced?0:t)+dash*1.6;
  const zoom=1.115+.063*dash,span=Math.max(w,h*2)*zoom;
  const left=Math.min(0,Math.max(w-span,(w-span)*.145+w*(.023-flight*.009)));
  const top=Math.min(0,Math.max(h-span/2,(h-span/2)*.52+h*(.037-flight*.013)));
  plate.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+zoom+')';
  for(const a of [c,f]){a.globalAlpha=1;a.clearRect(0,0,w,h)}
  if(!reduced)tradeWinds(c,{x:left,y:top,width:span},t);
  for(let i=0;i<6;i++){
   let p=(i*.618+flight*(.08+.023*i))%1,r=u*(.42+i*.09);
   c.globalAlpha=(.13+i*.035)*Math.sin(Math.PI*p);c.drawImage(puff,(1.36-p*1.7)*w-r/2,(i%2?.30:1.22)*h-p*.62*h-r/4,r,r/2)
  }
  c.save();c.translate(x,y);c.rotate(.54);c.globalCompositeOperation='lighter';
  const len=Math.hypot(w,h)*.94;
  for(let i=0;i<(reduced?18:94);i++){
   const p=(i*.618+flight*(.38+.1*(i%6)))%1,xx=(.67-p)*len,yy=((i*.38196*7)%1-.5)*h*1.7;
   const a=(i%5===0?1.8:.8)*u/820;
   c.fillStyle='#c5efff';c.globalAlpha=(.07+.16*Math.sin(i)**2)*Math.sin(p*Math.PI);
   c.fillRect(xx,yy,-(14+i%8*9)*(1+3*dash),a)
  }
  // The inner core, the outer wind and the two twisting ribbons are independent.
  for(const [band,col,alpha] of [[.158,ink,.15],[.081,ink,.33],[.043,ink,.62],[.016,'#e0ffff',.74]]){
   const g=c.createLinearGradient(0,0,-len,0);g.addColorStop(0,col);g.addColorStop(1,col+'00');
   c.globalAlpha=alpha;c.fillStyle=g;c.beginPath();c.moveTo(0,0);
   for(const sign of [1,-1])for(let j=0;j<=40;j++){
    const s=sign===1?j/40:1-j/40;
    c.lineTo(-len*s,u*(sign*band*(.5+1.5*s)*(1+dash)+.014*Math.sin(14*s-t*4)*s))
   }
   c.fill()
  }
  for(let j=0;j<4;j++){
   c.beginPath();for(let i=0;i<54;i++){
    const p=i/54;c.lineTo(-len*p,u*((.028+.066*p)*Math.sin(10*p-5*t+j*1.63)+.056*(j%2?1:-1)))
   }
   c.globalAlpha=.42;c.lineWidth=1.4+j*.3;c.strokeStyle=j%2?ink:'#b8faff';c.stroke()
  }
  for(let i=0;i<70;i++){
   const s=(flight*(.5+.11*(i%4))+i*.8931)%1;
   c.fillStyle=i%5?'#a9faff':'#ffdd7d';c.globalAlpha=.83*(1-s);c.fillRect(-s*len,u*Math.sin(i*3.71)*(.03+.23*s),-(3+i%7*2),1+i%3)
  }
  bloom(c,0,0,u*(.26+.12*hit),ink,.88);bloom(c,0,0,u*.136,'#b5ffff',.9);c.restore();
  if(!reduced){
   if(feet){c.save();jetWake(c,paths,feet,t,u,dash,ink);c.restore()}
   pressure(c,x,y,u,(t-.91)/.89,ink);
   pressure(c,x,y,u,(t-2.46)/.92,'#ffde77');
   pressure(c,x,y,u,(t-2.66)/.96,ink);
   const anchorX=w*.5,anchorY=h*.517;
   compass(c,anchorX,anchorY,u,t-SEARCH);
   starSpray(c,anchorX,anchorY,u,t-SEARCH);
   pressure(c,anchorX,anchorY,u,(t-SEARCH-.19)/.6,ink)
  }
  f.save();f.globalCompositeOperation='lighter';
  for(let i=0;i<10;i++){
   const a=i*2.39+t*.6,r=(.16+.026*Math.sin(i+t))*u,L=u*(.007+.019*Math.pow(Math.sin(4*t+i),8)+hit*.013);
   f.save();f.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);f.rotate(.26*t);f.globalAlpha=.65;f.fillStyle='#fff';
   f.beginPath();for(let j=0;j<8;j++){let l=j%2?L*.145:L;f.lineTo(l*Math.cos(j*Math.PI/4),l*Math.sin(j*Math.PI/4))}f.fill();f.restore()
  }
  if(hit>0)bloom(f,x,y,.43*u,'#85eaff',hit*.25);
  f.restore();
  for(let i=0;i<3;i++){
   const p=(flight*.43+i*.34)%1,r=u*(1.1+.25*i);
   f.globalAlpha=(i===1?.2:.42)*Math.sin(p*Math.PI);
   f.drawImage(puff,(1.26-p*1.5)*w-r*.5,(i===1?.17:1.38)*h-p*h*.56-r*.25,r,r*.5)
  }
  if(cover>0){
   f.globalAlpha=cover;
   for(let i=0;i<4;i++){
    const r=Math.max(w,h)*1.42;f.drawImage(puff,(.5+(1-cover)*.6)*w-r*.5,((i*.34)+(1-cover)*.73)*h-r*.25,r,r*.5)
   }
   f.globalAlpha=cover*cover;f.fillStyle='#ebfaff';f.fillRect(0,0,w,h)
  }
 }
 return layers
}
window.queueRace=function(mode,enter){
 if(document.getElementById('matchQueue'))return;
 if(mode!=='competition')return enter();
 makeRoster();
 const el=document.createElement('div');el.id='matchQueue';el.className='skyRun';el.setAttribute('role','dialog');
 el.innerHTML='<div class="skyPlate"></div><div class="skyAir"></div><canvas class="skyFx"></canvas><div class="skyActor"></div><div class="skyTitle"><h1 aria-live="polite">ПОИСК МАТЧА</h1><time>00:00</time></div><div class="skySeeking" aria-label="Ищем игру...">Ищем игру<span aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></div><button>Отменить</button><canvas class="skyMist"></canvas>';
 document.body.append(el);
 const art=Plunder.look('loading');
 if(art){
  const layer=document.createElement('div');layer.className='skyMemory';
  Regalia.loading(layer);el.insertBefore(layer,el.querySelector('.skyFx'))
 }
 const box=el.querySelector('.skyActor'),draw=atmosphere(el),clock=el.querySelector('time'),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let actor,found=false,done=false,dive=false,failed=false;
 function release(){actor?.dispose();actor=null;window.removeEventListener('keydown',key,true);done=true}
 function cancel(){if(found||done)return;release();el.remove()}
 function key(e){if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel()}}
 window.addEventListener('keydown',key,true);el.querySelector('button').onclick=cancel;
 wind(false);
 const start=performance.now();
 function frame(now){
  if(done)return;if(!el.isConnected){release();return}
  const t=Math.max(0,(now-start)*.001),a=t-SEARCH,w=innerWidth,h=innerHeight,u=Math.min(w,h);
  const approach=reduced?1:1-Math.pow(1-clamp((t-.32)/1.02),3),dash=ease((a-.26)/.58),hit=Math.sin(Math.PI*clamp(a/.49)),cover=ease((a-.46)/.43);
  el.style.opacity=ease(t/.39);
  if(a>=0&&!found){found=true;el.classList.add('ready');el.querySelector('h1').textContent='МАТЧ НАЙДЕН!';Finale.fanfare(0)}
  if(a>=.24&&!dive){dive=true;wind(true)}
  clock.textContent='00:0'+Math.floor(Math.min(t,SEARCH));
  const x=w*(.5-.71*(1-approach)+.64*dash)-u*(.033*hit+.012*Math.sin(t*2.5)),
        y=h*(.517-.67*(1-approach)+.74*dash)-u*(.026*hit+.014*Math.sin(3.8*t)),
        d=u*(.27+.205*approach+.065*hit-.175*dash);
  let feet=null;
  if(t>.34&&!failed&&cover<1){
   try{if(!actor)actor=pilot(box);feet=actor.render(t,x,y,d,hit,dash,reduced)}
   catch(error){failed=true;console.warn('Sky pilot',error);box.replaceChildren()}
  }
  draw(t,w,h,x,y,u,hit,dash,cover,reduced,feet);
  if(a<.92)return requestAnimationFrame(frame);
  release();
  // Let the compositor present the cloud cover before world setup consumes the main thread.
  requestAnimationFrame(()=>{
   try{rosterQueued=true;enter()}
   finally{requestAnimationFrame(()=>requestAnimationFrame(()=>{el.classList.add('leave');setTimeout(()=>el.remove(),580)}))}
  })
 }
 requestAnimationFrame(frame)
};
})();
