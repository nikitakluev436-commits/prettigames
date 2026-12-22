// Sandstone settlements on the southern islands. Shared meshes and painted
// materials are instanced per site. All walkable slabs use the terrain's floor
// index, and walls use the same collision boxes as the rest of the world.
const DesertWorld=(()=>{
 const T=THREE,sites=[],box=new T.BoxGeometry(),column=new T.CylinderGeometry(.5,.5,1,10),
  gem=new T.OctahedronGeometry(.5),roof=new T.CylinderGeometry(.25,.71,1,4),
  tmp=new T.Object3D(),color=new T.Color();
 let built=false,seed=713291;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const sandstone=0xe8ad68,light=0xffda91,edge=0xad6041,base=0xba7950,
  tile=0x208f97,blue=0x316b8a,wood=0x895137,gold=0xf5bf52,cloth=0xd45849;
 function paintedStone(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');c.fillStyle='#f5e9d6';c.fillRect(0,0,256,256);
  for(let row=0;row<8;row++)for(let j=-1;j<5;j++){
   const x=j*64+(row%2?32:0),y=row*32,v=214+Math.floor(random()*25);
   c.fillStyle='rgb('+v+','+(v-5)+','+(v-13)+')';c.fillRect(x+1,y+1,62,30);
   c.fillStyle='#ffffff25';c.fillRect(x+2,y+2,60,2);
   c.fillStyle='#74432a38';c.fillRect(x,y+30,64,2);c.fillRect(x,y,1,32);
   if(random()<.36){
    const u=x+8+random()*42;c.strokeStyle='#8c634844';c.lineWidth=1;c.beginPath();
    c.moveTo(u,y+2);c.lineTo(u+3,y+8);c.lineTo(u+1,y+13);c.stroke()
   }
  }
  for(let i=0;i<3800;i++){
   c.fillStyle=random()<.5?'#79553918':'#fff6d827';
   c.fillRect(random()*256,random()*256,1+random()*3,1)
  }
  const tex=new T.CanvasTexture(canvas);tex.encoding=T.sRGBEncoding;tex.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());return tex
 }
 // A single tapered masonry block, repeated around each arch.
 function archBlock(){
  const s=new T.Shape(),a=Math.PI/11,gap=.014,ri=1,ro=1.25;
  s.moveTo(ri*Math.cos(gap),ri*Math.sin(gap));
  s.lineTo(ro*Math.cos(gap),ro*Math.sin(gap));
  s.absarc(0,0,ro,gap,a-gap,false);
  s.lineTo(ri*Math.cos(a-gap),ri*Math.sin(a-gap));
  s.absarc(0,0,ri,a-gap,gap,true);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false,curveSegments:3});g.translate(0,0,-.25);return g
 }
 const labels=['Караванный двор','Врата Солнца','Лазурный оазис','Стражи песков','Медный базар','Соляной дозор','Золотой караван','Колодец звёзд'];
 function valid(x,z){
  const y=H(x,z);
  if(z<413||z>750||x< -470||x>420||y<1.7||y>25||Trails.distance(x,z)<20)return false;
  if(POI.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+17))return false;
  if(Math.abs(x+102)<41&&Math.abs(z-630)<34)return false;
  if(sites.some(s=>Math.hypot(s.x-x,s.z-z)<36))return false;
  if(STRUCTURE_CHEST_SPOTS.some(([u,v])=>Math.abs(u-x)<15&&Math.abs(v-z)<12))return false;
  let lo=Infinity,hi=-Infinity;
  for(const u of [-13,-6,0,6,13])for(const v of [-10,-5,0,5,10]){
   const a=x+u,b=z+v,h=H(a,b);lo=Math.min(lo,h);hi=Math.max(hi,h);
   if(h<1.2||Trails.distance(a,b)<7)return false;
   if(FrontierWorld.boxNear(a,b).some(q=>!q.inactive&&x+13>q[0]&&x-13<q[1]&&z+10>q[2]&&z-10<q[3]))return false;
   if(FrontierWorld.circleNear(a,b).some(q=>!q.inactive&&Math.abs(q[0]-x)<13+q[2]&&Math.abs(q[1]-z)<10+q[2]))return false
  }
  return hi-lo<3.2?{y:hi+.14,low:lo}:null
 }
 function construct(x,z,id,materials,arch,ground){
  const y=ground.y,root=new T.Group(),bins=new Map();
  root.position.set(x,y,z);root.updateMatrix();root.matrixAutoUpdate=false;sc.add(root);
  function put(geo,material,col,u,h,v,w,ht,d,rx=0,ry=0,rz=0,ch=null){
   const key=geo.uuid+'|'+material.uuid;
   if(!bins.has(key))bins.set(key,{geo,material,parts:[]});
   tmp.position.set(u,h,v);tmp.scale.set(w,ht,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();
   bins.get(key).parts.push([tmp.matrix.clone(),color.setHex(col).clone(),ch])
  }
  const b=(c,u,h,v,w,ht,d,rx=0,ry=0,rz=0,mat=materials.stone,ch=null)=>put(box,mat,c,u,h,v,w,ht,d,rx,ry,rz,ch);
  const solid=(u,h,v,w,ht,d)=>HarborWorld.solid(x+u,y+h,z+v,w,ht,d);
  const top=(u,h,v,w,d)=>HarborWorld.top(x+u,y+h,z+v,w,d);
  const chunk=(hp=100)=>{const ch={parts:[],cols:[],floor:null,hp};Districts.register(ch);return ch};
  function collider(ch,u,h,v,w,ht,d){
   const q=solid(u,h,v,w,ht,d);q.chunk=ch;q[5]=q[6]=ch.hp;ch.cols.push(q)
  }
  const wall=(c,u,h,v,w,ht,d,ch=chunk())=>{
   b(c,u,h,v,w,ht,d,0,0,0,materials.stone,ch);collider(ch,u,h,v,w,ht,d);return ch
  };
  const attached=(ch,c,u,h,v,w,ht,d,mat=materials.trim)=>b(c,u,h,v,w,ht,d,0,0,0,mat,ch);
  const stash=(u,h,v)=>STRUCTURE_CHEST_SPOTS.push([x+u,z+v,y+h]);
  const ornament=(u,h,v,w)=>{b(edge,u,h,v,w,.22,.12);b(gold,u,h+.06,v+.08,w,.055,.08,0,0,0,materials.trim)};
  function archway(u,v,scale=1){
   const r=1.33*scale,spring=2.45*scale,ch=chunk(140);
   for(const side of [-1,1]){
    wall(sandstone,u+side*(r+.48*scale),spring/2,v,.96*scale,spring,1.1*scale,ch);
    attached(ch,light,u+side*(r+.48*scale),.22*scale,v,1.14*scale,.44*scale,1.25*scale);
    attached(ch,edge,u+side*(r+.48*scale),spring-.05*scale,v,1.09*scale,.22*scale,1.2*scale)
   }
   for(let k=0;k<11;k++){
    const a=k*Math.PI/11,beta=(k+1)*Math.PI/11;
    put(arch,materials.stone,k===5?light:k%2?sandstone:light,u,spring,v,r,r,2.2*scale,0,0,a,ch);
    const xs=[],ys=[];
    for(const t of [a,beta])for(const rad of [r,r*1.25]){xs.push(Math.cos(t)*rad);ys.push(Math.sin(t)*rad)}
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    collider(ch,u+(x0+x1)/2,spring+(y0+y1)/2,v,x1-x0,y1-y0,1.1*scale)
   }
   attached(ch,gold,u,spring+r*1.30,v+.09,.34*scale,.32*scale,1.2*scale)
  }
  function tower(u,v,h){
   const ch=wall(sandstone,u,h/2,v,3.2,h,3.2,chunk(135));
   for(const q of [.38,h-.35])attached(ch,light,u,q,v,3.55,.24,3.55);
   attached(ch,edge,u,h+.02,v,3.75,.26,3.75);
   ch.floor=top(u,h+.15,v,3.5,3.5);
   for(const s of [-1,1]){
    for(let k=-1;k<=1;k++){
     attached(ch,light,u+k*1.22,h+.47,v+s*1.61,.71,.69,.49);
     if(k===0)attached(ch,light,u+s*1.61,h+.47,v,.49,.69,.71)
    }
    attached(ch,blue,u,h*.66,v+s*1.61,.55,1.15,.045);
    attached(ch,gold,u,h*.66+.6,v+s*1.65,.77,.11,.14)
   }
  }
  function stall(u,v,shade){
   const ch=chunk(75);
   for(const a of [-1,1])for(const d of [-1,1]){
    attached(ch,wood,u+a*1.58,1.72,v+d*1.3,.18,3.44,.18,materials.wood);
    collider(ch,u+a*1.58,1.72,v+d*1.3,.18,3.44,.18);
    attached(ch,gold,u+a*1.58,3.24,v+d*1.3,.29,.20,.29)
   }
   for(const s of [-1,1])for(let k=0;k<5;k++){
    b(k%2?light:shade,u+(k-2)*.76,3.56,v+s*.86,.77,.16,1.89,s*.24,0,0,materials.trim,ch)
   }
   wall(wood,u,.43,v-1.04,2.75,.86,.56,ch);
   attached(ch,light,u,.89,v-1.04,2.9,.13,.68);
   for(let j=-2;j<=2;j++)put(gem,materials.trim,j%2?gold:tile,u+j*.44,1.04,v-1.04,.27,.27,.27,0,0,0,ch)
  }
  // Foundation and paving sit at one elevation with a shallow approach.
  const depth=Math.max(1.1,y-ground.low+.75);
  b(base,0,-depth/2-.04,0,26,depth,20);
  solid(0,-depth/2-.04,0,26,depth,20);
  b(light,0,-.05,0,26.25,.18,20.2);
  const approach=H(x,z+17),rise=Math.max(0,y+.04-approach);
  const steps=Math.min(14,Math.max(2,Math.ceil(rise/.29)));
  for(let k=0;k<steps;k++){
   const v=10.1+(steps-k-.5)*.48,h=y+.04-rise*(steps-k-1)/steps;
   const bottom=Math.min(H(x,z+v)-.24,h-.20);
   b(light,0,(h+bottom)/2-y,v,3.8,h-bottom,.49);
   const q=HarborWorld.solid(x,(h+bottom)/2,z+v,3.8,h-bottom,.49);q.stair=true;
   HarborWorld.top(x,h,z+v,3.8,.49)
  }
  top(0,.04,0,26.25,20.2);
  for(const s of [-1,1]){
   b(edge,0,.055,s*9.72,25.7,.035,.18);
   b(edge,s*12.8,.055,0,.18,.035,19.5)
  }
  for(let j=-10;j<=10;j++)for(const s of [-1,1]){
   put(gem,materials.trim,j%2?tile:gold,j*1.14,.075,s*9.36,.36,.07,.36)
  }
  if(id%4===0){
   archway(0,7.9,1.18);
   for(const s of [-1,1]){
    const sideWall=wall(sandstone,s*7.8,1.55,-.5,.55,3.1,13.2);
    wall(sandstone,s*7.8,1.55,-6.95,5.2,3.1,.55);
    stall(s*6.4,1.2,s>0?tile:cloth);
    attached(sideWall,edge,s*7.8,3.12,-.5,.75,.25,13.6)
   }
   for(const [u,v] of [[-10.5,-5],[-5,-5],[5,-5],[10.5,-5],[-10.5,5],[10.5,5],[-3,1],[3,1]])stash(u,.04,v)
  }else if(id%4===1){
   archway(0,4.8,1.55);
   for(const s of [-1,1]){
    tower(s*8.5,4.2,6.6);
    wall(sandstone,s*8.6,1.8,-2.6,.66,3.6,10.4);
    ornament(s*8.5,3.8,5.87,3.5)
   }
   wall(sandstone,0,1.28,-8.4,17.5,2.56,.62);
   for(let j=-7;j<=7;j+=1.4)b(light,j,2.69,-8.4,.84,.55,.66);
   for(const [u,v] of [[-6,-6],[-3,-6],[3,-6],[6,-6],[-6,0],[6,0],[-3,2],[3,2]])stash(u,.04,v)
  }else if(id%4===2){
   // A tiled basin, open pavilion and four shaded columns.
   b(edge,0,.22,-3,8.7,.4,6.4);solid(0,.22,-3,8.7,.4,6.4);
   b(tile,0,.44,-3,7.9,.05,5.6,0,0,0,materials.trim);
   for(let j=-3;j<=3;j++)b(0x79d9cc,j,.475,-3+Math.sin(j*2)*1.45,.73,.015,.055,0,0,0,materials.trim);
   for(const u of [-4.5,4.5])for(const v of [-6.5,.5]){
    put(column,materials.stone,light,u,2.1,v,.72,4.2,.72);
    solid(u,2.1,v,.72,4.2,.72);
    b(edge,u,.35,v,1.05,.7,1.05);b(gold,u,4.02,v,1.02,.22,1.02,0,0,0,materials.trim)
   }
   b(edge,0,4.26,-3,10.1,.34,8.25);
   put(roof,materials.trim,tile,0,5.18,-3,10.5,1.8,8.6,0,Math.PI/4,0);
   put(gem,materials.trim,gold,0,6.25,-3,.85,1.12,.85);
   for(const s of [-1,1])stall(s*8.7,3.4,s>0?cloth:tile);
   for(const [u,v] of [[-10,-6],[-7,-6],[7,-6],[10,-6],[-5,4],[5,4],[-2,7],[2,7]])stash(u,.04,v)
  }else{
   archway(0,-4.8,1.75);
   for(const s of [-1,1]){
    tower(s*8.7,-4.5,5.5);
    for(let k=0;k<3;k++)wall(sandstone,s*(10.1-k*.19),.55+k*.48,1.5-k*.28,1.1,1.1+k*.25,1.8);
    stall(s*6,3.1,s>0?tile:cloth)
   }
   for(const [u,v] of [[-6,-7],[-3,-7],[3,-7],[6,-7],[-9,7],[9,7],[-3,3],[3,3]])stash(u,.04,v)
  }
  for(const {geo,material,parts} of bins.values()){
   const m=new T.InstancedMesh(geo,material,parts.length);
   parts.forEach(([matrix,c,ch],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c);if(ch)ch.parts.push([m,i])});
   InstanceBounds.register(m);m.receiveShadow=true;root.add(m)
  }
  const sign=HarborWorld.batch(x,z,420);
  sign.label(labels[id],x,y+1.55,z+10.18,4.5,1.05,'#70482e','#ffe1a1');sign.done();
  sites.push({x,z,name:labels[id],y})
 }
 function build(){
  if(built)return;built=true;
  const materials={
   stone:new T.MeshLambertMaterial({color:0xffffff,map:paintedStone()}),
   wood:new T.MeshLambertMaterial({color:0xffffff}),
   trim:new T.MeshLambertMaterial({color:0xffffff})
  },arch=archBlock();
  const seeds=[[-150,582],[-38,595],[-18,645],[-202,546],[66,561],[-212,628],[138,582],[33,690]];
  const candidates=[];
  for(let x=-465;x<=420;x+=7)for(let z=416;z<=746;z+=7){
   const ground=valid(x,z);if(ground)candidates.push({x,z,ground})
  }
  for(let id=0;id<seeds.length;id++){
   const [a,b]=seeds[id];let best=null,score=Infinity;
   for(const c of candidates){
    if(sites.some(s=>Math.hypot(s.x-c.x,s.z-c.z)<40))continue;
    const cost=Math.hypot(c.x-a,c.z-b)+8*(c.ground.y-c.ground.low);
    if(cost<score){score=cost;best=c}
   }
   if(best)construct(best.x,best.z,id,materials,arch,best.ground)
  }
  FrontierWorld.invalidate()
 }
 function map(ctx,tc,big){
  ctx.save();for(const s of sites){
   const [x,y]=tc(s.x,s.z);ctx.fillStyle='#ffbb66';ctx.strokeStyle='#603b28';ctx.lineWidth=2;
   ctx.fillRect(x-3,y-3,6,6);ctx.strokeRect(x-3,y-3,6,6);
   if(big)islandLabel(ctx,s.name,x,y,'#ffe5af',true)
  }ctx.restore()
 }
 function contains(x,z,pad=0){
  return sites.some(s=>Math.abs(x-s.x)<13.5+pad&&z>s.z-10.5-pad&&z<s.z+17.5+pad)
 }
 return {build,map,contains,sites,get chestCount(){return sites.length*8}}
})();
