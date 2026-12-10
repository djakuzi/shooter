// Original fictional weapon meshes and articulated gloved hands. No purchased assets.
export function makeViewmodel(view){
 const {B,scene,camera}=view,root=new B.TransformNode('first person rig',scene);root.parent=camera;
 const group=(n,parent=root)=>{const m=new B.TransformNode(n,scene);m.parent=parent;return m;};
 const box=(parent,n,x,y,z,w,h,d,mat)=>view.box(n,x,y,z,w,h,d,mat,false,parent,true);
 const tube=(parent,n,x,y,z,r,h,mat)=>{const m=view.cylinder(n,x,y,z,r,h,mat,parent);m.rotation.x=Math.PI/2;return m;};
 const weapons={};
 for(const key of ['carbine','shotgun','pistol']){
  const g=group(key),short=key==='pistol',shot=key==='shotgun',length=short?.34:shot?.77:.66;
  const b=(...args)=>box(g,...args),t=(...args)=>tube(g,...args);
  b('receiver',0,0,0,short?.13:.18,.14,length*.65,'gunmetal');
  b('upper housing',0,.086,.025,short?.12:.16,.075,length*.68,shot?'rust':'steel');
  b('bolt port',.088,.055,.05,.009,.06,short?.11:.19,'black');
  b('bolt',.093,.055,.067,.018,.034,.07,'trim');
  b('serial plate',-.09,-.02,-.07,.009,.052,.11,'ceramic');
  b('safety marker',.092,-.041,-.10,.014,.025,.04,'red');
  const barrelZ=short?.24:shot?.57:.47;
  t('barrel',0,.038,barrelZ,shot?.041:.025,short?.16:.37,'black');
  t('muzzle crown',0,.038,barrelZ+(short?.083:.185),shot?.05:.034,.055,'gunmetal');
  if(!short){
   b('stock spine',0,-.034,-.32,.11,.09,.25,'dark');b('butt plate',0,-.06,-.44,.14,.19,.065,'black');
   b('forend',0,-.007,.29,shot?.18:.16,.13,shot?.27:.22,shot?'rust':'steel');
   for(let j=0;j<5;j++)b('rail notch',0,.137,-.13+j*.075,.13,.023,.041,'black');
   for(const sign of [-1,1])for(let j=0;j<4;j++)b('cooling slot',sign*.087,.018,.17+j*.044,.008,.032,.029,'black');
  }
  const mag=group('magazine',g);mag.position.set(0,-.112,short?-.09:-.018);
  box(mag,'mag body',0,-.072,0,short?.09:.115,short?.16:.21,short?.10:.16,'black');
  box(mag,'mag foot',0,-.17,0,.125,.027,.175,'gunmetal');
  if(shot)mag.setEnabled(false);
  b('grip',0,-.135,-.15,.105,.18,.12,'black');
  b('grip seam',0,-.225,-.16,.11,.035,.13,'gunmetal');
  b('trigger guard',0,-.12,-.045,.095,.028,.12,'gunmetal');
  b('trigger',0,-.084,-.057,.029,.065,.024,'trim');
  for(const x of [-.034,.034])b('rear sight',x,.153,-.18,.025,.06,.052,'black');
  b('rear mark',0,.142,-.18,.033,.015,.035,'amber');
  b('front sight',0,.155,short?.13:.31,.026,.067,.035,'gunmetal');
  b('front mark',0,.188,short?.13:.31,.019,.016,.02,'cold');
  const flash=B.MeshBuilder.CreateSphere('muzzle flash '+key,{diameter:.14,segments:5},scene);flash.parent=g;flash.position.set(0,.038,barrelZ+(short?.14:.24));flash.scaling.z=2.2;flash.material=view.materials.flash;flash.setEnabled(false);
  weapons[key]={g,mag,flash};
 }
 // Forearms and hand segments with cuffs and articulated grip silhouette.
 const arms=group('hands');
 for(const side of [-1,1]){
  const hand=group(side===1?'right grip':'left support',arms);hand.position.set(side*.13,-.13,side===1?-.13:.25);
  hand.rotation.x=-.18;hand.rotation.y=side*.13;
  const fore=B.MeshBuilder.CreateCapsule('sleeve',{radius:.074,height:.41,tessellation:12,subdivisions:3},scene);fore.parent=hand;fore.position.set(side*.024,-.035,-.23);fore.rotation.x=Math.PI/2+.24;fore.material=view.materials.alpha;
  box(hand,'cuff',0,-.015,-.09,.15,.145,.12,'gunmetal');
  box(hand,'palm',0,0,.005,.107,.115,.14,'glove');
  for(let j=0;j<4;j++){const f=box(hand,'finger',-.039+j*.026,.024,.075,.025,.075,.085,'glove');f.rotation.x=-.25;}
  box(hand,'thumb',side*.060,.036,-.007,.052,.057,.105,'glove');
  box(hand,'knuckle panel',0,.054,.013,.087,.028,.095,'dark');
  if(side===-1)arms.support=hand;
 }
 for(const mesh of root.getChildMeshes()){mesh.renderingGroupId=2;mesh.receiveShadows=false;mesh.isPickable=false;}
 root.scaling.setAll(.73);root.setEnabled(false);
 return {root,weapons,arms,key:null,recoil:0,flash:0,bob:0,ads:0};
}
export function animateViewmodel(r,p,aim,dt){
 const key=p.weapon in r.weapons?p.weapon:'carbine';
 if(r.key!==key){for(const [k,v] of Object.entries(r.weapons))v.g.setEnabled(k===key);r.key=key;}
 r.recoil=Math.max(0,r.recoil-dt*7);r.flash=Math.max(0,r.flash-dt);
 const ads=aim.aim&&!p.sprinting&&p.reload===0&&p.switchLeft===0;
 r.ads+=(Number(ads)-r.ads)*(1-Math.exp(-dt*14));
 const moving=Math.min(1,Math.hypot(p.vx||0,p.vz||0)/5);
 r.bob+=dt*(1.9+moving*10);
 const bob=Math.sin(r.bob)*(.004+moving*.014)*(1-r.ads*.8),sway=Math.cos(r.bob*.5)*moving*.012;
 const reload=p.reload>0?Math.sin(Math.min(1,p.reload/1.85)*Math.PI):0;
 const drop=p.switchLeft>0?Math.sin(Math.min(1,p.switchLeft/.28)*Math.PI)*.17:0;
 r.root.position.set(.26*(1-r.ads)+sway,-.255+.095*r.ads+bob-reload*.12-drop,.70-r.recoil*.09+r.ads*.025);
 r.root.rotation.x=-r.recoil*.16-reload*.42-drop*2-(p.sprinting?.22:0);
 r.root.rotation.z=reload*.29+sway*.7;
 r.arms.support.position.z=key==='pistol'?-.06:key==='shotgun'?.34:.24;
 const model=r.weapons[key];model.mag.position.y=-.112-reload*.16;model.flash.setEnabled(r.flash>0);
}
