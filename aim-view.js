// Use the final camera projection for the reticle and the projectile path.
// Shotguns retain a symmetric spread around the centre of the screen.
const AimView=(()=>{
 const T=THREE,ray=new T.Raycaster(),center=new T.Vector2(0,0);
 const body=new T.Vector3(),start=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3();
 function sample(){
  cam.updateMatrixWorld(true);ray.setFromCamera(center,cam);
  const o=ray.ray.origin,d=ray.ray.direction;
  body.set(pl.position.x,pl.position.y+1.4,pl.position.z);
  const depth=Math.max(.05,delta.subVectors(body,o).dot(d));
  start.copy(o).addScaledVector(d,depth);
  const blocked=GameSpace.contact(body,start);
  right.setFromMatrixColumn(cam.matrixWorld,0).normalize();up.setFromMatrixColumn(cam.matrixWorld,1).normalize();
  return {origin:(blocked?body:start).clone(),direction:d.clone(),right:right.clone(),up:up.clone(),
   blocked,body:body.clone(),visual:start.clone()}
 }
 function directions(view,count,spread){
  const out=[];
  for(let i=0;i<count;i++){
   if(i===0||count===1){out.push(view.direction.clone());continue}
   const r=spread*Math.sqrt(i/(count-1)),a=i*2.3999632297;
   out.push(view.direction.clone().addScaledVector(view.right,Math.cos(a)*r).addScaledVector(view.up,Math.sin(a)*r).normalize())
  }
  return out
 }
 return {sample,directions}
})();
window.shoot=function(T){
 snd({blaster:'blaster',shot:'shotgun',snip:'sniper',rock:'rocket'}[T.t],.8);
 const view=AimView.sample(),cd=view.direction;
 pl.rotation.y=Math.atan2(cd.x,cd.z);
 const flash=view.body.clone();
 if(gun?.userData?.fl){gun.updateWorldMatrix(true,true);gun.userData.fl.getWorldPosition(flash)}
 const A=window.getPlayerProjectileAssets(T),count=T.pel||1;
 for(const direction of AimView.directions(view,count,ads?.035:.07)){
  // If cover separates the character from the camera ray, start at the body
  // and point into the cover so the normal collision test stops the shot.
  const d=view.blocked?view.visual.clone().sub(view.origin).normalize():direction;
  let m;
  if(A.tpl){m=A.tpl.clone();m.position.copy(view.origin);sc.add(m)}
  else m=add(A.geo,A.mat,view.origin.x,view.origin.y,view.origin.z);
  m.quaternion.setFromUnitVectors(UP,d);BUL.push({m,v:d.clone().multiplyScalar(T.sp),T,t:2})
 }
 if(gun?.userData?.fl)gun.userData.fl.scale.set(2,2,1);
 shake=T.boom?.3:T.t==='snip'?.055:.08;
 pitch=Math.max(-1.49,pitch-(T.t==='snip'?.013:T.boom?.03:.008));
 bloom=Math.min(.08,bloom+(T.pel?.03:.012));
 if(typeof upgMuzzle==='function')upgMuzzle(flash,cd,T,1);
 if(gameMode==='competition'&&typeof botHearGunshot==='function')botHearGunshot(pl.position.x,pl.position.z,T)
};
