export function makeOperator(view,id){
 const {B,scene}=view,root=new B.TransformNode('operator '+id,scene),mat=id==='alpha'?'alpha':'bravo';
 const joint=(name,x,y,z,parent=root)=>{const j=new B.TransformNode(name,scene);j.parent=parent;j.position.set(x,y,z);return j;};
 const box=(n,x,y,z,w,h,d,m,parent=root)=>view.box(n,x,y,z,w,h,d,m,false,parent,true);
 const capsule=(n,x,y,z,r,h,m,parent)=>{
  const mesh=B.MeshBuilder.CreateCapsule(n,{radius:r,height:h,tessellation:12,subdivisions:4},scene);mesh.parent=parent;mesh.position.set(x,y,z);mesh.material=view.materials[m];return mesh;
 };
 const pelvis=joint('pelvis',0,.94,0);
 box('belt',0,0,0,.43,.14,.29,'black',pelvis);
 const torso=joint('spine',0,.12,0,pelvis);
 capsule('jacket',0,.20,0,.24,.55,mat,torso);
 box('chest armor',0,.22,.11,.44,.37,.19,'gunmetal',torso);
 box('back plate',0,.22,-.18,.39,.39,.16,'dark',torso);
 for(const x of [-.135,0,.135])box('mag pouch',x,.08,.23,.105,.18,.09,'glove',torso);
 box('ID patch',-.13,.34,.217,.13,.06,.02,'amber',torso);
 const head=joint('neck',0,.57,0,torso);
 const helmet=B.MeshBuilder.CreateSphere('helmet shell',{diameter:1,segments:14},scene);helmet.parent=head;helmet.position.y=.12;helmet.scaling.set(.47,.48,.44);helmet.material=view.materials[mat];
 box('face shield',0,.14,.185,.37,.15,.10,'visor',head);
 box('respirator',0,.01,.17,.23,.15,.14,'black',head);
 for(const x of [-.24,.24])box('comm receiver',x,.11,0,.09,.19,.22,'gunmetal',head);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const thigh=joint('thigh',side*.155,-.05,0,pelvis);
  capsule('trouser',0,-.18,0,.106,.42,mat,thigh);
  const knee=joint('knee',0,-.38,0,thigh);
  box('knee guard',0,-.015,.085,.20,.17,.12,'gunmetal',knee);
  capsule('shin',0,-.18,0,.086,.35,'dark',knee);
  box('boot',0,-.39,.065,.19,.18,.32,'black',knee);
  legs.push({thigh,knee,side});
  const shoulder=joint('shoulder',side*.28,.36,0,torso);
  capsule('upper arm',0,-.13,0,.09,.31,mat,shoulder);
  box('shoulder guard',side*.02,-.04,0,.19,.18,.22,'gunmetal',shoulder);
  const elbow=joint('elbow',0,-.25,0,shoulder);
  capsule('forearm',0,-.14,0,.075,.29,'dark',elbow);
  box('glove',0,-.30,0,.13,.13,.12,'glove',elbow);
  arms.push({shoulder,elbow,side});
 }
 const gun=joint('operator weapon',.11,.16,.31,torso);
 box('gun receiver',0,0,.12,.12,.14,.50,'gunmetal',gun);
 box('gun barrel',0,.025,.42,.045,.045,.24,'black',gun);
 box('gun mag',0,-.12,.08,.085,.19,.12,'black',gun);
 for(const mesh of root.getChildMeshes()){mesh.receiveShadows=true;view.shadow.addShadowCaster(mesh);}
 return {root,pelvis,torso,head,legs,arms,gun,stride:0};
}
export function animateOperator(r,p,dt){
 r.root.position.set(p.x,p.y,p.z);r.root.rotation.y=p.yaw;
 const speed=Math.hypot(p.vx||0,p.vz||0),moving=Math.min(1,speed/4.7);
 r.stride+=dt*(2.5+speed*2.7);const crouch=p.crouched?1:0;
 r.pelvis.position.y=.94-crouch*.48+Math.sin(r.stride*2)*.018*moving;
 r.torso.rotation.x=-.10-crouch*.17-(p.sprinting?.12:0);
 r.head.rotation.x=-p.pitch*.40;
 for(const {thigh,knee,side} of r.legs){
  const swing=Math.sin(r.stride)*side*moving;
  thigh.rotation.x=-crouch*.95+swing*.54;
  knee.rotation.x=crouch*1.35+Math.max(0,-swing)*.65;
  if(!p.grounded){thigh.rotation.x=-.35*side;knee.rotation.x=.45;}
 }
 for(const {shoulder,elbow,side} of r.arms){
  shoulder.rotation.x=-1.05-p.pitch*.65+(p.sprinting?Math.sin(r.stride)*side*.16:0);
  shoulder.rotation.z=side*.19;elbow.rotation.x=-.8;
 }
 r.gun.rotation.x=-p.pitch*.8-(p.reload>0?.48:0);
 r.gun.scaling.z=p.weapon==='pistol'?.50:p.weapon==='shotgun'?1.18:1;
}
