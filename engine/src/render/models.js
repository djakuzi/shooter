// Procedural hard-surface models with articulated transform-node limbs.
export function buildModels(B,scene,materials){
 const node=(name,parent)=>{const n=new B.TransformNode(name,scene);n.parent=parent||null;return n;};
 function mesh(name,parent,kind,mat,x,y,z,sx,sy,sz){
  let m;
  if(kind==='sphere')m=B.MeshBuilder.CreateSphere(name,{diameter:1,segments:12},scene);
  else if(kind==='tube')m=B.MeshBuilder.CreateCylinder(name,{height:1,diameter:1,tessellation:12},scene);
  else if(kind==='capsule')m=B.MeshBuilder.CreateCapsule(name,{height:1,radius:.26,tessellation:12,subdivisions:4},scene);
  else if(kind==='bevel'){
   const q=.15,shape=[[-.5+q,-.5],[.5-q,-.5],[.5,-.5+q],[.5,.5-q],[.5-q,.5],[-.5+q,.5],[-.5,.5-q],[-.5,-.5+q],[-.5+q,-.5]].map(([x,y])=>new B.Vector3(x,y,0));
   m=B.MeshBuilder.ExtrudeShape(name,{shape,path:[new B.Vector3(0,0,-.5),new B.Vector3(0,0,.5)],cap:B.Mesh.CAP_ALL,sideOrientation:B.Mesh.FRONTSIDE},scene);
  }else m=B.MeshBuilder.CreateBox(name,{size:1},scene);
  m.parent=parent;m.material=materials[mat];m.position.set(x,y,z);m.scaling.set(sx,sy,sz);return m;
 }
 const part=(n,p,mat,x,y,z,w,h,d)=>mesh(n,p,'box',mat,x,y,z,w,h,d);
 const bevel=(n,p,mat,x,y,z,w,h,d)=>mesh(n,p,'bevel',mat,x,y,z,w,h,d);
 const oval=(n,p,mat,x,y,z,w,h,d)=>mesh(n,p,'sphere',mat,x,y,z,w,h,d);
 const tube=(n,p,mat,x,y,z,r,len)=>{const m=mesh(n,p,'tube',mat,x,y,z,r*2,len,r*2);m.rotation.x=Math.PI/2;return m;};
 const limb=(n,p,mat,x,y,z,w,h,d)=>mesh(n,p,'capsule',mat,x,y,z,w,h,d);
 function gun(type,parent){
  const g=node(type,parent),p=(n,mat,x,y,z,w,h,d)=>part(n,g,mat,x,y,z,w,h,d);
  if(type==='pistol'){
   bevel('frame',g,'graphite',0,0,.03,.105,.15,.33);bevel('slide',g,'weapon',0,.085,.075,.11,.08,.36);
   for(let j=0;j<5;j++)p('slide serration','black',.055,.084,-.055+j*.018,.007,.055,.009);
   tube('muzzle',g,'black',0,.085,.27,.029,.045);
   const grip=p('grip','rubber',0,-.12,-.07,.09,.19,.12);grip.rotation.x=-.24;
   p('trigger guard','steel',0,-.066,.08,.085,.035,.16);
  }else{
   const shotgun=type==='breaker',length=shotgun?.78:.66;
   bevel('receiver',g,'weapon',0,0,-.04,.16,.17,.48);p('top rail','black',0,.108,-.015,.09,.035,.44);
   for(let j=0;j<8;j++)p('rail tooth','graphite',0,.129,-.205+j*.052,.095,.019,.027);
   bevel('side panel',g,'graphite',.082,-.015,-.09,.019,.105,.25);
   p('ejection recess','black',.093,.040,.01,.004,.047,.115);
   for(const z of [-.21,.10]){const bolt=oval('receiver pin',g,'brass',.096,.01,z,.012,.024,.024);}
   bevel('upper shell',g,'graphite',0,.078,.02,.145,.065,.42);
   bevel('fore end',g,'dark',0,-.015,.28,.14,.12,.27);
   for(let j=0;j<5;j++)p('cooling slot','black',.073,.008,.18+j*.048,.008,.045,.02);
   tube('barrel',g,'black',0,.025,.45,shotgun?.041:.026,length-.33);
   tube('muzzle collar',g,'steel',0,.025,shotgun?.68:.59,shotgun?.048:.04,.085);
   if(shotgun){tube('underbarrel',g,'steel',0,-.065,.47,.036,.34);for(let j=0;j<5;j++)p('pump grip','rubber',0,-.055,.23+j*.037,.15,.105,.017);}
   else{const mag=p('magazine','dark',0,-.17,.02,.105,.23,.17);mag.rotation.x=.16;for(let j=0;j<3;j++)p('mag rib','black',.053,-.12-j*.05,.03,.007,.018,.12);}
   p('stock tube','black',0,0,-.36,.06,.065,.24);bevel('stock',g,'graphite',0,-.04,-.48,.13,.16,.19);p('butt pad','rubber',0,-.035,-.59,.135,.18,.04);
   const grip=p('grip','rubber',0,-.135,-.19,.095,.16,.12);grip.rotation.x=-.28;
  }
  p('rear sight base','black',0,.143,-.1,.09,.028,.045);for(const x of [-.034,.034])p('rear ear','black',x,.173,-.1,.022,.052,.045);p('front sight','black',0,.136,type==='pistol'?.23:.36,.025,.052,.035);p('front bead','amber',0,.165,type==='pistol'?.23:.36,.011,.012,.012);
  p('serial strip','brass',.082,.025,-.10,.009,.038,.12);
  return g;
 }
 function viewWeapon(type,camera){
  const root=node('view-'+type,camera),g=gun(type,root),right=node('trigger-hand',root),left=node('support-hand',root);
  oval('glove',right,'rubber',.035,-.11,-.13,.12,.13,.18);
  const sleeve=limb('sleeve',right,'dark',.10,-.27,-.28,.19,.43,.20);sleeve.rotation.x=-.72;
  oval('knuckles',right,'graphite',.08,-.075,-.09,.075,.055,.10);
  for(let n=0;n<3;n++)oval('finger segment',right,'rubber',.08,-.12+n*.028,-.02,.04,.026,.085);
  oval('support glove',left,'rubber',-.035,-.08,type==='pistol'?-.06:.22,.14,.09,.18);
  const support=limb('support sleeve',left,'dark',-.13,-.25,type==='pistol'?-.18:.08,.18,.40,.19);support.rotation.x=-.82;support.rotation.z=-.28;
  const flash=oval('muzzle flash',root,'flash',0,.025,type==='pistol'?.32:type==='breaker'?.75:.66,.16,.16,.34);flash.setEnabled(false);
  root.scaling.setAll(.65);root.setEnabled(false);
  const mag=g.getChildMeshes().find(m=>m.name==='magazine');
  return {root,g,right,left,flash,mag,magY:mag?.position.y||0};
 }
 function actor(id){
  const root=node(id,null),color=id==='alpha'?'alpha':'bravo',hips=node('hips',root);
  hips.position.y=.85;
  const chest=node('chest',root);chest.position.y=1.1;
  oval('body armor',chest,color,0,.04,0,.70,.70,.44);
  part('plate carrier',chest,'dark',0,.02,.20,.49,.42,.09);
  for(let j=0;j<3;j++){bevel('utility pouch',chest,'rubber',-.16+j*.16,-.08,.27,.13,.20,.09);part('pouch buckle',chest,'trim',-.16+j*.16,-.03,.321,.04,.05,.015);}
  for(const x of [-.21,.21])part('harness',chest,'graphite',x,.21,.23,.065,.30,.03);
  part('radio pack',chest,'dark',0,.04,-.23,.38,.43,.13);part('identity panel',chest,'amber',0,.19,-.31,.24,.055,.012);
  oval('hip armor',hips,'dark',0,0,0,.53,.27,.35);
  const head=node('head',root);head.position.y=1.69;
  oval('helmet',head,color,0,0,0,.54,.48,.52);
  oval('face shield',head,'visor',0,-.035,.16,.46,.25,.25);
  bevel('helmet jaw',head,'graphite',0,-.13,.14,.38,.16,.27);
  for(const sign of [-1,1]){oval('ear protection',head,'rubber',sign*.25,0,0,.10,.27,.25);part('cheek guard',head,'dark',sign*.17,-.10,.19,.075,.15,.13);}
  part('helmet identification',head,'amber',0,.17,-.23,.14,.035,.02);
  part('helmet stripe',head,'trim',0,.15,.13,.09,.075,.18);
  const legs=[],arms=[];
  for(const sign of [-1,1]){
   const leg=node('leg',root);leg.position.set(sign*.17,.83,0);
   limb('thigh',leg,'dark',0,-.21,0,.29,.45,.28);oval('knee pad',leg,color,0,-.39,.06,.24,.21,.17);
   limb('shin',leg,'alpha',0,-.52,0,.25,.31,.25);part('boot',leg,'black',0,-.69,.06,.24,.20,.37);legs.push(leg);
   const arm=node('arm',chest);arm.position.set(sign*.35,.15,.015);
   oval('shoulder plate',arm,color,0,0,0,.29,.28,.29);
   const upper=limb('upper arm',arm,'dark',0,-.11,.07,.19,.30,.19);upper.rotation.x=-.7;
   const fore=limb('forearm',arm,color,-sign*.04,-.10,.24,.17,.30,.17);fore.rotation.x=1.4;
   oval('glove',arm,'rubber',-sign*.04,-.075,.38,.13,.12,.16);arms.push(arm);
  }
  const weaponMount=node('weapon mount',chest);weaponMount.position.set(.13,.11,.41);weaponMount.scaling.setAll(.72);
  const guns=Object.fromEntries(['carbine','breaker','pistol'].map(type=>[type,gun(type,weaponMount)]));
  for(const g of Object.values(guns))g.setEnabled(false);
  return {root,head,chest,hips,legs,arms,guns};
 }
 return {actor,viewWeapon};
}
