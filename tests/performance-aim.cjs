const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'..')+path.sep,T=require(base+'three.js');
const ctx=vm.createContext({THREE:T,console,performance,sc:new T.Scene(),Vista:{round:()=>new T.BoxGeometry()},window:null});
ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
const file=f=>run(fs.readFileSync(base+f,'utf8'));
file('artisan.js');
run(`const CH={gold:new THREE.MeshPhongMaterial()},HALOM=new THREE.SpriteMaterial(),
 chestRay=new THREE.CylinderGeometry(.085,.29,25,12,1,true),softRay=new THREE.MeshBasicMaterial({transparent:true});
 const add=(g,m,x,y,z,p)=>{const o=new THREE.Mesh(g,m);if(!m.transparent&&!m.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);p.add(o);return o};`);
const up=fs.readFileSync(base+'upgrade.js','utf8');
run('let chestTemplate;\n'+up.slice(up.indexOf('window.mkChest=function(){'),up.indexOf('// Легендарный сундук:')));
file('chest-batch.js');
run(`const original=mkChest();original.g.updateMatrixWorld(true);
 const proxy=ChestBatch.create(original),camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
 camera.position.set(4,4,9);camera.lookAt(0,1,0);camera.updateMatrixWorld(true);
 const chests=new Set([proxy]);sc.add(proxy.g);
 proxy.g.position.set(1,0,-2);proxy.g.rotation.y=.54;proxy.lid.rotation.x=-1.2;
 ChestBatch.update(chests,camera);sc.updateMatrixWorld(true);
 globalThis.batches=sc.children.filter(m=>m.isInstancedMesh);
 globalThis.proxy=proxy;globalThis.original=original;globalThis.camera=camera;globalThis.chests=chests;`);
const {batches,proxy,original,camera,chests}=ctx;
assert(batches.length>=4);assert(batches.every(b=>b.count===1));
const ref=original.g.clone(true);ref.position.copy(proxy.g.position);ref.rotation.copy(proxy.g.rotation);
ref.getObjectByName('cap').rotation.x=proxy.lid.rotation.x;ref.updateMatrixWorld(true);
function role(obj){for(let p=obj;p;p=p.parent){if(p.name==='ray')return 'glow';if(p.name==='cap')return 'lid'}return 'body'}
const meshes=[];ref.traverse(o=>{if(o.isMesh)meshes.push(o)});
function bounds(objects,instance){
 const box=new T.Box3(),v=new T.Vector3();
 for(const o of objects){
  const pos=o.geometry.getAttribute('position'),mat=instance||o.matrixWorld;
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mat);box.expandByPoint(v)}
 }return box;
}
for(const b of batches){
 const r=b.name.split(' · ')[1],src=meshes.filter(m=>role(m)===r&&m.material===b.material&&m.castShadow===b.castShadow&&m.receiveShadow===b.receiveShadow);
 assert(src.length>0,'missing source '+r);
 const mat=new T.Matrix4();b.getMatrixAt(0,mat);
 const a=bounds(src),z=bounds([b],mat);
 assert(a.min.distanceTo(z.min)<.0001&&a.max.distanceTo(z.max)<.0001,'bounds mismatch '+r+' '+a.min.distanceTo(z.min)+' '+a.max.distanceTo(z.max));
 const origTriangles=src.reduce((n,m)=>n+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3,0);
 assert.equal(b.geometry.index.count/3,origTriangles,'triangles '+r);
}
console.log('Chest geometry and animated transforms match:',meshes.length,'meshes ->',batches.length,'instanced batches');
const body=batches.find(m=>m.name.endsWith('body')),lid=batches.find(m=>m.name.endsWith('lid'));
const matrix=o=>{const m=new T.Matrix4();o.getMatrixAt(0,m);return m};
const initial=matrix(body),closed=matrix(lid),version=body.instanceMatrix.version;
run('ChestBatch.update(chests,camera)');assert.equal(body.instanceMatrix.version,version);
run('proxy.fxLift=2.82;proxy.fxTilt=.05;ChestBatch.update(chests,camera)');
assert(Math.abs(matrix(body).elements[13]-2.82)<.0001);assert(!matrix(lid).equals(closed));
run('proxy.lid.rotation.x=-1.9;proxy.fxTilt=proxy.fxLift=0;ChestBatch.update(chests,camera)');
assert(matrix(body).equals(initial));assert(!matrix(lid).equals(closed));
console.log('Lift, descent, lid and static cache passed');
run(`proxy.g.position.set(5000,0,0);ChestBatch.update(chests,camera);`);
assert(batches.every(b=>b.count===0));
console.log('Chest frustum culling passed');
const aim=vm.createContext({THREE:T,cam:new T.PerspectiveCamera(60,16/9,.1,1000),pl:new T.Group(),GameSpace:{contact:()=>null},window:null});
aim.window=aim;vm.runInContext(fs.readFileSync(base+'aim-view.js','utf8'),aim);
let max=0;
for(const q of [[0,2,5,0,1,-1],[15,20,-4,11,18,-20],[-4,1,3,10,2,7]]){
 aim.cam.position.set(...q.slice(0,3));aim.cam.lookAt(...q.slice(3));aim.pl.position.set(1,0,0);
 const view=vm.runInContext('AimView.sample()',aim);
 const point=view.origin.clone().addScaledVector(view.direction,30).project(aim.cam);
 max=Math.max(max,Math.abs(point.x),Math.abs(point.y));
 assert(Math.abs(point.x)<1e-10&&Math.abs(point.y)<1e-10,'off-center projectile');
 aim.view=view;
 const dirs=vm.runInContext('AimView.directions(view,8,.07)',aim);
 assert(dirs[0].distanceTo(view.direction)<1e-10);
 for(const d of dirs)assert(Math.abs(d.length()-1)<1e-10);
}
aim.GameSpace.contact=()=>({t:1});
const blocked=vm.runInContext('AimView.sample()',aim);
assert(blocked.blocked&&blocked.origin.distanceTo(blocked.body)<1e-10);
console.log('Camera-aligned aim, spread and cover checks passed; maximum NDC error:',max);
