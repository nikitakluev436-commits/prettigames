// Cache the directional shadow map between updates. Geometry and the camera
// still render every frame, at their original distance and resolution.
(()=>{
 const render=ren.render.bind(ren),last=new THREE.Vector3(Infinity,Infinity,Infinity);
 let stamp=-Infinity;
 ren.shadowMap.autoUpdate=false;
 ren.render=function(scene,camera){
  if(scene===sc&&ren.shadowMap.enabled){
   const now=performance.now(),moved=last.distanceToSquared(dl.target.position);
   if(now-stamp>=32||moved>4||!dl.shadow.map){
    ren.shadowMap.needsUpdate=true;stamp=now;last.copy(dl.target.position)
   }
  }
  return render(scene,camera)
 }
})();
