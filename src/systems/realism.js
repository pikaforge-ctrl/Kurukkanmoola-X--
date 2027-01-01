import {grade} from '../cinema.js'
// Realism layer: AO, volumetric fog, leaf translucency, fractal trees, displaced rocks, particles.
import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {materials} from '../materials.js';
import {nearestRoad,terrainHeight,isWater,PLAYER_SPAWN,watercourses,waterInfo,inFallsArena} from '../world-layout.js';

let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const noise=(x,y,z=0)=>{const h=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-Math.floor(s)},
  i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-i),v=f(y-j),w=f(z-k),l=THREE.MathUtils.lerp,
  p=c=>l(l(h(i,j,c),h(i+1,j,c),u),l(h(i,j+1,c),h(i+1,j+1,c),u),v);return l(p(k),p(k+1),w)};

// Procedural albedo, normal and roughness maps from one tiling height field
export function surface(base,size=128){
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
export function leafTexture(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
  for(let i=0;i<90;i++){g.save();g.translate(40+rnd()*176,40+rnd()*176);g.rotate(rnd()*6.3);g.fillStyle=`hsl(${85+rnd()*35},${45+rnd()*25}%,${22+rnd()*22}%)`;
    g.beginPath();g.ellipse(0,0,24,10,0,0,6.3);g.fill();g.restore();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

// Cheap subsurface scattering: leaves glow when the sun is behind them
export function translucent(m){if(!m||m.userData.sss)return;m.userData.sss=true;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*pow(saturate(dot(-normalize(vViewPosition),directionalLights[0].direction)),3.)*.35;
    #endif`)};
  m.customProgramCacheKey=()=>key+'|sss';m.needsUpdate=true;}

// Recursive (fractal) tree: branch parts and leaf cards merged into one geometry each
export function treeGeometry(){const wood=[],leaves=[],up=new THREE.Vector3(0,1,0);
  const grow=(from,dir,len,rad,depth)=>{const to=from.clone().addScaledVector(dir,len),g=new THREE.CylinderGeometry(rad*.65,rad,len,5,1,true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir));g.translate(...from.clone().add(to).multiplyScalar(.5).toArray());wood.push(g);
    if(!depth){for(let i=0;i<3;i++){const p=new THREE.PlaneGeometry(1.7,1.7);p.rotateX((rnd()-.5)*1.6);p.rotateY(i*1.05+rnd());p.translate(to.x,to.y,to.z);leaves.push(p);}return;}
    for(let i=0;i<3;i++){const a=i*2.1+rnd(),d=dir.clone().add(new THREE.Vector3(Math.cos(a)*.8,rnd()*.4,Math.sin(a)*.8)).normalize();grow(to,d,len*.75,rad*.6,depth-1);}};
  grow(new THREE.Vector3(),up.clone(),2.6,.32,3);return [mergeGeometries(wood),mergeGeometries(leaves)];}

export function createRealism({renderer,composer,scene,camera,sun,collision,water}){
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
  const bark=surface([125,95,70]);scatter(wood,bark,trees,[.8,1.4],.7);scatter(leaves,leafMat,trees,[.8,1.4]);

  // Displaced rocks
  const rock=new THREE.IcosahedronGeometry(1,4),p=rock.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(.65+noise(v.x*1.7+3,v.y*1.7,v.z*1.7)*.55+noise(v.x*5,v.y*5,v.z*5)*.14);p.setXYZ(i,v.x,v.y*.65,v.z);}
  rock.computeVertexNormals();scatter(rock,surface([140,135,125]),spots(60,400,3),[.4,1.6],1.3);

  // Kerala river banks: wet mossy boulders at the water's edge and leafy trees behind, grouped in 400 m cells so far ones are hidden
  const cells=new Map(),put=(kind,x,y,z)=>{if(inFallsArena(x,z))return;const k=Math.floor(x/400)+':'+Math.floor(z/400);let c=cells.get(k);if(!c)cells.set(k,c={x:(Math.floor(x/400)+.5)*400,z:(Math.floor(z/400)+.5)*400,rocks:[],trees:[]});c[kind].push([x,y,z]);};
  const open=(x,z,clear)=>{const r=nearestRoad(x,z,true);return r.distance>r.road.width/2+clear&&!collision?.circleHits(x,z,clear);};
  for(const w of watercourses)for(let i=1;i<w.points.length;i++){const a=w.points[i-1],b=w.points[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    for(let s=0;s<l;s+=9)for(const side of [-1,1]){const at=off=>[a[0]+(b[0]-a[0])*s/l+nx*side*off+(rnd()-.5)*4,a[1]+(b[1]-a[1])*s/l+nz*side*off+(rnd()-.5)*4];
      let [x,z]=at(w.width/2-1+rnd()*3);if(rnd()<.55&&open(x,z,3))put('rocks',x,terrainHeight(x,z)+.1,z);
      [x,z]=at(w.width/2+7+rnd()*14);if(rnd()<.35&&!isWater(x,z)&&open(x,z,6))put('trees',x,terrainHeight(x,z)-.1,z);}}
  // Falls: boulders flanking the drop, and drifting mist
  const falls=water?.cascades??[],mistAt=[];
  for(let i=0;i<falls.length;i+=3){const [x,,z]=falls[i];for(const dx of [-9,-5,5,9]){const px=x+dx+rnd()*3,pz=z+(rnd()-.5)*6;if(waterInfo(px,pz).distance>-3&&open(px,pz,2))put('rocks',px,terrainHeight(px,pz),pz);}}
  const wetRock=surface([72,80,62]);wetRock.roughness=.45;
  const bank=[];
  for(const c of cells.values()){const start=group.children.length;if(c.rocks.length)scatter(rock,wetRock,c.rocks,[.5,2.4]);
    if(c.trees.length){scatter(wood,bark,c.trees,[.8,1.7]);scatter(leaves,leafMat,c.trees,[.8,1.7]);}bank.push({...c,meshes:group.children.slice(start)});}
  if(falls.length){const near=falls.filter(p=>Math.hypot(p[0]+5000,p[2]+3000)<600),low=(near.length?near:[...falls]).sort((a,b)=>a[1]-b[1]).slice(0,14);for(let i=0;i<1400;i++){const f=low[i%low.length];mistAt.push(f[0]+(rnd()-.5)*12,f[1]+1,f[2]+(rnd()-.5)*12);}}
  const mistGeo=new THREE.BufferGeometry();mistGeo.setAttribute('position',new THREE.Float32BufferAttribute(mistAt,3));
  const mistTime={value:0},mist=new THREE.Points(mistGeo,new THREE.ShaderMaterial({uniforms:{time:mistTime},transparent:true,depthWrite:false,
    vertexShader:`uniform float time;varying float a;void main(){float s=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5),k=fract(time*.25+s);vec3 q=position+vec3(sin(s*40.)*k*5.,k*9.-k*k*4.,cos(s*31.)*k*5.);
      vec4 mv=viewMatrix*vec4(q,1.);a=(1.-k)*.22;gl_PointSize=clamp((1.+k*3.)*420./-mv.z,1.,90.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.86,.91,.93,a*smoothstep(.5,0.,length(gl_PointCoord-.5)));}`}));
  mist.frustumCulled=false;mist.renderOrder=4;group.add(mist);

  translucent(materials.palmLeaf);
  scene.traverse(o=>{if(o.material&&!Array.isArray(o.material)&&o.material.customProgramCacheKey()==='kx-veg-wind')translucent(o.material)});

  // Drifting pollen / leaf particles around the camera
  const n=500,pos=new Float32Array(n*3).map(()=>rnd()*40),dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const time={value:0};
  const dust=new THREE.Points(dustGeo,new THREE.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`uniform float time;void main(){vec3 q=position+vec3(time*.6+sin(time+position.y)*.5,-time*.25,sin(time*.5+position.x));
      q=mod(q-cameraPosition,40.)-20.+cameraPosition;vec4 mv=viewMatrix*vec4(q,1.);gl_PointSize=clamp(35./-mv.z,1.,5.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`void main(){float a=smoothstep(.5,.1,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.92,.65,a*.45);}`}));
  dust.frustumCulled=false;group.add(dust);

  // Post pass: ambient occlusion + raymarched ground fog
  for(const t of [composer.renderTarget1,composer.renderTarget2]){t.depthTexture=new THREE.DepthTexture(t.width,t.height);t.dispose();}
  const pass=new ShaderPass({uniforms:{tDiffuse:{value:null},tDepth:{value:null},invProj:{value:new THREE.Matrix4()},camWorld:{value:new THREE.Matrix4()},
      historyTex:{value:null},historyOK:{value:0},raining:{value:0},ultra:{value:0},rawLook:{value:0},previousVP:{value:new THREE.Matrix4()},blur:{value:0},proj:{value:new THREE.Matrix4()},sunDir:{value:new THREE.Vector3()},time,fog:{value:0},ground:{value:0},day:{value:1}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse,tDepth,historyTex; uniform float historyOK,raining,ultra,rawLook;uniform mat4 invProj,camWorld,proj,previousVP;uniform float blur;uniform vec3 sunDir;uniform float time,fog,ground,day;varying vec2 vUv;
    vec3 viewAt(vec2 uv){vec4 q=invProj*vec4(vec3(uv,texture2D(tDepth,uv).x)*2.-1.,1.);return q.xyz/q.w;}
    float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float ok(float x){return x>=0.&&x<64.?x:0.;}
    vec3 safe(vec3 c){return vec3(ok(c.r),ok(c.g),ok(c.b));}
    vec3 unit(vec3 a){float l=length(a);return l>1e-6?a/l:vec3(0.,0.,1.);}
    void main(){
      float depth=texture2D(tDepth,vUv).x;vec3 P=viewAt(vUv),world=(camWorld*vec4(P,1.)).xyz,col=safe(texture2D(tDiffuse,vUv).rgb);
      // Depth-reprojected camera shutter. Keep the cockpit and nearby bodywork crisp.
      if(blur>0.001 && depth<1. && -P.z>9.){
        vec4 last=previousVP*vec4(world,1.);
        if(last.w>0.){
          vec2 delta=(last.xy/last.w*.5+.5-vUv)*blur;
          delta*=min(1.,.021/max(length(delta),.00001))*smoothstep(9.,22.,-P.z);
          float weights=1.;
          for(int i=1;i<=5;i++){
            vec2 st=clamp(vUv+delta*float(i)*.2,vec2(.001),vec2(.999));
            float keep=1.-smoothstep(.06,.24,abs(viewAt(st).z-P.z)/max(1.,-P.z));
            col+=safe(texture2D(tDiffuse,st).rgb)*keep;weights+=keep;
          }
          col/=weights;
        }
      }
      float jitter=hash(vUv*917.);
      if(depth<1.&&-P.z<60.){vec3 N=unit(cross(dFdx(P),dFdy(P)));float occ=0.;vec3 bounced=vec3(0.);
        for(int i=0;i<10;i++){float a=float(i)*2.4+jitter*6.28,r=(float(i)+1.)/10.;
          vec4 c=proj*vec4(P+vec3(cos(a)*r,sin(a)*r,0.)+N*r*.6,1.);vec3 S=viewAt(c.xy/c.w*.5+.5),d=S-P;
          float visibleSurface=max(dot(N,unit(d))-.15,0.)*(1.-smoothstep(.5,1.8,length(d)));
          occ+=visibleSurface;
          if(ultra>.5||rawLook>.5)bounced+=min(vec3(1.4),safe(texture2D(tDiffuse,c.xy/c.w*.5+.5).rgb))*visibleSurface;}
        col+=bounced*col*mix(.046,.027,rawLook);col*=1.-clamp(occ*mix(.16,.12,rawLook),0.,mix(.5,.32,rawLook))*(1.-smoothstep(40.,60.,-P.z));}
      vec3 ro=camWorld[3].xyz,ray=world-ro;float len=min(length(ray),220.),stp=len/12.,sum=0.;vec3 dir=unit(ray);
      for(int i=0;i<12;i++){vec3 q=ro+dir*stp*(float(i)+jitter);sum+=exp(-max(q.y-ground,0.)/9.)*(.3+vn(q.xz*.035+time*.08))*stp;}
      float amount=(1.-exp(-sum*fog))*(depth<1.?1.:.4),glow=pow(max(dot(dir,sunDir),0.),8.);
      col=mix(col,(vec3(.55,.64,.66)+vec3(.55,.35,.12)*glow*(1.-rawLook*.8))*day,amount);
      ${grade}
      // Small linear-light chroma correction before the single OutputPass.
      if(rawLook>.5)col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.92);
      gl_FragColor=vec4(safe(col),1.);}`});
  pass.uniforms.time=time;
  composer.insertPass(pass,1);
  const u=pass.uniforms,previous=new THREE.Matrix4(),lastPos=new THREE.Vector3(),lastQ=new THREE.Quaternion()
  let valid=false;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  return {pass,group,update(dt,{quality,raw=false,outdoors,weather,night,groundY,speed=0}){
    u.rawLook.value=Number(raw);
    time.value+=dt;mistTime.value+=dt;mist.visible=quality!=='low';
    for(const c of bank){const near=Math.hypot(c.x-camera.position.x,c.z-camera.position.z)<(quality==='high'?800:550);for(const m of c.meshes)m.visible=near;}
    if(water){const mud=water.material.userData.uniforms.uMud;mud.value+=((weather==='rain'?1:0)-mud.value)*Math.min(1,dt*.3);}dust.visible=outdoors&&!raw&&quality!=='low'&&weather!=='rain';
    if(quality==='low')return;
    camera.updateMatrixWorld();
    const rolling=outdoors&&quality==='high'&&dt>0&&dt<.1&&speed>7
    u.previousVP.value.copy(previous)
    u.blur.value=valid&&rolling&&lastPos.distanceTo(camera.position)<6&&lastQ.angleTo(camera.quaternion)<.22?
      THREE.MathUtils.smoothstep(speed,7,29)*Math.min(raw?.25:.65,(raw?.004:.009)/dt):0
    previous.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    lastPos.copy(camera.position);lastQ.copy(camera.quaternion);valid=rolling
    u.tDepth.value=composer.readBuffer.depthTexture;
    u.invProj.value.copy(camera.projectionMatrixInverse);u.proj.value.copy(camera.projectionMatrix);u.camWorld.value.copy(camera.matrixWorld);
    u.fog.value=!outdoors?0:(weather==='rain'?.006:weather==='cloud'?.0035:.0018)*(raw?.66:1);
    u.ground.value=groundY;u.day.value=night?.2:1;
    u.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();}};
}

