// Original, deterministic texture generation. No external texture assets.
export function makeMaterials(B,scene){
 const colors={concrete:'#6c7975',steel:'#315951',dark:'#203832',rust:'#a0643e',trim:'#9d9e8d',paint:'#e1b254',black:'#1b2323',amber:'#d9a64c',alpha:'#587c6d',bravo:'#b96543',visor:'#719b98',relay:'#6d5434',flash:'#ffe7a2',rubber:'#17211e',brass:'#ba8f50',floor:'#59665d',weapon:'#38423f',graphite:'#232c2a',cold:'#c8e3e3'};
 const result={};
 const textured=new Set(['concrete','steel','rust','floor','dark']);
 for(const [name,hex] of Object.entries(colors)){
  const m=result[name]=new B.PBRMaterial(name,scene);
  m.albedoColor=B.Color3.FromHexString(hex);
  m.metallic=['steel','trim','brass','black','weapon'].includes(name)?.27:0.03;
  m.roughness=['steel','brass','visor','weapon'].includes(name)?.46:.80;
  m.environmentIntensity=.5;m.directIntensity=1;
  if(['amber','relay','flash','visor','cold'].includes(name))m.emissiveColor=B.Color3.FromHexString(name==='cold'?'#b9dbe4':name==='flash'?'#ffcd72':name==='amber'?'#a46724':name==='relay'?'#60441f':'#344b45');
  if(!textured.has(name))continue;
  const texture=new B.DynamicTexture(name+'-surface',{width:512,height:512},scene,true);
  const c=texture.getContext();
  c.fillStyle='#deded5';c.fillRect(0,0,512,512);
  let seed=1273+name.length*441;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<9500;i++){
   const k=rand();c.fillStyle=k>.53?'rgba(26,35,29,.13)':'rgba(255,255,255,.16)';
   const x=rand()*512,y=rand()*512;
   c.fillRect(x,y,1+rand()*(name==='steel'?1.5:5),1+rand()*3);
  }
  for(let i=0;i<45;i++){
   const x=rand()*512,y=rand()*512,r=8+rand()*45;
   const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(40,42,32,.16)');g.addColorStop(1,'rgba(40,42,32,0)');
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  if(name==='steel'||name==='rust'){c.strokeStyle='rgba(20,25,20,.17)';for(let i=0;i<35;i++){let x=rand()*512,y=rand()*512;c.beginPath();c.moveTo(x,y);c.lineTo(x+2+rand()*19,y+1+rand()*7);c.stroke();}}
  if(name==='floor'){c.strokeStyle='#838a7e';c.lineWidth=4;for(let j=0;j<=512;j+=256){c.beginPath();c.moveTo(j,0);c.lineTo(j,512);c.moveTo(0,j);c.lineTo(512,j);c.stroke();}}
  texture.update();m.albedoTexture=texture;
  // Convert the grayscale surface to a tiled tangent-space normal map.
  const source=c.getImageData(0,0,512,512).data,norm=new B.DynamicTexture(name+'-normal',{width:512,height:512},scene,true);
  const nc=norm.getContext(),img=nc.createImageData(512,512);
  const h=(x,y)=>source[(((y+512)%512)*512+(x+512)%512)*4]/255;
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const dx=(h(x-1,y)-h(x+1,y))*.7,dy=(h(x,y-1)-h(x,y+1))*.7,len=Math.hypot(dx,dy,1),i=(y*512+x)*4;
   img.data[i]=(dx/len*.5+.5)*255;img.data[i+1]=(dy/len*.5+.5)*255;img.data[i+2]=(1/len*.5+.5)*255;img.data[i+3]=255;
  }
  nc.putImageData(img,0,0);norm.update();norm.level=.4;m.bumpTexture=norm;
  if(name==='floor'){texture.uScale=norm.uScale=5;texture.vScale=norm.vScale=4;}
 }
 return result;
}
