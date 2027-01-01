import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {wind,wetness,snow} from './ridge-uniforms.js'
import {mulberry32} from './kit/util.js'
import {stops,terrainHeight} from './world-layout.js'

export const grade=`
 vec3 low=col,high=col;
 if(ultra>.5){
  vec2 px=1./vec2(textureSize(tDiffuse,0));
  vec3 soft=vec3(0.);
  float focus=max(4.,-viewAt(vec2(.5)).z);
  float coc=clamp(abs(1./max(.5,-P.z)-1./focus)*4.,0.,1.);
  for(int i=0;i<8;i++){
   float a=float(i)*.785398;
   vec2 off=vec2(cos(a),sin(a))*px;
   vec3 c=safe(texture2D(tDiffuse,vUv+off*(1.+coc*1.65)).rgb);
   low=min(low,c);high=max(high,c);soft+=c;
  }
  col=mix(col,soft*.125,coc*.44);
 }
 if((ultra>.5||rawLook>.5)&&raining>.01&&depth<1.&&-P.z<55.){
  vec3 N=unit(cross(dFdx(P),dFdy(P)));
  if((mat3(camWorld)*N).y>.86){
   vec3 D=reflect(unit(P),N);
   for(int i=1;i<=18;i++){
    float f=float(i);vec3 q=P+D*(.14*f+.055*f*f);
    vec4 clip=proj*vec4(q,1.);
    if(clip.w<=0.)break;
    vec2 st=clip.xy/clip.w*.5+.5;
    if(any(lessThan(st,vec2(.01)))||any(greaterThan(st,vec2(.99))))break;
    float gap=viewAt(st).z-q.z;
    if(gap>0.&&gap<.15+.05*f){
     col=mix(col,safe(texture2D(tDiffuse,st).rgb),raining*mix(.28,.18,rawLook)*pow(1.-abs(dot(N,unit(P))),2.)*smoothstep(.0,.15,min(st.y,1.-st.y)));
     break;
    }
   }
  }
 }
 if(ultra>.5){
  vec4 source=proj*vec4(transpose(mat3(camWorld))*sunDir,0.);
  if(source.w>.15&&day>.8&&raining<.1){
   vec2 toSun=source.xy/source.w*.5+.5-vUv;
   float light=0.;
   for(int i=0;i<16;i++){
    vec2 st=vUv+toSun*((float(i)+jitter)*.042);
    if(all(greaterThan(st,vec2(0.)))&&all(lessThan(st,vec2(1.))))light+=step(.999997,texture2D(tDepth,st).r);
   }
   col+=vec3(1.,.79,.48)*light*.005*glow;
  }
  vec4 old=previousVP*vec4(world,1.);
  if(historyOK>.5&&depth<1.&&old.w>0.){
   vec2 st=old.xy/old.w*.5+.5;
   if(all(greaterThan(st,vec2(0.)))&&all(lessThan(st,vec2(1.)))){
    vec3 hist=clamp(texture2D(historyTex,st).rgb,low,high);
    col=mix(col,hist,.66*exp(-length(hist-col)*5.));
   }
  }
 }
 if(ro.z>1800.&&ro.y>120.){
  if(depth>=1.&&dir.y>.015){
   vec2 layer=dir.xz/(dir.y+.09)*1.76+time*vec2(.006,.002);
   float cloud=vn(layer)*.57+vn(layer*2.2)*.29+vn(layer*4.5)*.14;
   col=mix(col,vec3(.89,.91,.94)*day,smoothstep(.47,.79,cloud)*.42);
  }
  float haze=1.-exp(-.00062*length(ray));
  if(depth<1.)col=mix(col,day*vec3(.43,.54,.61),haze*.44);
  if(rawLook<.5){
   col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.936);
   col*=mix(vec3(.95,1.,1.045),vec3(1.036,1.,.96),smoothstep(.035,.66,col.g));
  }
 }`

