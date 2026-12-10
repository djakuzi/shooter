// Chamfered profile mesh. The collider remains the enclosing authored box.
export function beveledBox(B,scene,name,w,h,d,bevel=.04){
 const b=Math.min(bevel,w*.22,h*.22,d*.22);
 if(b<.008)return B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
 const hx=w/2,hz=d/2,hy=h/2;
 function ring(y,cut,inset){
  const x=hx-inset,z=hz-inset,c=Math.min(cut,x*.55,z*.55);
  return [[-x+c,y,-z],[x-c,y,-z],[x,y,-z+c],[x,y,z-c],[x-c,y,z],[-x+c,y,z],[-x,y,z-c],[-x,y,-z+c]];
 }
 const r=[ring(-hy,b*.45,b*.65),ring(-hy+b,b,0),ring(hy-b,b,0),ring(hy,b*.45,b*.65)];
 const positions=[],indices=[],normals=[],uvs=[];
 function face(vs){
  const [a,c,d]=vs,ab=c.map((v,i)=>v-a[i]),ac=d.map((v,i)=>v-a[i]);
  let n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  const length=Math.hypot(...n)||1;n=n.map(v=>v/length);
  const mid=vs.reduce((acc,p)=>acc.map((v,i)=>v+p[i]/vs.length),[0,0,0]);
  if(n.reduce((a,v,i)=>a+v*mid[i],0)<0){vs=[...vs].reverse();n=n.map(v=>-v);}
  const index=positions.length/3,axis=Math.abs(n[1])>.75?[0,2]:Math.abs(n[0])>Math.abs(n[2])?[2,1]:[0,1];
  for(const p of vs){
   positions.push(...p);normals.push(...n);uvs.push(p[axis[0]]*.42+.5,p[axis[1]]*.42+.5);
  }
  // Babylon's default left-handed mesh winding.
  for(let i=1;i<vs.length-1;i++)indices.push(index,index+i+1,index+i);
 }
 for(let k=0;k<3;k++)for(let i=0;i<8;i++){const j=(i+1)%8;face([r[k][i],r[k][j],r[k+1][j],r[k+1][i]]);}
 face(r[0]);face(r[3]);
 const mesh=new B.Mesh(name,scene),data=new B.VertexData();
 data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;data.applyToMesh(mesh);
 return mesh;
}
