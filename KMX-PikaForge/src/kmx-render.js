import * as T from 'three'
import {terrainHeight} from './world-layout.js'
import {treeGeometry,leafTexture,translucent,surface} from './systems/realism.js'

// Seamless value noise. The four channels of the packed texture hold
// elevation, dry roughness, cavity occlusion and a stable wetness mask.
export function pavingMaps(dirt=false,n=256){
 const field=new Float32Array(n*n)
 const fract=x=>x-Math.floor(x),smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t
 function noise(u,v,f){
  const i=Math.floor(u*f),j=Math.floor(v*f),dx=smooth(u*f-i),dy=smooth(v*f-j)
  const h=(x,y)=>fract(Math.sin((x%f)*127.1+(y%f)*311.7+2.6)*43758.5453)
  return mix(mix(h(i,j),h(i+1,j),dx),mix(h(i,j+1),h(i+1,j+1),dx),dy)
 }
 const at=(x,y)=>field[((y+n)%n)*n+(x+n)%n]
 const ao=new Uint8Array(n*n*4)
 const bytes=()=>new Uint8Array(n*n*4),albedo=bytes(),packed=bytes(),normal=bytes(),flow=bytes()
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/n,y=j/n
  field[j*n+i]=.21*noise(x,y,4)+.19*noise(x,y,16)+.23*noise(x,y,dirt?42:72)+.37*noise(x,y,256)
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=4*(j*n+i),h=at(i,j),a=at(i-1,j)-at(i+1,j),b=at(i,j-1)-at(i,j+1)
  let u=a*2,v=b*2,z=1/Math.hypot(u,v,1),l=155+100*h
  albedo.set([l,l,dirt?l*.95:l,255],k)
  normal.set([128+127*u*z,128+127*v*z,128+127*z,255],k)
  packed.set([255*h,171+h*82,191+63*h,255*noise(i/n,j/n,5)],k)
  ao.set([packed[k+2],255,255,255],k)
  let angle=noise(i/n,j/n,6)*3.1
  flow.set([128+124*Math.cos(angle),128+124*Math.sin(angle),255*h,255],k)
 }
 function tex(data){const t=new T.DataTexture(data,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
 return {occlusion:tex(ao),map:tex(albedo),normalMap:tex(normal),packed:tex(packed),flow:tex(flow)}
}

export function parkMaterials(){
 const asphalt=pavingMaps(),soil=pavingMaps(true),wet={value:0},clock={value:0},items=[]
 function coat(m,dirt,displace=true){
  const maps=dirt?soil:asphalt
  Object.assign(m,{map:maps.map,normalMap:maps.normalMap,roughnessMap:maps.packed,aoMap:maps.occlusion,aoMapIntensity:.26})
  m.normalScale.setScalar(dirt?.86:.46)
  if(displace){m.displacementMap=maps.packed;m.displacementScale=dirt?.022:.008;m.displacementBias=-m.displacementScale*.5}
  if(!dirt&&displace){
   m.customProgramCacheKey=()=> 'kmx-runoff-v3'
   m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{kmxTime:clock,kmxRain:wet,kmxFlow:{value:asphalt.flow}})
    s.fragmentShader='uniform sampler2D kmxFlow; uniform float kmxRain,kmxTime;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    if(kmxRain>.001){
     vec2 coord=vRoughnessMapUv;
     vec2 direction=texture2D(kmxFlow,coord*.47).rg*2.-1.;
     float phase=fract(kmxTime*.34);
     float a=texture2D(kmxFlow,coord-direction*phase*.17).b;
     float b=texture2D(kmxFlow,coord-direction*fract(phase+.5)*.17).b;
     float ripple=mix(a,b,abs(phase*2.-1.));
     float film=smoothstep(.16,.78,texture2D(roughnessMap,coord*.27).a)*kmxRain;
     roughnessFactor=mix(roughnessFactor,.095+.17*ripple,film);
     diffuseColor.rgb*=1.-film*.30;
    }`)
   }
  }
  items.push([m,dirt,displace])
 }
 function update(dt,rain,quality){
  clock.value+=dt;wet.value=rain&&quality!=='low'?1:0
  for(let [m,dirt,drive] of items){
   m.roughness=dirt?(rain?.74:1):drive?(rain?.41:.92):.86
   if(drive)m.displacementScale=quality==='low'?0:dirt?.022:.008
   m.displacementBias=drive?-m.displacementScale*.5:0
  }
 }
 return {coat,update}
}

// Reuse the world's recursive tree generator. Switch near and distant
// instances as a group, so a trunk is never rendered twice.
export function plantation(root,trees){
 const [wood,leaves]=treeGeometry()
 const foliage=new T.MeshStandardMaterial({map:leafTexture(),alphaTest:.36,side:T.DoubleSide,roughness:.85})
 translucent(foliage)
 const bark=surface([120,86,53]),farWood=new T.CylinderGeometry(.13,.27,5,5).translate(0,2.5,0)
 const crown=new T.IcosahedronGeometry(1,0).scale(2.9,2.3,3.15).translate(0,5.9,0)
 const count=trees.length,make=(g,m,n)=>{
  let obj=new T.InstancedMesh(g,m,n);obj.count=0;obj.frustumCulled=false;obj.receiveShadow=true;root.add(obj);return obj
 }
 const near=[make(wood,bark,160),make(leaves,foliage,160)],far=[make(farWood,bark,count),make(crown,new T.MeshStandardMaterial({color:0x51773b}),count)]
 const d=new T.Object3D(),instances=trees.map(([x,z],i)=>{
  d.position.set(x,terrainHeight(x,z)-.07,z);d.scale.setScalar(.84+(i*.618%1)*.51);d.rotation.y=i*2.39;d.updateMatrix()
  return {x,z,matrix:d.matrix.clone(),tint:new T.Color().setHSL(.245+(i*.73%1)*.065,.32,.33+(i*.91%1)*.12)}
 })
 let lastX=Infinity,lastZ=Infinity,lastQ
 return (p,quality)=>{
  if(lastQ===quality&&Math.hypot(lastX-p.x,lastZ-p.z)<12)return
  lastX=p.x;lastZ=p.z;lastQ=quality
  let radius=quality==='high'?170:quality==='medium'?100:0
  for(let obj of [...near,...far])obj.count=0
  for(let obj of near)obj.castShadow=quality!=='low'
  for(let t of instances){
   const dist=Math.hypot(p.x-t.x,p.z-t.z)
   if(dist>1800)continue
   let group=dist<radius&&near[0].count<160?near:far
   if(group===far)far[1].setColorAt(far[1].count,t.tint)
   for(let obj of group)obj.setMatrixAt(obj.count++,t.matrix)
  }
  for(let obj of [...near,...far]){obj.visible=obj.count>0;obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true}
 }
}

export function tyreMist(root){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(64,64)
 for(let i=0;i<4096;i++){let r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;im.data.set([255,255,255,Math.pow(Math.max(0,1-r),1.8)*255],4*i)}
 ctx.putImageData(im,0,0)
 const tex=new T.CanvasTexture(canvas),particles=[]
 for(let i=0;i<32;i++){
  let m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}))
  m.visible=false;root.add(m);particles.push(m)
 }
 let index=0
 function emit(x,y,z,rain,dirt){
  const m=particles[index++%particles.length];m.visible=true;m.position.set(x,y+.23,z);m.scale.setScalar(.65)
  m.userData.age=0;m.userData.life=rain?.48:dirt?1:.78;m.userData.dx=Math.sin(index*5)*.65;m.userData.vy=rain?1.7:.83
  m.material.rotation=index*1.94;m.material.color.setHex(rain?0xbddeef:dirt?0xba8156:0xd3d2cc);m.material.opacity=.54
 }
 function step(dt){for(let m of particles)if(m.visible){
  let u=m.userData,t=(u.age+=dt)/u.life;m.visible=t<1
  m.position.x+=dt*u.dx;m.position.y+=u.vy*dt;m.position.z+=dt*.4;m.scale.setScalar(.65+3.6*t);m.material.opacity=.54*Math.max(0,1-t)
 }}
 return {emit,step}
}
