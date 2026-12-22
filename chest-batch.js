// Shared, indexed chest geometry. Keep the full model and its individual lid
// animation, while sending visible bodies, lids and beams in a few draw calls.
const ChestBatch=(()=>{
 const T=THREE,frustum=new T.Frustum(),projection=new T.Matrix4(),sphere=new T.Sphere();
 const local=new T.Matrix4(),lifted=new T.Matrix4(),tilt=new T.Matrix4();
 const roles = ['body','lid','glow'].map(name=>({name,parts:[],slots:[],count:0}));
 let parts=[],capacity=0,ready=false;
 function merge(list){
  const names=['position','normal','uv','color'],out=new T.BufferGeometry();
  const count=list.reduce((n,g)=>n+g.getAttribute('position').count,0);
  for(const key of names){
   const attrs=list.map(g=>g.getAttribute(key)),size=attrs.find(Boolean)?.itemSize;
   if(!size)continue;
   const data=new Float32Array(count*size);
   let at=0;
   for(let i=0;i<list.length;i++){
    const n=list[i].getAttribute('position').count*size;
    if(attrs[i])data.set(attrs[i].array,at);else if(key==='color')data.fill(1,at,at+n);
    at+=n
   }
   out.setAttribute(key,new T.BufferAttribute(data,size))
  }
  // Merge only vertices whose complete attributes are identical. This keeps
  // hard edges, vertex colours and UV seams intact.
  const keys=Object.keys(out.attributes),attrs=keys.map(k=>out.getAttribute(k));
  const bits=attrs.map(a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length));
  const unique=new Map(),values=keys.map(()=>[]),indices=[];
  for(let i=0;i<count;i++){
   let key='';
   for(let k=0;k<attrs.length;k++)for(let j=0;j<attrs[k].itemSize;j++)key+=bits[k][i*attrs[k].itemSize+j]+',';
   let index=unique.get(key);
   if(index===undefined){
    index=unique.size;unique.set(key,index);
    for(let k=0;k<attrs.length;k++)for(let j=0;j<attrs[k].itemSize;j++)values[k].push(attrs[k].array[i*attrs[k].itemSize+j])
   }
   indices.push(index)
  }
  for(let k=0;k<keys.length;k++)out.setAttribute(keys[k],new T.Float32BufferAttribute(values[k],attrs[k].itemSize));
  out.setIndex(indices);out.computeBoundingSphere();return out
 }
 function prepare(t){
  if(ready)return;
  t.g.updateMatrixWorld(true);
  const invRoot=t.g.matrixWorld.clone().invert(),invLid=t.lid.matrixWorld.clone().invert();
  const invGlow=t.glow.matrixWorld.clone().invert(),groups=new Map();
  function within(o,parent){for(let p=o;p;p=p.parent)if(p===parent)return true;return false}
  t.g.traverse(o=>{
   if(!o.isMesh)return;
   const role=within(o,t.glow)?'glow':within(o,t.lid)?'lid':'body';
   const key=role+'|'+o.material.uuid+'|'+Number(o.castShadow)+'|'+Number(o.receiveShadow);
   if(!groups.has(key))groups.set(key,{role,material:o.material,cast:o.castShadow,receive:o.receiveShadow,geos:[]});
   const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   local.multiplyMatrices(role==='lid'?invLid:role==='glow'?invGlow:invRoot,o.matrixWorld);
   geo.applyMatrix4(local);groups.get(key).geos.push(geo)
  });
  parts=[...groups.values()].map(q=>({...q,geometry:merge(q.geos),geos:null,mesh:null}));
  for(const role of roles)role.parts=parts.filter(p=>p.role===role.name);
  ready=true
 }
 function create(t){
  prepare(t);
  const g=new T.Group(),lid=new T.Group(),glow=new T.Group();
  lid.position.copy(t.lid.position);lid.quaternion.copy(t.lid.quaternion);lid.scale.copy(t.lid.scale);lid.name='chest-lid';
  glow.position.copy(t.glow.position);glow.quaternion.copy(t.glow.quaternion);glow.scale.copy(t.glow.scale);glow.name='chest-glow';
  for(const o of t.glow.children)if(o.isSprite)glow.add(o.clone());
  g.add(lid,glow);g.userData.chestBatched=true;return {g,lid,glow}
 }
 function ensure(n){
  if(capacity>=n)return;
  capacity=Math.max(64,2**Math.ceil(Math.log2(n)));
  for(const role of roles)role.slots.length=0;
  for(const p of parts){
   if(p.mesh){sc.remove(p.mesh);p.mesh.dispose?.()}
   const m=p.mesh=new T.InstancedMesh(p.geometry,p.material,capacity);
   m.name='Chest batch · '+p.role;m.frustumCulled=false;m.castShadow=p.cast;m.receiveShadow=p.receive;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;sc.add(m)
  }
 }
 // Per-slot copies let camera movement reorder the visible list. If the same
 // transform occupies the slot, its GPU data is already current.
 function append(role, transform){
  const i=role.count++;
  const previous=role.slots[i];
  if(previous&&previous.equals(transform))return;
  if(previous)previous.copy(transform);else role.slots[i]=transform.clone();
  role.firstChange=Math.min(role.firstChange,i);
  role.lastChange=i;
  for(const part of role.parts)part.mesh.setMatrixAt(i,transform)
 }
 function finish(role){
  for(const part of role.parts){
   const mesh=part.mesh;
   mesh.count=role.count;mesh.visible=role.count>0;
   if(role.lastChange<0)continue;
   const attribute=mesh.instanceMatrix,range=attribute.updateRange;
   // Include pending writes when a shadow pass or a hidden mesh skips upload.
   const start=role.firstChange*16,end=(role.lastChange+1)*16;
   const oldEnd=range.count>0?range.offset+range.count:0;
   range.offset=range.count>0?Math.min(start,range.offset):start;
   range.count=Math.max(end,oldEnd)-range.offset;
   attribute.needsUpdate=true
  }
 }
 function update(chests,camera){
  if(!ready)return;
  ensure(chests.size||1);
  for(const role of roles){role.count=0;role.firstChange=Infinity;role.lastChange=-1}
  camera.updateMatrixWorld(true);
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projection);
  for(const c of chests){
   const g=c.g;
   if(!g.visible)continue;
   if(!g.userData.chestBatched){if(c.fxBase!=null)g.position.y=c.fxBase+(c.fxLift||0);continue}
   const pos=g.position;
   sphere.center.set(pos.x,pos.y+.8+(c.fxLift||0),pos.z);sphere.radius=6;
   const body=frustum.intersectsSphere(sphere);
   sphere.center.y=pos.y+7;sphere.radius=7.5;
   const glow=c.glow.visible&&frustum.intersectsSphere(sphere);
   if(!body&&!glow)continue;
   // World transforms for a placed chest are constant until it moves or opens.
   // Reuse the exact matrices in every draw pass, including distant instances.
   const key=c.placement;
   if(!key||!key.p.equals(pos)||!key.q.equals(g.quaternion)||!key.s.equals(g.scale)){
    g.updateMatrix();c.glow.updateMatrix();c.lid.updateMatrix();
    c.placement={p:pos.clone(),q:g.quaternion.clone(),s:g.scale.clone(),
     glow:new T.Matrix4().multiplyMatrices(g.matrix,c.glow.matrix),
     lid:new T.Matrix4().multiplyMatrices(g.matrix,c.lid.matrix),angle:c.lid.rotation.x}
   }
   const fixed=c.placement;
   if(body){
    if(c.fxTilt||c.fxLift){
     lifted.copy(g.matrix);if(c.fxTilt)lifted.multiply(tilt.makeRotationZ(c.fxTilt));lifted.elements[13]+=c.fxLift||0;
     append(roles[0],lifted);
     c.lid.updateMatrix();append(roles[1],local.multiplyMatrices(lifted,c.lid.matrix))
    }else{
     if(fixed.angle!==c.lid.rotation.x){
      fixed.angle=c.lid.rotation.x;c.lid.updateMatrix();fixed.lid.multiplyMatrices(g.matrix,c.lid.matrix)
     }
     append(roles[0],g.matrix);append(roles[1],fixed.lid)
    }
   }
   if(glow)append(roles[2],fixed.glow)
  }
  for(const role of roles)finish(role)
 }
 return {create,update}
})();
