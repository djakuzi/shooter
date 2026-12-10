// Narrow loader for the project's checked-in, generated glTF 2.0 mesh.
// Not a general glTF importer: only embedded float32 POSITION/NORMAL triangles,
// one mesh and identity node transform. No external URIs or scripts.
export async function loadRelay(B,scene,url){
 const response=await fetch(url);if(!response.ok)throw Error('Relay asset unavailable');
 const g=await response.json(),uri=g.buffers?.[0]?.uri;
 if(g.asset?.version!=='2.0'||g.meshes?.length!==1||typeof uri!=='string'||!uri.startsWith('data:application/octet-stream;base64,')||uri.length>500000)throw Error('Invalid relay asset');
 const raw=Uint8Array.from(atob(uri.split(',')[1]),c=>c.charCodeAt(0));
 const root=new B.TransformNode('authored-relay',scene);root.position.y=5.8;
 const materials=[];
 try{
  const read=id=>{
   const a=g.accessors[id],v=g.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0);
   if(a.componentType!==5126||a.type!=='VEC3'||v.buffer!==0||a.count*12>v.byteLength||offset+a.count*12>raw.length)throw Error('Invalid relay vertex buffer');
   const d=new DataView(raw.buffer,offset,a.count*12),out=[];
   for(let i=0;i<a.count*3;i++){const value=d.getFloat32(i*4,true);if(!Number.isFinite(value))throw Error('Nonfinite vertex');out.push(i%3===2?-value:value);}
   return out;
  };
  for(const p of g.meshes[0].primitives){
   const positions=read(p.attributes.POSITION),normals=read(p.attributes.NORMAL);
   if(p.mode!==4||positions.length!==normals.length||positions.length%9)throw Error('Invalid triangle stream');
   const indices=[];for(let i=0;i<positions.length/3;i+=3)indices.push(i,i+2,i+1);
   const mesh=new B.Mesh('relay-art-'+p.material,scene);mesh.parent=root;
   const data=new B.VertexData();data.positions=positions;data.normals=normals;data.indices=indices;data.applyToMesh(mesh);
   const src=g.materials[p.material],m=new B.PBRMaterial('relay-asset-'+src.name,scene),r=src.pbrMetallicRoughness;
   m.albedoColor=B.Color3.FromArray(r.baseColorFactor);m.metallic=r.metallicFactor;m.roughness=r.roughnessFactor;m.backFaceCulling=false;
   if(src.emissiveFactor)m.emissiveColor=B.Color3.FromArray(src.emissiveFactor);
   materials.push(m);mesh.material=m;mesh.receiveShadows=true;mesh.isPickable=false;
  }
  return {root,materials};
 }catch(e){root.dispose(false,true);throw e;}
}
