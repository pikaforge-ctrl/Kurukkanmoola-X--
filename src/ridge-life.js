import * as T from 'three'
import {stops} from './world-layout.js'
import {mulberry32} from './kit/util.js'
import {wind} from './ridge-uniforms.js'

// Stereo balance follows the camera even while the player stands still.
export function soundscape(){
 let context,channels=[],next=0
 return (audio,camera,world,weather,night,time,active)=>{
  if(time<next)return
  next=time+.1
  const [ctx,out]=audio()
  if(!ctx||!out||ctx.state!=='running')return
  const p=camera.position,high=active&&p.z>1820&&p.y>105
  if(ctx!==context){
   if(!high)return
   context=ctx
   const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=buf.getChannelData(0),r=mulberry32(82)
   for(let i=0;i<data.length;i++)data[i]=r()*2-1
   channels=[2400,430,6200,110,2800].map((hz,i)=>{
    const gain=ctx.createGain(),pan=ctx.createStereoPanner(),filter=ctx.createBiquadFilter()
    gain.gain.value=0;filter.type=i===3?'lowpass':'bandpass';filter.frequency.value=hz
    filter.connect(gain).connect(pan).connect(out)
    if(i!==4){
     const src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.connect(filter);src.start(0,i*.65)
    }
    return {gain,pan,filter}
   })
  }
  const now=ctx.currentTime
  function place(i,x,z,level,range){
   const c=channels[i],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),m=camera.matrixWorld.elements
   c.pan.pan.setTargetAtTime(T.MathUtils.clamp((dx*m[0]+dz*m[2])/(d+.1),-1,1),now,.15)
   c.gain.gain.setTargetAtTime(high?level/(1+(d/range)**2):0,now,.19)
  }
  const fall=stops[4]
  place(0,fall.x+10*Math.sin(fall.rot),fall.z+10*Math.cos(fall.rot),.68,29)
  place(1,p.x+10,p.z+Math.sin(time*.23)*8,.15+.05*Math.sin(time*.43),24)
  place(2,p.x-6,p.z+5,weather==='rain'?.22:0,15)
  let dist=115,vehicle
  if(high)for(const v of world.traffic){
   if(!v.mesh.visible)continue
   const d=v.mesh.position.distanceTo(p)
   if(d<dist){dist=d;vehicle=v.mesh.position}
  }
  place(3,vehicle?.x??p.x,vehicle?.z??p.z,vehicle?.isVector3?.5:0,26)
  place(4,p.x+Math.sin(time*.14)*18,p.z-10,.046,26)
  if(high&&!night&&weather!=='rain'&&Math.random()<.015){
   const o=ctx.createOscillator(),a=ctx.createGain()
   o.frequency.setValueAtTime(2300,now);o.frequency.exponentialRampToValueAtTime(3700,now+.13)
   a.gain.setValueAtTime(0,now);a.gain.linearRampToValueAtTime(.8,now+.023);a.gain.linearRampToValueAtTime(0,now+.15)
   o.connect(a).connect(channels[4].filter);o.start();o.stop(now+.17)
  }
 }
}
export function plume(group,x,y,z){
 const g=new T.BufferGeometry(),v=new Float32Array(90)
 for(let i=0;i<30;i++)v[i*3]=i/30
 g.setAttribute('position',new T.BufferAttribute(v,3))
 const o=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:wind},
 vertexShader:`uniform float t;varying float a;
 void main(){float f=fract(position.x+t*.104);a=(1.-f)*.135;
 vec3 p=vec3(f*f*6.+sin(f*12.+t)*f,f*8.,cos(t*1.6+f*9.)*f);
 vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(160.,(410.+1500.*f)/max(1.,-q.z));}`,
 fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.67,.69,.7,a*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`}))
 o.position.set(x,y,z);o.frustumCulled=false;group.add(o)
}
