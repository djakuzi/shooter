// Babylon is injected by the browser entry. This layer consumes geometry and snapshots only.
export class ArenaView{
 constructor(B,canvas,arena){
  this.B=B;this.canvas=canvas;this.arena=arena;
  this.engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});
  this.engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio/1.5));
  const scene=this.scene=new B.Scene(this.engine);
  scene.clearColor=new B.Color4(.17,.23,.22,1);
  scene.fogMode=B.Scene.FOGMODE_EXP2;scene.fogDensity=.012;scene.fogColor=new B.Color3(.15,.20,.18);
  this.camera=new B.FreeCamera('operator',new B.Vector3(-18,8,-11),scene);
  this.camera.minZ=.04;this.camera.maxZ=120;this.camera.fov=1.16;this.camera.inputs.clear();
  const ambient=new B.HemisphericLight('sky',new B.Vector3(.2,1,-.3),scene);
  ambient.intensity=.78;ambient.diffuse=new B.Color3(.76,.88,.81);ambient.groundColor=new B.Color3(.24,.17,.12);
  const sun=new B.DirectionalLight('sun',new B.Vector3(-.5,-1,.38),scene);
  sun.position=new B.Vector3(18,30,-15);sun.intensity=1.65;sun.diffuse=new B.Color3(1,.86,.66);
  this.shadow=new B.ShadowGenerator(1024,sun);this.shadow.usePercentageCloserFiltering=true;this.shadow.bias=.003;this.shadow.normalBias=.065;
  this.materials={};
  this.mat('concrete','#777e72');this.mat('steel','#34463d');this.mat('dark','#252e29');this.mat('rust','#76523a');
  this.mat('trim','#a9a58c');this.mat('paint','#c3ae78');this.mat('black','#161b19');this.mat('amber','#d9a64c','#bc761d');
  this.mat('alpha','#9fbca0');this.mat('bravo','#a94e37');this.mat('visor','#cbbd91','#5e502e');
  this.mat('relay','#5d4c32','#5c421f');this.mat('flash','#ffe7a2','#ffb54d');
  this.floor();
  for(const [i,b] of arena.blocks.entries())this.block(b,i);
  this.details();this.signage();this.makeRelay();
  this.actors={};this.traces=[];this.recoil=0;
  this.weapon=this.makeWeapon();
  this.resize=()=>this.engine.resize();window.addEventListener('resize',this.resize);
 }
 color(hex){return this.B.Color3.FromHexString(hex);}
 mat(name,hex,emissive){
  const m=new this.B.StandardMaterial(name,this.scene);
  m.diffuseColor=this.color(hex);m.specularColor=new this.B.Color3(.11,.11,.10);
  if(emissive)m.emissiveColor=this.color(emissive);
  return this.materials[name]=m;
 }
 box(name,x,y,z,w,h,d,mat,shadow=true,parent=null){
  const B=this.B,m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},this.scene);
  if(parent)m.parent=parent;
  m.position.set(x,y,z);m.material=this.materials[mat];m.receiveShadows=true;
  if(shadow&&!parent)this.shadow.addShadowCaster(m);
  return m;
 }
 cylinder(name,x,y,z,r,h,mat,parent=null){
  const B=this.B,m=B.MeshBuilder.CreateCylinder(name,{diameter:r*2,height:h,tessellation:12},this.scene);
  if(parent)m.parent=parent;m.position.set(x,y,z);m.material=this.materials[mat];m.receiveShadows=true;
  if(!parent)this.shadow.addShadowCaster(m);return m;
 }
 floor(){
  const B=this.B,tex=new B.DynamicTexture('concrete-print',{width:1024,height:1024},this.scene,false);
  const c=tex.getContext();c.fillStyle='#777d70';c.fillRect(0,0,1024,1024);
  let seed=812;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<22000;i++){
   const k=rnd();c.fillStyle=k>.55?'rgba(26,35,29,.10)':'rgba(220,216,185,.09)';
   c.fillRect(rnd()*1024,rnd()*1024,1+rnd()*7,1+rnd()*3);
  }
  c.strokeStyle='#4b544c';c.lineWidth=3;
  for(let j=0;j<=1024;j+=256){c.beginPath();c.moveTo(j,0);c.lineTo(j,1024);c.moveTo(0,j);c.lineTo(1024,j);c.stroke();}
  tex.update();tex.uScale=4;tex.vScale=3;
  const m=this.mat('floor','#b5b7a3');m.diffuseTexture=tex;
  const ground=B.MeshBuilder.CreateGround('yard',{width:44,height:34},this.scene);ground.material=m;ground.receiveShadows=true;
  for(const z of [-14.5,14.5])for(let i=-20;i<=20;i+=2.8)this.box('lane-dash',i,.012,z,1.35,.025,.11,'paint',false);
  for(const x of [-19.5,19.5])for(const z of [-5,5])this.box('spawn-mark',x,.014,z,2,.028,.13,'paint',false);
 }
 block(b,i){
  const {x,z,w,d,h,kind}=b;
  const material=kind==='wall'?'concrete':kind==='crate'?'rust':kind==='barrier'?'concrete':'steel';
  this.box('cover-'+i,x,h/2,z,w,h,d,material);
  if(kind==='wall'){
   this.box('wall-plinth',x,.38,z,w+.035,.76,d+.035,'dark',false);
   this.box('wall-cap',x,h-.14,z,w+.06,.28,d+.06,'trim',false);
   return;
  }
  this.box('cover-base',x,.12,z,w+.035,.24,d+.035,'black',false);
  this.box('cover-cap',x,h-.09,z,w+.035,.18,d+.035,'trim',false);
  if(kind==='transformer'){
   for(const sign of [-1,1]){
    for(let n=0;n<6;n++)this.box('cooling-fin',x-w*.36+n*w*.144,h*.48,z+sign*(d/2+.011),w*.065,h*.52,.025,'dark',false);
    this.box('plate',x,h*.82,z+sign*(d/2+.022),w*.47,.28,.035,'rust',false);
    this.box('pilot-light',x+w*.15,h*.82,z+sign*(d/2+.045),.13,.12,.045,'amber',false);
   }
   for(const sx of [-.25,.25])for(const sz of [-.24,.24]){
    this.cylinder('insulator',x+w*sx,h+.16,z+d*sz,.16,.32,'rust');
    this.cylinder('insulator-cap',x+w*sx,h+.33,z+d*sz,.13,.06,'trim');
   }
  }else if(kind==='crate'){
   for(const sign of [-1,1])for(const sx of [-.35,.35])this.box('crate-rib',x+w*sx,h*.48,z+sign*(d/2+.018),.13,h*.78,.036,'dark',false);
  }else{
   this.box('hazard-band',x,h*.8,z+d/2+.018,w*.76,.13,.036,'paint',false);
   this.box('hazard-band',x,h*.8,z-d/2-.018,w*.76,.13,.036,'paint',false);
  }
 }
 details(){
  // High wall trusses, cable conduits and distant antenna silhouettes.
  for(const z of [-16.85,16.85]){
   for(let x=-20;x<=20;x+=5){
    this.box('wall-pillar',x,3.55,z,.24,7.1,.20,'dark',false);
    this.box('lamp',x,5.7,z,.82,.16,.15,'amber',false);
   }
   this.box('wall-bus',0,4.7,z,43,.13,.16,'rust',false);
   this.box('roof-beam',0,7.3,z,44,.3,.45,'steel');
  }
  for(const x of [-21.82,21.82]){
   for(let z=-14;z<=14;z+=7)this.box('wall-pillar',x,3.55,z,.2,7.1,.3,'dark',false);
   this.box('wall-bus',x,4.7,0,.16,.13,33,'rust',false);
  }
  for(const x of [-18,18]){
   this.box('mast',x,10,19,.3,20,.3,'dark',false);
   for(const y of [10,14,18])this.box('antenna',x,y,19,4,.09,.13,'dark',false);
  }
  for(const x of [-11,11]){
   this.box('overhead',x,8.2,0,.3,.4,34,'steel',false);
   for(const z of [-10,0,10])this.box('overhead-lamp',x,8,z,.85,.1,1.4,'amber',false);
  }
 }
 signage(){
  const B=this.B;
  const sign=(text,sub,x,z,rotation)=>{
   const tex=new B.DynamicTexture('station-sign-'+text,{width:512,height:160},this.scene,false);
   const c=tex.getContext();c.fillStyle='#28372f';c.fillRect(0,0,512,160);
   c.strokeStyle='#a5a58e';c.lineWidth=4;c.strokeRect(4,4,504,152);
   c.fillStyle='#d9ab57';c.fillRect(18,18,8,124);c.fillStyle='#dedbc5';c.font='bold 62px Arial';c.fillText(text,42,82);
   c.font='24px monospace';c.fillStyle='#b9bca6';c.fillText(sub,45,124);tex.update();
   const mat=new B.StandardMaterial('sign-material-'+text,this.scene);mat.diffuseTexture=tex;mat.emissiveColor=new B.Color3(.16,.18,.13);mat.specularColor=B.Color3.Black();
   const mesh=B.MeshBuilder.CreatePlane('station sign',{width:4.6,height:1.44},this.scene);mesh.position.set(x,4.0,z);mesh.rotation.y=rotation;mesh.material=mat;
  };
  sign('STATION 09','TRANSMISSION / YARD',0,16.79,0);
  sign('STATION 09','TRANSMISSION / YARD',0,-16.79,Math.PI);
  sign('SECTOR A','MAINTENANCE ACCESS',-13,16.79,0);
  sign('SECTOR B','MAINTENANCE ACCESS',13,-16.79,Math.PI);
 }
 makeRelay(){
  const B=this.B,r=this.arena.relay.r;
  const ring=(name,radius,y,thick,mat)=>{
   const m=B.MeshBuilder.CreateTorus(name,{diameter:radius*2,thickness:thick,tessellation:64},this.scene);
   m.position.y=y;m.material=this.materials[mat];return m;
  };
  this.ring=ring('relay perimeter',r,.035,.055,'relay');
  ring('relay inner',r-.28,.027,.035,'trim');
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   const m=this.box('relay tick',Math.sin(a)*(r-.12),.027,Math.cos(a)*(r-.12),.14,.035,.39,'paint',false);m.rotation.y=a;
  }
  const disk=B.MeshBuilder.CreateDisc('relay seal',{radius:.78,tessellation:48},this.scene);
  disk.rotation.x=Math.PI/2;disk.position.y=.018;disk.material=this.materials.dark;
  for(const x of [-.3,0,.3])this.box('relay symbol',x,.035,0,.09,.025,.65,'amber',false);
 }
 makeActor(id){
  const B=this.B,root=new B.TransformNode(id,this.scene),mat=id==='alpha'?'alpha':'bravo';
  this.box('boots',-.2,.15,0,.25,.3,.43,'black',false,root);
  this.box('boots',.2,.15,0,.25,.3,.43,'black',false,root);
  this.box('leg',-.2,.54,0,.24,.63,.26,'dark',false,root);
  this.box('leg',.2,.54,0,.24,.63,.26,'dark',false,root);
  this.box('torso',0,1.12,0,.68,.67,.40,mat,false,root);
  this.box('vest',0,1.16,.22,.52,.45,.10,'dark',false,root);
  this.box('shoulder',-.39,1.31,.03,.20,.30,.32,mat,false,root);
  this.box('shoulder',.39,1.31,.03,.20,.30,.32,mat,false,root);
  this.box('arm',.33,1.22,.28,.18,.18,.43,'dark',false,root);
  this.box('arm',-.30,1.22,.28,.18,.18,.43,'dark',false,root);
  this.box('carbine',.15,1.35,.50,.20,.20,.75,'black',false,root);
  this.box('helmet',0,1.72,0,.51,.46,.48,mat,false,root);
  this.box('faceplate',0,1.73,.251,.43,.16,.025,'visor',false,root);
  this.box('ident',0,1.33,-.215,.26,.12,.035,'amber',false,root);
  for(const mesh of root.getChildMeshes())this.shadow.addShadowCaster(mesh);
  return this.actors[id]=root;
 }
 makeWeapon(){
  const B=this.B,root=new B.TransformNode('view weapon',this.scene);root.parent=this.camera;
  const b=(name,x,y,z,w,h,d,mat)=>this.box(name,x,y,z,w,h,d,mat,false,root);
  b('receiver',0,0,0,.16,.18,.60,'steel');b('upper',0,.105,.05,.13,.07,.45,'dark');
  b('barrel',0,.035,.46,.055,.055,.38,'black');b('muzzle',0,.035,.65,.085,.085,.10,'dark');
  b('stock',0,-.045,-.38,.13,.12,.21,'dark');b('magazine',0,-.15,-.02,.105,.22,.19,'black');
  b('sight',0,.17,.04,.06,.10,.045,'black');b('front-sight',0,.11,.29,.035,.07,.035,'trim');
  b('serial-plate',.082,.015,-.09,.009,.065,.17,'rust');b('glove',.08,-.13,-.25,.12,.14,.24,'dark');
  root.scaling.setAll(.72);root.setEnabled(false);return root;
 }
 shot(e,local){
  const B=this.B;
  const line=B.MeshBuilder.CreateLines('trace',{points:[B.Vector3.FromArray(e.from),B.Vector3.FromArray(e.to)]},this.scene);
  line.color=this.color(e.player===local?'#f1cc86':'#d4825c');line.alpha=.8;
  this.traces.push({line,ttl:.085});
  if(e.player===local)this.recoil=1;
 }
 menu(t){
  this.weapon.setEnabled(false);
  for(const a of Object.values(this.actors))a.setEnabled(false);
  this.camera.position.set(-15+Math.sin(t*.14)*2,6.6,-12+Math.cos(t*.11)*1.8);
  this.camera.setTarget(new this.B.Vector3(2,1.5,1));
  this.materials.relay.emissiveColor=this.color('#835422').scale(.75+.25*Math.sin(t*2));
 }
 match(s,id,aim,dt){
  const p=s.players[id];if(!p)return;
  this.camera.position.set(p.x,1.65,p.z);
  this.camera.rotation.set(-aim.pitch,aim.yaw,0);
  this.weapon.setEnabled(p.hp>0);
  this.recoil=Math.max(0,this.recoil-dt*7);
  const moving=Math.hypot(aim.moveX,aim.moveZ)>.1;
  const bob=moving?Math.sin(s.tick*.22)*.009:Math.sin(s.tick*.07)*.003;
  this.weapon.position.set(.28+bob,-.28+bob-(p.reload>0?.15*Math.sin(p.reload/1.35*Math.PI):0),.68-this.recoil*.08);
  this.weapon.rotation.x=-this.recoil*.10-(p.reload>0?.25:0);
  for(const [pid,a] of Object.entries(s.players)){
   const root=this.actors[pid]||this.makeActor(pid);
   root.setEnabled(pid!==id&&a.hp>0);root.position.set(a.x,0,a.z);root.rotation.y=a.yaw;
  }
  const active=s.time<=48&&s.phase==='live';
  this.materials.relay.emissiveColor=this.color(active?'#e4ad43':'#5c421f').scale(active?1+.18*Math.sin(s.tick*.1):.7);
 }
 start(frame){
  this.engine.runRenderLoop(()=>{
   const dt=Math.min(.1,this.engine.getDeltaTime()/1000);
   frame(dt,performance.now()/1000);
   this.traces=this.traces.filter(t=>{t.ttl-=dt;if(t.ttl<=0){t.line.dispose();return false;}return true;});
   this.scene.render();
  });
 }
 dispose(){
  window.removeEventListener('resize',this.resize);this.engine.stopRenderLoop();this.scene.dispose();this.engine.dispose();
 }
}
