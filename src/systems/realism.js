// Realism layer: AO, volumetric fog, leaf translucency, fractal trees, displaced rocks, particles.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {materials} from '../materials.js';
import {nearestRoad,terrainHeight,isWater,PLAYER_SPAWN} from '../world-layout.js';

let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const noise=(x,y,z=0)=>{const h=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},
  i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-i),v=f(y-j),w=f(z-k),l=THREE.MathUtils.lerp,
  p=c=>l(l(h(i,j,c),h(i+1,j,c),u),l(h(i,j+1,c),h(i+1,j+1,c),u),v);return l(p(k),p(k+1),w)};

// Procedural albedo, normal and roughness maps from one tiling height field
function surface(base,size=128){
  const H=new Float32Array(size*size),at=(x,y)=>H[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const a=x/size*Math.PI*2,b=y/size*Math.PI*2;
    H[y*size+x]=[2,5,11].reduce((s,f)=>s+noise(Math.cos(a)*f+9,Math.sin(a)*f+Math.cos(b)*f,Math.sin(b)*f)/f,0)*1.3;}
  const tex=(paint,srgb)=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),d=g.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)d.data.set([...paint(x,y),255],(y*size+x)*4);g.putImageData(d,0,0);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  return new THREE.MeshStandardMaterial({
    map:tex((x,y)=>base.map(v=>v*(.55+at(x,y)*.6)),true),
    normalMap:tex((x,y)=>{const n=new THREE.Vector3((at(x-1,y)-at(x+1,y))*4,(at(x,y+1)-at(x,y-1))*4,1).normalize();return [n.x,n.y,n.z].map(v=>v*127+128)}),
    roughnessMap:tex((x,y)=>{const r=255-at(x,y)*70;return [r,r,r]})});
}

// Alpha-masked leaf cluster
function leafTexture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  for(let i=0;i<90;i++){g.save();g.translate(40+rnd()*176,40+rnd()*176);g.rotate(rnd()*6.3);g.fillStyle=`hsl(${85+rnd()*35},${45+rnd()*25}%,${22+rnd()*22}%)`;
    g.beginPath();g.ellipse(0,0,24,10,0,0,6.3);g.fill();g.restore();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

// Cheap subsurface scattering: leaves glow when the sun is behind them
function translucent(m){if(!m||m.userData.sss)return;m.userData.sss=true;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*pow(saturate(dot(-normalize(vViewPosition),directionalLights[0].direction)),3.)*.35;
    #endif`)};
  m.customProgramCacheKey=()=>key+'|sss';m.needsUpdate=true;}

// Recursive (fractal) tree: branch parts and leaf cards merged into one geometry each
function treeGeometry(){const wood=[],leaves=[],up=new THREE.Vector3(0,1,0);
  const grow=(from,dir,len,rad,depth)=>{const to=from.clone().addScaledVector(dir,len),g=new THREE.CylinderGeometry(rad*.65,rad,len,5,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir));g.translate(...from.clone().add(to).multiplyScalar(.5).toArray());wood.push(g);
    if(!depth){for(let i=0;i<3;i++){const p=new THREE.PlaneGeometry(1.7,1.7);p.rotateX((rnd()-.5)*1.6);p.rotateY(i*1.05+rnd());p.translate(to.x,to.y,to.z);leaves.push(p);}return;}
    for(let i=0;i<3;i++){const a=i*2.1+rnd(),d=dir.clone().add(new THREE.Vector3(Math.cos(a)*.8,rnd()*.4,Math.sin(a)*.8)).normalize();grow(to,d,len*.75,rad*.6,depth-1);}};
  grow(new THREE.Vector3(),up.clone(),2.6,.32,3);return [mergeGeometries(wood),mergeGeometries(leaves)];}

