import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {materials as M} from './materials.js';
import {terrainHeight,surfaceHeight,waterInfo,isWater,nearestRoad,forestZone,heights,NX,NZ,TERRAIN_STEP} from './world-layout.js';
import {inside as insidePark} from './kmx-layout.js';
const dummy=new THREE.Object3D(),color=new THREE.Color();
const smoothstep=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const cDry=new THREE.Color('#b9b274'),cLush=new THREE.Color('#4c7a3a'),cMud=new THREE.Color('#8d8a6a'),cBed=new THREE.Color('#6d7552'),cLaterite=new THREE.Color('#b0845a'),cRock=new THREE.Color('#8a8579');
// Ground colour per vertex: forest floor, farmland, hill meadow, wet mud on river banks, river-bed, laterite soil patches in town and bare rock on steep slopes.
function terrainTint(x,z,y,slope,n,out,wear){
  const forest=forestZone(x,z);
  out.set(forest?'#6a8a4c':y>440?'#b1b398':z<-1400&&x>-3000&&x<0?'#aec47c':'#98b373');
  if(!forest&&y<440){const pt=Math.sin(x*.021+Math.sin(z*.017)*2)*Math.sin(z*.019+Math.sin(x*.013)*2);out.lerp(pt>0?cDry:cLush,Math.abs(pt)*(pt>0?.3:.22));}   // dry and lush patches so open ground is not one flat carpet
  const wi=waterInfo(x,z);
  if(wi.distance<0)out.copy(cBed);else if(wi.distance<16)out.lerp(cMud,smoothstep(16,0,wi.distance)*.7);
  if(!forest){const town=Math.max(0,1-Math.hypot(x/1150,z/880));if(town>0)out.lerp(cLaterite,town*(.08+.3*n*n));}
  if(slope>.5)out.lerp(cRock,smoothstep(.5,.95,slope)*.85);
  if(insidePark({x,z}))out.lerp(cLush,.18);
  const road=nearestRoad(x,z,true);
  const verge=1-smoothstep(0,32,road.distance-road.road.width*.5);
  const bank=1-smoothstep(0,30,wi.distance);
  const village=1-smoothstep(600,1850,Math.hypot(x,z));
  const land=smoothstep(-2,3,wi.distance)*(1-smoothstep(.35,.7,slope))*(1-smoothstep(300,460,y));
  wear.push(land*(forest?.12:.24+.105*village+.19*verge+.19*bank+.10*(n-.5)),.245*verge+.52*bank);

}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function windMaterial(base,uniform,strength=.12){const material=base.clone();material.onBeforeCompile=shader=>{shader.uniforms.uLandscapeTime=uniform;shader.vertexShader='uniform float uLandscapeTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 windPosition=instanceMatrix*vec4(position,1.0);\ntransformed.x += sin(uLandscapeTime*1.6+windPosition.x*.19+windPosition.z*.13)*${strength.toFixed(3)}*pow(max(0.0,position.y),1.3);\n#endif`);};material.customProgramCacheKey=()=>`kx-wind-${strength}`;return material;}
function mountainArea(x,z){
 // Western-Ghats mountain/viewpoint zone. Keep scenic grass and wildlife concentrated here.
 return (x < -3150 && z > 1900) || (x < -2500 && z > 2500 && z < 3900);
}
function instanced(geo,material,points,parent){const mesh=new THREE.InstancedMesh(geo,material,points.length);points.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.set(0,p[3]||0,0);dummy.scale.set(p[4]||1,p[5]||p[4]||1,p[6]||p[4]||1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(p[7]){color.set(p[7]);mesh.setColorAt(i,color);}});mesh.computeBoundingSphere();mesh.receiveShadow=true;parent.add(mesh);return mesh;}
// Bake seamless patch boundaries and sand streaks once. Mipmaps filter distant detail.
function groundPattern(){
 const size=256, data=new Uint8Array(size*size*4), random=rng(853);
 for(let channel=0;channel<2;channel++){
  const field=new Float32Array(size*size);
  let total=0;
  for(let cells=4,weight=1;cells<=size;cells*=2,weight*=.68){
   const grid=Float32Array.from({length:cells*cells},random);
   total+=weight;
   for(let y=0;y<size;y++){
    const v=y*cells/size,j=Math.floor(v),fy=smoothstep(0,1,v-j);
    const row=j*cells,next=((j+1)%cells)*cells;
    for(let x=0;x<size;x++){
     const u=x*cells/size,i=Math.floor(u),k=(i+1)%cells,fx=smoothstep(0,1,u-i);
     const top=grid[row+i]*(1-fx)+grid[row+k]*fx;
     const bottom=grid[next+i]*(1-fx)+grid[next+k]*fx;
     field[y*size+x]+=weight*(top*(1-fy)+bottom*fy);
    }
   }
  }
  for(let i=0;i<field.length;i++)data[i*4+channel]=255*Math.min(1,Math.max(0,.5+2*(field[i]/total-.5)));
 }
 const tex=new THREE.DataTexture(data,size,size);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.generateMipmaps=true;
 tex.minFilter=THREE.LinearMipmapLinearFilter;
 tex.magFilter=THREE.LinearFilter;
 tex.needsUpdate=true;
 return tex;
}
function villageGround(){
 const material=M.grass.clone(),pattern=groundPattern();
 material.vertexColors=true;
 material.color.set('#c4e1b1');
 material.normalScale.setScalar(.55);
 material.onBeforeCompile=shader=>{
  shader.uniforms.groundPattern={value:pattern};
  shader.vertexShader='attribute vec2 groundWear; varying vec2 vWear;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vWear=groundWear;`);
  shader.fragmentShader='uniform sampler2D groundPattern; varying vec2 vWear;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec3 turf=texture2D(map,vMapUv).rgb;
    vec2 patchNoise=texture2D(groundPattern,mat2(.23,.09,-.09,.23)*vMapUv).rg;
    float grain=clamp(dot(turf,vec3(.25,.6,.15))*3.5,.0,1.0);
    float bare=smoothstep(.93,1.10,vWear.x+patchNoise.r+.24*(grain-.5));
    float sand=smoothstep(.80,1.10,patchNoise.g+vWear.y);
    vec3 earth=mix(vec3(.31,.105,.044),vec3(.61,.425,.222),sand);
    earth*=.52+.68*grain+.32*patchNoise.g;
    diffuseColor.rgb*=turf*vec3(.9,1.17,.8);
   #endif`).replace('#include <color_fragment>',`#include <color_fragment>
   #ifdef USE_MAP
    diffuseColor.rgb=mix(diffuseColor.rgb,earth,bare);
   #endif`);
 };
 return material;
}
export function buildLandscape(scene,colliders){
 const time={value:0},terrainMeshes=[],waterMeshes=[],forestMeshes=[],stats={terrainTriangles:0,farTrees:0,nearTrees:0,grassClumps:0,teaBushes:0};
 const groundMaterial=villageGround();
 // World-space UVs keep the photographed grass at metre scale, not 70 m tiles.
 for(const t of [groundMaterial.map,groundMaterial.normalMap,groundMaterial.roughnessMap])if(t){t.repeat.set(1,1);t.needsUpdate=true;}
 for(let iz=0;iz<NZ;iz+=20)for(let ix=0;ix<NX;ix+=20){const sx=Math.min(20,NX-ix),sz=Math.min(20,NZ-iz),pos=[],uv=[],colors=[],wear=[],indices=[];
  const w=sx*2,h=sz*2,normals=[],zones=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const x=-6000+(ix+i/2)*25,z=-4150+(iz+j/2)*25,y=terrainHeight(x,z)
   const dx=terrainHeight(x+12,z)-terrainHeight(x-12,z),dz=terrainHeight(x,z+12)-terrainHeight(x,z-12)
   const slope=Math.hypot(dx,dz)/24,n=.5+.5*Math.sin(x*.021+Math.cos(z*.033))*Math.cos(z*.018)
   const bump=((i+j)%2||i%2)?.055*Math.sin(x*.33+z*.23):0
   pos.push(x,y+bump,z);uv.push(x/5,z/5)
   const len=Math.hypot(dx,24,dz);normals.push(-dx/len,24/len,-dz/len)
   zones.push(forestZone(x,z)?1:0,Math.min(100,waterInfo(x,z).distance),slope);terrainTint(x,z,y,slope,n,color,wear);color.multiplyScalar(.78+.31*n);colors.push(color.r,color.g,color.b)
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i,b=a+1,c=a+w+1,d=c+1;indices.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute("zones",new THREE.Float32BufferAttribute(zones,3));g.setIndex(indices);g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));const m=new THREE.Mesh(g,groundMaterial);m.receiveShadow=true;m.userData.terrain=true;scene.add(m);terrainMeshes.push(m);stats.terrainTriangles+=indices.length/3;
 }
 const occupied=(x,z,r=1)=>colliders.some(c=>x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r);
 // A spatial index prevents dense instanced foliage from intersecting buildings.
 const cells=new Map();for(const c of colliders){for(let iz=Math.floor((c.minZ-8)/100);iz<=Math.floor((c.maxZ+8)/100);iz++)for(let ix=Math.floor((c.minX-8)/100);ix<=Math.floor((c.maxX+8)/100);ix++){const k=ix+':'+iz;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(c);}}
 function clear(x,z,margin=3){const r=nearestRoad(x,z,true);return !isWater(x,z)&&r.distance>r.road.width/2+margin&&!(cells.get(Math.floor(x/100)+':'+Math.floor(z/100))||[]).some(c=>x>c.minX-margin&&x<c.maxX+margin&&z>c.minZ-margin&&z<c.maxZ+margin);}

 // Tea rows follow the actual hillside at each bush, not a stack of flat boxes.
 const teaGeometry=new THREE.IcosahedronGeometry(1,0),teaPoints=[];const teaRandom=rng(90210);
 for(let patch=0;patch<36;patch++){const cx=-4700+patch%6*270,cz=660+Math.floor(patch/6)*195;for(let row=0;row<18;row++)for(let col=0;col<48;col++){const x=cx+col*2.6,z=cz+row*5+Math.sin(col*.08+patch)*8;if(!clear(x,z,5))continue;teaPoints.push([x,terrainHeight(x,z)+.65,z,teaRandom()*6.28,1.65,.85,1.65,patch%2?'#49642e':'#5d7736']);}}
 // Keep one draw per visible plantation cell rather than submitting the entire district.
 const teaCells=new Map(),teaMaterial=new THREE.MeshStandardMaterial({color:'white',roughness:.98})
 for(const pt of teaPoints){
  const key=Math.floor(pt[0]/360)+':'+Math.floor(pt[2]/360)
  if(!teaCells.has(key))teaCells.set(key,[])
  teaCells.get(key).push(pt)
 }
 for(const points of teaCells.values())instanced(teaGeometry,teaMaterial,points,scene).castShadow=false
 stats.teaBushes=teaPoints.length;


 // Low-poly Kerala mountain wildlife, placed as static scenic encounters.
 const animalRoot=new THREE.Group(); scene.add(animalRoot);
 const animalMat={
   dark:new THREE.MeshStandardMaterial({color:'#43372b',roughness:.95}),
   brown:new THREE.MeshStandardMaterial({color:'#7a593b',roughness:.95}),
   tan:new THREE.MeshStandardMaterial({color:'#b18a5e',roughness:.95}),
   grey:new THREE.MeshStandardMaterial({color:'#77736a',roughness:.98}),
   black:new THREE.MeshStandardMaterial({color:'#26251f',roughness:.98}),
   white:new THREE.MeshStandardMaterial({color:'#d8d0bf',roughness:.95})
 };
 function primitiveAnimal(kind,x,z,scale=1,rot=0){
   const g=new THREE.Group();
   g.position.set(x,terrainHeight(x,z),z); g.rotation.y=rot; g.scale.setScalar(scale); animalRoot.add(g);
   const body=(m,sx,sy,sz,px,py,pz)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);q.position.set(px,py,pz);g.add(q);return q;};
   const sph=(m,sx,sy,sz,px,py,pz)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),m);q.scale.set(sx,sy,sz);q.position.set(px,py,pz);g.add(q);return q;};
   const leg=(m,px,pz,h)=>{const q=new THREE.Mesh(new THREE.CylinderGeometry(.09,.12,h,6),m);q.position.set(px,h/2,pz);g.add(q);};
   const horn=(px,pz,lean)=>{const q=new THREE.Mesh(new THREE.ConeGeometry(.055,.48,6),animalMat.white);q.position.set(px,1.42,pz);q.rotation.z=lean;q.rotation.x=.1;g.add(q);};

   if(kind==='Nilgiri Tahr'){
     sph(animalMat.tan,.52,.38,.9,0,1.0,0); sph(animalMat.tan,.34,.34,.38,0,1.38,-.52);
     for(const [px,pz] of [[-.27,-.3],[.27,-.3],[-.27,.3],[.27,.3]]) leg(animalMat.dark,px,pz,.72);
     horn(-.16,-.67,-.22); horn(.16,-.67,.22);
   } else if(kind==='Sambar Deer'){
     sph(animalMat.brown,.62,.48,1.0,0,1.05,0); sph(animalMat.brown,.34,.32,.55,0,1.45,-.65);
     for(const [px,pz] of [[-.3,-.35],[.3,-.35],[-.3,.35],[.3,.35]]) leg(animalMat.dark,px,pz,.9);
     horn(-.18,-.88,-.16); horn(.18,-.88,.16);
   } else if(kind==='Gaur'){
     sph(animalMat.dark,.85,.7,1.25,0,1.15,0); sph(animalMat.dark,.46,.45,.55,0,1.52,-.83);
     for(const [px,pz] of [[-.45,-.42],[.45,-.42],[-.45,.42],[.45,.42]]) leg(animalMat.dark,px,pz,1.05);
     horn(-.24,-1.05,-.18); horn(.24,-1.05,.18);
     body(animalMat.white,.08,.45,.75,-.44,1.15,-.02); body(animalMat.white,.08,.45,.75,.44,1.15,-.02);
   } else if(kind==='Asian Elephant'){
     sph(animalMat.grey,1.0,.82,1.55,0,1.25,0); sph(animalMat.grey,.65,.65,.72,0,1.65,-1.05);
     for(const [px,pz] of [[-.6,-.58],[.6,-.58],[-.6,.58],[.6,.58]]) leg(animalMat.grey,px,pz,1.25);
     const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,.9,8),animalMat.grey);
     trunk.position.set(0,1.18,-1.48); trunk.rotation.x=-.35; g.add(trunk);
     sph(animalMat.grey,.16,.16,.08,-.47,1.75,-1.35); sph(animalMat.grey,.16,.16,.08,.47,1.75,-1.35);
   } else if(kind==='Leopard'){
     sph(animalMat.tan,.55,.38,1.05,0,.9,0); sph(animalMat.tan,.34,.32,.4,0,1.18,-.62);
     for(const [px,pz] of [[-.28,-.35],[.28,-.35],[-.28,.35],[.28,.35]]) leg(animalMat.tan,px,pz,.65);
     for(const [sx,sz] of [[-.12,-.72],[.12,-.72],[-.12,-.54],[.12,-.54]]) sph(animalMat.black,.035,.035,.035,sx,1.24,sz);
     const tail=new THREE.Mesh(new THREE.CylinderGeometry(.035,.07,.8,6),animalMat.tan);tail.position.set(.45,.9,.7);tail.rotation.x=1.0;tail.rotation.z=.3;g.add(tail);
   }
   g.userData.animalKind=kind;
   return g;
 }
 const wildlife=[
   ['Nilgiri Tahr',-4570,2940,.9,.25],
   ['Sambar Deer',-4310,3210,1.0,-.35],
   ['Gaur',-3880,2940,1.15,.55],
   ['Asian Elephant',-3500,2750,1.0,-.6],
   ['Leopard',-4040,3480,.85,.15],
   ['Sambar Deer',-4690,3320,.9,.8]
 ];
 wildlife.forEach(a=>primitiveAnimal(...a));

 function update(t,p,quality){time.value=t;}
 return {terrainMeshes,waterMeshes,simpleWater:null,update,stats,clear};
}
