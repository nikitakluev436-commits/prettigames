// Three r128 tests a mesh's shared geometry, which describes only one instance.
// Use a separate local bound for each static batch, including in shadow passes.
const InstanceBounds = (() => {
 const originalTest = THREE.Frustum.prototype.intersectsObject;
 THREE.Frustum.prototype.intersectsObject = function (mesh) {
  if (!mesh.instanceBounds) return originalTest.call(this, mesh);
  const bounds=mesh.instanceBounds;
  if (!bounds.matrix.equals(mesh.matrixWorld)) {
   bounds.matrix.copy(mesh.matrixWorld);
   bounds.world.copy(bounds.local).applyMatrix4(mesh.matrixWorld);
  }
  return this.intersectsBox(bounds.world);
 };

 const transform = new THREE.Matrix4(), piece = new THREE.Box3();
 function register(mesh, alternateGeometry) {
  const bounds = new THREE.Box3(), source = new THREE.Box3();
  for (const geometry of [mesh.geometry, alternateGeometry]) {
   if (!geometry) continue;
   if (!geometry.boundingBox) geometry.computeBoundingBox();
   source.union(geometry.boundingBox);
  }
  for (let i = 0; i < mesh.count; ++i) {
   mesh.getMatrixAt(i, transform);
   bounds.union(piece.copy(source).applyMatrix4(transform));
  }
  // Small padding covers roundoff at frustum edges. GPU instance matrices
  // above were read back from the actual Float32 attribute.
  bounds.expandByScalar(.01);
  mesh.instanceBounds = {local:bounds, world:bounds.clone(), matrix:new THREE.Matrix4()};
  mesh.frustumCulled = true;
 }
 return {register};
})();
