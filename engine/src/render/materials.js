// Original deterministic surface textures. No remote art assets.
const hash=(x,y)=>{let n=Math.imul(x+123,374761393)+Math.imul(y+57,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
const lerp=(a,b,t)=>a+(b-a)*t;
function noise(x,y,scale,size){
 const period=size/scale,ix=Math.floor(x/scale),iy=Math.floor(y/scale),u=x/scale-ix,v=y/scale-iy;
 const sx=u*u*(3-2*u),sy=v*v*(3-2*v);
 const h=(a,b)=>hash((a+period)%period,(b+period)%period);
 return lerp(lerp(h(ix,iy),h(ix+1,iy),sx),lerp(h(ix,iy+1),h(ix+1,iy+1),sx),sy);
}
const clampByte=v=>Math.max(0,Math.min(255,Math.round(v)));
function surface(B,scene,name,kind){
 const size=256,h=new Float32Array(size*size),diff=new Uint8Array(size*size*4),norm=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,n=noise(x,y,32,size),f=noise(x,y,8,size),grain=hash(x,y);
  let value=215+(n-.5)*35+(f-.5)*18+(grain-.5)*16,height=n*.42+f*.23+grain*.08;
  if(kind==='metal'){const brush=hash(0,y);value=215+(brush-.5)*26+(n-.5)*35+(grain-.5)*13;height=n*.15+brush*.03;}
  if(kind==='fabric'){const weave=(x%4===0||y%4===0)?-15:5;value=212+weave+(n-.5)*18;height=weave*.007+grain*.04;}
  if(kind==='floor'){
   const seam=Math.min(x%128,127-x%128,y%128,127-y%128);
   if(seam<2){value*=.56;height-=.13;}
   if(seam===2)value*=1.08;
   const stain=noise(x+32,y+32,64,size);value-=Math.max(0,stain-.55)*80;
  }
  if(kind==='paint'){
   const stripe=(x+y)%64<32;value=stripe?238:45;height=n*.12;
  }
  h[i]=height;const at=i*4;
  diff[at]=clampByte(value);diff[at+1]=clampByte(value);diff[at+2]=clampByte(value*.97);diff[at+3]=255;
 }
 const get=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(get(x-1,y)-get(x+1,y))*.62,dy=(get(x,y-1)-get(x,y+1))*.62,length=Math.hypot(dx,dy,1),i=(y*size+x)*4;
  norm[i]=clampByte(128+127*dx/length);norm[i+1]=clampByte(128+127*dy/length);norm[i+2]=clampByte(128+127/length);norm[i+3]=255;
 }
 const color=B.RawTexture.CreateRGBATexture(diff,size,size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 const normal=B.RawTexture.CreateRGBATexture(norm,size,size,scene,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 color.name=name+' albedo';normal.name=name+' normal';color.gammaSpace=true;normal.gammaSpace=false;normal.level=.48;
 for(const t of [color,normal]){t.wrapU=B.Texture.WRAP_ADDRESSMODE;t.wrapV=B.Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;}
 return {color,normal};
}
export function makeMaterials(B,scene){
 const surfaces=Object.fromEntries(['concrete','metal','fabric','floor','paint'].map(k=>[k,surface(B,scene,k,k)]));
 surfaces.floor.color.uScale=surfaces.floor.normal.uScale=8;
 surfaces.floor.color.vScale=surfaces.floor.normal.vScale=6;
 const specs={
  concrete:['#9b9d91',0,.86,'concrete'],steel:['#52695f',.42,.51,'metal'],dark:['#303b39',.27,.64,'metal'],
  rust:['#996c49',.21,.78,'metal'],trim:['#b8b8a5',.58,.42,'metal'],paint:['#d4b264',.08,.72,'concrete'],
  hazard:['#e4b85a',.08,.7,'paint'],black:['#272d2c',.06,.86,'fabric'],amber:['#e8b764',0,.48,null,'#d58b35'],
  cold:['#b7d9de',0,.36,null,'#8dc6df'],alpha:['#829f91',.03,.86,'fabric'],bravo:['#b26845',.03,.84,'fabric'],
  visor:['#6a9da0',.30,.20,null,'#264848'],relay:['#654d2f',.22,.55,null,'#5c421f'],
  flash:['#fff4b7',0,.4,null,'#ffb04a'],floor:['#8e9186',0,.88,'floor'],
  glove:['#44463c',0,.9,'fabric'],gunmetal:['#475450',.57,.44,'metal'],
  ceramic:['#bcb8a4',.05,.48,'concrete'],red:['#bc5140',0,.65,null,'#541a13']
 };
 const materials={};
 for(const [name,[hex,metallic,roughness,kind,emission]] of Object.entries(specs)){
  const m=new B.PBRMaterial(name,scene);m.albedoColor=B.Color3.FromHexString(hex);m.metallic=metallic;m.roughness=roughness;
  m.environmentIntensity=.65;m.directIntensity=1;
  if(kind){m.albedoTexture=surfaces[kind].color;m.bumpTexture=surfaces[kind].normal;}
  if(emission)m.emissiveColor=B.Color3.FromHexString(emission);
  materials[name]=m;
 }
 return materials;
}
export function makeEnvironment(B,scene){
 // A tiny generated linear cubemap for the broad sky and ground reflections.
 const size=32,faces=[];
 for(let face=0;face<6;face++){
  const bytes=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const horizon=face===2?1:face===3?0:1-y/(size-1);
   const sun=face===0?Math.exp(-((x-19)**2+(y-8)**2)/35)*.38:0;
   const i=(y*size+x)*4;
   bytes[i]=clampByte(38+horizon*73+sun*255);bytes[i+1]=clampByte(42+horizon*92+sun*185);bytes[i+2]=clampByte(36+horizon*108+sun*110);bytes[i+3]=255;
  }
  faces.push(bytes);
 }
 const cube=new B.RawCubeTexture(scene,faces,size,B.Constants.TEXTUREFORMAT_RGBA,B.Constants.TEXTURETYPE_UNSIGNED_BYTE,true,false,B.Texture.TRILINEAR_SAMPLINGMODE);
 cube.name='Station sky reflection';cube.gammaSpace=false;cube.coordinatesMode=B.Texture.CUBIC_MODE;
 scene.environmentTexture=cube;scene.environmentIntensity=.6;
}