export function createRealism({renderer,composer,scene,camera,sun,collision}){
  const group=new THREE.Group();group.name='realism';scene.add(group);
  const spots=(count,radius,clear)=>{const out=[];for(let i=0;i<count*20&&out.length<count;i++){
    const a=rnd()*6.283,d=15+rnd()*radius,x=PLAYER_SPAWN.x+Math.cos(a)*d,z=PLAYER_SPAWN.z+Math.sin(a)*d,r=nearestRoad(x,z,true),y=terrainHeight(x,z);
    if(r.distance<r.road.width/2+clear||isWater(x,z)||collision?.circleHits(x,z,clear)||Math.abs(terrainHeight(x+3,z)-y)>1)continue;out.push([x,y,z]);}return out;};
  const scatter=(geo,mat,list,size,solid)=>{const mesh=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Object3D();
    list.forEach(([x,y,z],i)=>{const s=size[0]+(i*.618%1)*(size[1]-size[0]);o.position.set(x,y,z);o.rotation.y=i*2.4;o.scale.setScalar(s);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
      if(solid)collision?.add({x,z,w:solid*s,d:solid*s,baseY:y,height:4,kind:'tree'});});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);};

  const [wood,leaves]=treeGeometry(),trees=spots(90,450,7);
  const leafMat=new THREE.MeshStandardMaterial({map:leafTexture(),alphaTest:.45,side:THREE.DoubleSide,roughness:.8});translucent(leafMat);
  scatter(wood,surface([125,95,70]),trees,[.8,1.4],.7);scatter(leaves,leafMat,trees,[.8,1.4]);

  // Displaced rocks
  const rock=new THREE.IcosahedronGeometry(1,4),p=rock.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(.65+noise(v.x*1.7+3,v.y*1.7,v.z*1.7)*.55+noise(v.x*5,v.y*5,v.z*5)*.14);p.setXYZ(i,v.x,v.y*.65,v.z);}
  rock.computeVertexNormals();scatter(rock,surface([140,135,125]),spots(60,400,3),[.4,1.6],1.3);

  translucent(materials.palmLeaf);
  scene.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&o.material.customProgramCacheKey()==='kx-veg-wind')translucent(o.material)});

  // Drifting pollen / leaf particles around the camera
  const n=500,pos=new Float32Array(n*3).map(()=>rnd()*40),dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const time={value:0};
  const dust=new THREE.Points(dustGeo,new THREE.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`uniform float time;void main(){vec3 q=position+vec3(time*.6+sin(time+position.y)*.5,-time*.25,sin(time*.5+position.x));
      q=mod(q-cameraPosition,40.)-20.+cameraPosition;vec4 mv=viewMatrix*vec4(q,1.);gl_PointSize=clamp(35./-mv.z,1.,5.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`void main(){float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.92,.65,a*.45);}`}));
  dust.frustumCulled=false;group.add(dust);

  // Post pass: ambient occlusion + raymarched ground fog
  for(const t of [composer.renderTarget1,composer.renderTarget2]){t.depthTexture=new THREE.DepthTexture(t.width,t.height);t.dispose();}
  const pass=new ShaderPass({uniforms:{tDiffuse:{value:null},tDepth:{value:null},invProj:{value:new THREE.Matrix4()},camWorld:{value:new THREE.Matrix4()},
      proj:{value:new THREE.Matrix4()},sunDir:{value:new THREE.Vector3()},time,fog:{value:0},ground:{value:0},day:{value:1}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse,tDepth;uniform mat4 invProj,camWorld,proj;uniform vec3 sunDir;uniform float time,fog,ground,day;varying vec2 vUv;
    vec3 viewAt(vec2 uv){vec4 q=invProj*vec4(vec3(uv,texture2D(tDepth,uv).x)*2.-1.,1.);return q.xyz/q.w;}
    float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float ok(float x){return x>=0.&&x<64.?x:0.;}
    vec3 safe(vec3 c){return vec3(ok(c.r),ok(c.g),ok(c.b));}
    vec3 unit(vec3 a){float l=length(a);return l>1e-6?a/l:vec3(0.,0.,1.);}
    void main(){
      float depth=texture2D(tDepth,vUv).x;vec3 P=viewAt(vUv),world=(camWorld*vec4(P,1.)).xyz,col=safe(texture2D(tDiffuse,vUv).rgb);
      float jitter=hash(vUv*917.);
      if(depth<1.&&-P.z<60.){vec3 N=unit(cross(dFdx(P),dFdy(P)));float occ=0.;
        for(int i=0;i<10;i++){float a=float(i)*2.4+jitter*6.28,r=(float(i)+1.)/10.;
          vec4 c=proj*vec4(P+vec3(cos(a)*r,sin(a)*r,0.)+N*r*.6,1.);vec3 S=viewAt(c.xy/c.w*.5+.5),d=S-P;
          occ+=max(dot(N,unit(d))-.15,0.)*(1.-smoothstep(.5,1.8,length(d)));}
        col*=1.-clamp(occ*.16,0.,.5)*(1.-smoothstep(40.,60.,-P.z));}
      vec3 ro=camWorld[3].xyz,ray=world-ro;float len=min(length(ray),220.),stp=len/12.,sum=0.;vec3 dir=unit(ray);
      for(int i=0;i<12;i++){vec3 q=ro+dir*stp*(float(i)+jitter);sum+=exp(-max(q.y-ground,0.)/9.)*(.3+vn(q.xz*.035+time*.08))*stp;}
      float amount=(1.-exp(-sum*fog))*(depth<1.?1.:.4),glow=pow(max(dot(dir,sunDir),0.),8.);
      col=mix(col,(vec3(.55,.64,.66)+vec3(.55,.35,.12)*glow)*day,amount);
      gl_FragColor=vec4(safe(col),1.);}`});
  pass.uniforms.time=time;
  composer.insertPass(pass,1);
  const u=pass.uniforms;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  return {pass,group,update(dt,{quality,outdoors,weather,night,groundY}){
    time.value+=dt;dust.visible=outdoors&&quality!=='low'&&weather!=='rain';
    if(quality==='low')return;
    camera.updateMatrixWorld();
    u.tDepth.value=composer.readBuffer.depthTexture;
    u.invProj.value.copy(camera.projectionMatrixInverse);u.proj.value.copy(camera.projectionMatrix);u.camWorld.value.copy(camera.matrixWorld);
    u.fog.value=!outdoors?0:weather==='rain'?.006:weather==='cloud'?.0035:.0018;
    u.ground.value=groundY;u.day.value=night?.2:1;
    u.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();}};
}
