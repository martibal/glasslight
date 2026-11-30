import type {Object3D,Material,Texture,BufferGeometry} from 'three';
export function disposeTree(root:Object3D,shared:ReadonlySet<Texture>=new Set()){
 const geometries=new Set<BufferGeometry>(),materials=new Set<Material>(),textures=new Set<Texture>();
 root.traverse(object=>{
  const mesh=object as Object3D & {geometry?:BufferGeometry;material?:Material|Material[]};
  if(mesh.geometry)geometries.add(mesh.geometry);
  if(mesh.material)for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   materials.add(mat);
   for(const value of Object.values(mat))if(value&&typeof value==='object'&&value.isTexture&&!shared.has(value))textures.add(value);
  }
 });
 root.removeFromParent();
 geometries.forEach(g=>g.dispose());materials.forEach(mat=>mat.dispose());textures.forEach(tex=>tex.dispose());
}