export function cinema(scene,camera,renderer,composer,pass){
 const u=pass.uniforms,copy=new FullScreenQuad(new T.MeshBasicMaterial({toneMapped:false,depthTest:false,depthWrite:false}))
 let history,frame=0,active=false,free=false,target=new T.Vector3(),velocity=new T.Vector3(),rot=new T.Euler(0,0,0,'YXZ')
 const lastEye=new T.Vector3(),lastRotation=new T.Quaternion();let viewValid=false
 const baseRender=pass.render.bind(pass)
 pass.render=(r,w,b,dt,mask)=>{
  if(active&&(!history||history.width!==b.width||history.height!==b.height)){
   history?.dispose();history=new T.WebGLRenderTarget(b.width,b.height,{type:T.HalfFloatType,depthBuffer:false})
   u.historyOK.value=0
  }
  u.historyTex.value=history?.texture||null
  baseRender(r,w,b,dt,mask)
  if(active){r.setRenderTarget(history);copy.material.map=w.texture;copy.render(r);r.setRenderTarget(w);u.historyOK.value=1}
 }
 const rng=mulberry32(470),flakes=new T.BufferGeometry(),p=new Float32Array(5400)
 for(let i=0;i<p.length;i++)p[i]=(rng()-.5)*36
 flakes.setAttribute('position',new T.BufferAttribute(p,3))
 const particles=new T.Points(flakes,new T.ShaderMaterial({
 uniforms:{t:wind,mode:{value:0}},depthWrite:false,transparent:true,
 vertexShader:`uniform float t,mode;varying float fade;
 void main(){vec3 q=position;
 q.x+=sin(t*.83+q.y)+t*.46;q.y+=mode<.5?-t*(1.2+fract(position.x)):.48*sin(t+q.x);
 q=mod(q-cameraPosition+18.,36.)-18.;
 fade=1.-smoothstep(9.,18.,length(q));
 vec4 v=viewMatrix*vec4(cameraPosition+q,1.);
 gl_Position=projectionMatrix*v;gl_PointSize=clamp(27./max(1.,-v.z),1.,6.);}`,
 fragmentShader:`uniform float mode;varying float fade;void main(){
 gl_FragColor=vec4(mix(vec3(.87,.93,1.),vec3(1.,.86,.22),mode),fade*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`
 }))
 particles.frustumCulled=false;particles.visible=false;scene.add(particles)
 const home=stops[6],windows=new T.Group()
 windows.rotation.y=home.rot;windows.position.set(home.x,home.y,home.z);scene.add(windows)
 for(const side of [-1,1]){
 const light=new T.PointLight(0xffa655,22,9,2)
 light.position.set(side*5,2.6,14.5);windows.add(light)
 }
 const held=new Set()
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',()=>held.clear())
 return {
 get free(){return free},
 control(e,keys){
 if(e.code==='F8'){
 e.preventDefault();free=!free;held.clear();keys.clear();velocity.setScalar(0)
 target.copy(camera.position);rot.setFromQuaternion(camera.quaternion,'YXZ');return true
 }
 if(free&&['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','ShiftLeft'].includes(e.code)){
 held.add(e.code);e.preventDefault();return true
 }
 return false
 },
 fly(dt,origin,floor=terrainHeight){
 const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
 rot.y+=axis('ArrowLeft','ArrowRight')*dt*1.3
 rot.x=T.MathUtils.clamp(rot.x+axis('ArrowUp','ArrowDown')*dt,-1.52,1.52)
 camera.rotation.copy(rot)
 const dir=new T.Vector3(axis('KeyD','KeyA'),0,axis('KeyS','KeyW')).applyQuaternion(camera.quaternion)
 dir.y+=axis('KeyE','KeyQ')
 velocity.lerp(dir.normalize().multiplyScalar(held.has('ShiftLeft')?24:6),1-Math.exp(-6*dt))
 target.addScaledVector(velocity,dt).sub(origin).clampLength(0,125).add(origin)
 target.y=Math.max(target.y,Math.max(terrainHeight(target.x,target.z),floor(target.x,target.z))+.4)
 camera.position.copy(target)
 },
 tick(dt,weather,night,outdoors,quality){
 wind.value+=dt
 wetness.value=T.MathUtils.damp(wetness.value,weather==='rain'?1:0,.88,dt)
 snow.value=T.MathUtils.damp(snow.value,weather==='snow'?1:0,.32,dt)
 windows.visible=night&&camera.position.distanceToSquared(windows.position)<12000
 const flakes=weather==='snow'
 particles.visible=outdoors&&(flakes||night&&weather!=='rain'&&camera.position.z>1900)
 particles.material.uniforms.mode.value=flakes?0:1
 particles.geometry.setDrawRange(0,flakes?(quality==='low'?600:1800):90)
 active=quality==='high'&&document.getElementById('quality').value==='ultra'&&outdoors&&pass.enabled
 u.ultra.value=+active;u.raining.value=wetness.value
 if(!active){u.historyOK.value=0;history?.dispose();history=null;viewValid=false}
 if(active&&dt>0){
 if(!viewValid||lastEye.distanceTo(camera.position)>8||lastRotation.angleTo(camera.quaternion)>.35)u.historyOK.value=0;
 lastEye.copy(camera.position);lastRotation.copy(camera.quaternion);viewValid=true;
 const v=renderer.getDrawingBufferSize(new T.Vector2())
 frame=(frame+1)%8
 camera.projectionMatrix.elements[8]=([.5,.25,.75,.125,.625,.375,.875,.0625][frame]-.5)*2/v.x
 camera.projectionMatrix.elements[9]=([.333,.667,.111,.444,.778,.222,.555,.889][frame]-.5)*2/v.y
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }
 },
 finish(){if(active)camera.updateProjectionMatrix()}
 }
}
// The main scene has one shadowed sun. Its later sibling covers the
// near field. Both maps see the same light direction and colour.
export function shadowCascade(scene,sun){
 const near=new T.DirectionalLight()
 near.castShadow=true
 near.shadow.mapSize.set(1024,1024)
 Object.assign(near.shadow.camera,{left:-35,right:35,top:35,bottom:-35,near:1,far:280})
 near.shadow.camera.updateProjectionMatrix()
 near.shadow.bias=-.00023;near.shadow.normalBias=.019
 near.visible=false;scene.add(near,near.target)
 const key='getDirectionalLightInfo( directionalLight, directLight );'
 const chunk=T.ShaderChunk
 if(!chunk.lights_fragment_begin.includes('ridgeSplit')){
 chunk.lights_fragment_begin=chunk.lights_fragment_begin.replace(key,key+`
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2
  #if UNROLLED_LOOP_INDEX == 0
   float ridgeSplit=smoothstep(18.,30.,length(geometryPosition));
   directLight.color*=ridgeSplit;
  #elif UNROLLED_LOOP_INDEX == 1
   directLight.color*=1.-ridgeSplit;
  #endif
 #endif
 `)
 }
 return (camera,enabled)=>{
 near.visible=enabled
 if(!enabled)return
 near.target.position.copy(camera.position)
 near.position.copy(sun.position).sub(sun.target.position).add(camera.position)
 near.color.copy(sun.color);near.intensity=sun.intensity
 near.target.updateMatrixWorld()
 }
}

