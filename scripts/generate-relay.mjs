import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export function generateRelay(){
 const groups={};
 const colors={shell:[.12,.18,.17,1],frame:[.30,.36,.33,1],ceramic:[.52,.38,.22,1],signal:[.95,.52,.13,1],black:[.045,.06,.055,1]};
 function tri(mat,a,b,c){
  const g=groups[mat]??={pos:[],norm:[]};
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;n=n.map(x=>x/l);
  g.pos.push(...a,...b,...c);g.norm.push(...n,...n,...n);
 }
 function quad(mat,a,b,c,d){tri(mat,a,b,c);tri(mat,a,c,d);}
 function box(mat,x,y,z,w,h,d,rot=0){
  const pts=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>[x+a*w/2*Math.cos(rot)+c*d/2*Math.sin(rot),y+b*h/2,z-a*w/2*Math.sin(rot)+c*d/2*Math.cos(rot)]);
  for(const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]])quad(mat,pts[a],pts[b],pts[c],pts[d]);
 }
 function torus(mat,r,t,y,n=24,m=6){
  const p=(a,b)=>[(r+t*Math.cos(b))*Math.cos(a),y+t*Math.sin(b),(r+t*Math.cos(b))*Math.sin(a)];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*2*Math.PI/n,b=j*2*Math.PI/m,aa=(i+1)*2*Math.PI/n,bb=(j+1)*2*Math.PI/m;quad(mat,p(a,b),p(a,bb),p(aa,bb),p(aa,b));}
 }
 function lathe(mat,x,z,profile,n=12){
  const p=(r,y,a)=>[x+r*Math.cos(a),y,z+r*Math.sin(a)];
  for(let i=0;i<profile.length-1;i++)for(let j=0;j<n;j++){
   const [r,y]=profile[i],[r2,y2]=profile[i+1],a=j*2*Math.PI/n,b=(j+1)*2*Math.PI/n;
   quad(mat,p(r,y,a),p(r2,y2,a),p(r2,y2,b),p(r,y,b));
  }
 }
 torus('frame',2.30,.105,.1);torus('signal',2.08,.044,-.12,24,4);
 lathe('shell',0,0,[[0,-.52],[.34,-.52],[.56,-.30],[.68,.04],[.52,.37],[.27,.45],[0,.45]]);
 lathe('ceramic',0,0,[[.15,-.7],[.25,-.61],[.16,-.52],[.25,-.44],[.15,-.35]]);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,co=Math.cos(a),si=Math.sin(a);
  box('shell',co*1.41,.03,si*1.41,1.52,.14,.15,-a);
  box('frame',co*2.15,.12,si*2.15,.49,.29,.45,-a);
  box('black',co*2.15,-.09,si*2.15,.46,.12,.40,-a);
  box('signal',co*2.29,-.10,si*2.29,.12,.065,.30,-a);
  lathe('ceramic',co*1.05,si*1.05,[[.13,.14],[.16,.19],[.11,.25],[.16,.30],[.11,.36]],8);
 }
 const chunks=[],views=[],accessors=[],primitives=[];let offset=0;
 function add(arr,position){
  const bytes=new Uint8Array(arr.length*4),d=new DataView(bytes.buffer);
  for(let i=0;i<arr.length;i++)d.setFloat32(i*4,arr[i],true);
  const view=views.length;views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962});chunks.push(bytes);offset+=bytes.length;
  const acc={bufferView:view,componentType:5126,count:arr.length/3,type:'VEC3'};
  if(position){acc.min=[Infinity,Infinity,Infinity];acc.max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<arr.length;i++){const k=i%3;acc.min[k]=Math.min(acc.min[k],arr[i]);acc.max[k]=Math.max(acc.max[k],arr[i]);}}
  const idx=accessors.length;accessors.push(acc);return idx;
 }
 const mats=Object.keys(groups).map(name=>({name,pbrMetallicRoughness:{baseColorFactor:colors[name],metallicFactor:name==='frame'?.55:.15,roughnessFactor:.58},...(name==='signal'?{emissiveFactor:[.9,.35,.035]}:{}),doubleSided:true}));
 Object.keys(groups).forEach((name,material)=>{const g=groups[name];primitives.push({attributes:{POSITION:add(g.pos,true),NORMAL:add(g.norm,false)},material,mode:4});});
 const raw=new Uint8Array(offset);let off=0;for(const c of chunks){raw.set(c,off);off+=c.length;}
 const gltf={asset:{version:'2.0',generator:'DEAD RELAY original relay asset'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'relay-core',mesh:0}],meshes:[{name:'relay assembly',primitives}],materials:mats,buffers:[{byteLength:raw.length}],bufferViews:views,accessors};
 const alpha='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';let encoded='';
 for(let i=0;i<raw.length;i+=3){const v=(raw[i]<<16)|((raw[i+1]||0)<<8)|(raw[i+2]||0);encoded+=alpha[v>>18]+alpha[(v>>12)&63]+(i+1<raw.length?alpha[(v>>6)&63]:'=')+(i+2<raw.length?alpha[v&63]:'=');}
 gltf.buffers[0].uri='data:application/octet-stream;base64,'+encoded;
 return gltf;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await writeFile(new URL('../engine/src/render/assets/relay.gltf',import.meta.url),JSON.stringify(generateRelay()));
