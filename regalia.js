// Shared material and animation pools for the new cosmetics.
window.Regalia=(()=>{
 const T=THREE,paints=new WeakMap(),vehicles=new Map(),mat=new Map(),die=new T.OctahedronGeometry(1);
 function metal(color){
  if(!mat.has(color))mat.set(color,new T.MeshBasicMaterial({color}));
  return mat.get(color)
 }
 function repaint(root,o,clone=false){
  const mesh=root.children.find(m=>m.geometry?.attributes?.color&&m.isMesh);
  if(!mesh)return;
  if(clone)mesh.geometry=mesh.geometry.clone();
  const a=mesh.geometry.attributes.color;
  if(!paints.has(a))paints.set(a,a.array.slice());
  const base=paints.get(a);a.array.set(base);
  if(o){
   const c=o.palette.map(v=>new T.Color(v));
   for(let i=0;i<a.count;i++){
    const r=base[i*3],g=base[i*3+1],b=base[i*3+2];
    if(o.kind==='bus'){
     if(r>g*1.7||b>r*1.8){const v=c[r>g?0:1];a.setXYZ(i,v.r,v.g,v.b)}
    }else{
     const j=Math.floor(i/6)%7;
     if(j===1||j===2||j===4){const v=c[j===1?1:j===2?2:0];a.setXYZ(i,v.r,v.g,v.b)}
    }
   }
  }
  a.needsUpdate=true
 }
 function vehicle(o){
  if(vehicles.has(o.id))return vehicles.get(o.id);
  let g;
  if(o.kind==='car')g=Rally.preview(o.color);
  if(o.kind==='boat'){g=Travel.boats[0].g.clone();repaint(g,o,true)}
  if(o.kind==='bus'){g=skyGalleon().g;sc.remove(g);repaint(g,o)}
  g.visible=true;g.rotation.set(.23,0,0);g.position.set(0,0,0);g.scale.setScalar(1);
  const b=new T.Box3().setFromObject(g),size=b.getSize(new T.Vector3());
  const scale=2.14/Math.max(size.x,size.y,size.z);
  g.scale.setScalar(scale);g.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-scale);
  vehicles.set(o.id,g);return g
 }
 const ring=new T.Mesh(new T.RingGeometry(.87,1,48),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
 ring.rotation.x=-Math.PI/2;ring.visible=false;sc.add(ring);
 const dots=new T.InstancedMesh(die,new T.MeshBasicMaterial({color:0xffffff}),42);
 dots.frustumCulled=false;dots.visible=false;sc.add(dots);
 const temp=new T.Object3D(),coords=Array.from({length:42},()=>new T.Vector3());
 let time=1,last=0,count=0,cursor=0,wake,landing;
 function stop(){ring.visible=dots.visible=false;count=cursor=0;time=1}
 function start(){
  stop();repaint(BUS.g,Plunder.look('bus'));
  for(const q of Travel.boats)repaint(q.g,Plunder.look('boat'));
  wake=Plunder.look('wake');landing=Plunder.look('land');
  if(wake){const colors=wake.palette.map(c=>new T.Color(c));for(let i=0;i<42;i++)dots.setColorAt(i,colors[i%3]);dots.instanceColor.needsUpdate=true}
 }
 function land(p){
  if(!landing||time<.4)return;
  time=0;ring.position.copy(p);ring.position.y+=.09;ring.material.color.setHex(landing.color);
  burst(p.x,p.y+.1,p.z,landing.color,10)
 }
 function tick(dt){

  if(time<.62){
   time+=dt;ring.visible=time<.62;ring.scale.setScalar(.24+time*5.3);ring.material.opacity=Math.max(0,1-time/.62)
  }
  if(!wake)return;
  const g=Rally.driverCar;
  last+=dt;if(last<.026)return;last=0;
  if(g&&Math.abs(Rally.speed)>4){
   for(const s of [-1,1]){
    coords[cursor].set(s*.83,.3,-2.27).applyQuaternion(g.quaternion).add(g.position);
    cursor=(cursor+1)%42;count=Math.min(42,count+1)
   }
  }else count=Math.max(0,count-2);
  dots.visible=!!count;if(!count)return;
  for(let j=0;j<count;j++){
   temp.position.copy(coords[(cursor+41-j)%42]);const s=.14*(1-j/43);
   temp.scale.set(s,s*.63,s*1.4);temp.updateMatrix();dots.setMatrixAt(j,temp.matrix)
  }
  dots.count=count;dots.instanceMatrix.needsUpdate=true
 }
 function hero(rig,t,preview){
  if(!rig)return;
  const o=preview?.kind==='style'?preview:Plunder.look('style');
  if(!o){if(rig.sigil)rig.sigil.visible=false;return}
  const wins=Logbook.data.wins,level=1+Number(wins>=1)+Number(wins>=3)+Number(wins>=10);
  if(!rig.sigil||rig.sigil.userData.style!==o.id){
   if(rig.sigil)rig.root.remove(rig.sigil);
   const g=rig.sigil=new T.Group();rig.root.add(g);g.userData.style=o.id;
   for(let j=0;j<18;j++)g.add(new T.Mesh(die,metal(o.palette[j%3])))
  }
  const g=rig.sigil;g.visible=true;
  for(let j=0;j<18;j++){
   const a=t*.93+j*2.4,m=g.children[j];m.visible=j<2+4*level;if(!m.visible)continue;
   m.position.set(.54*Math.cos(a),.13+((j*.43+t*.38)%1)*1.94,.53*Math.sin(a));
   m.rotation.y=a;m.scale.set(.026,.038+.035*Math.abs(Math.sin(a)),.026)
  }
 }
 function loading(el){const o=Plunder.look('loading');if(o)el.style.background='linear-gradient(#07153177,#071531cb),url('+o.art+') center/cover'}
 function apply(){
  const frame=Plunder.look('frame'),face=document.getElementById('face');
  if(face)face.style.boxShadow=frame?'0 0 0 3px '+frame.palette[2]+',0 0 0 6px '+frame.palette[0]+',0 0 24px '+frame.palette[1]:'';
  const music=Plunder.look('track');window.MatchMusic.select(music?'sfx/harbor-'+music.v+'.mp3':'sfx/music.mp3');
  Fleet.invalidate();window.Market?.refresh()
 }
 return {start,stop,land,tick,hero,loading,apply,vehicle};
})();
