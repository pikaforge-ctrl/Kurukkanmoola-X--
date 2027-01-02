import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const {sin,cos,PI}=Math;
let shared;
export function animalRenderer(scene,ground){
 let library;
 const rigs=new Map();
 // Wait for the first visible animal or an explicit prefetch. Existing simple
 // models keep working while the shared detailed rig library downloads.
 let ready;
 function load(){
  if(ready)return ready;
  if(typeof window==='undefined')return ready=Promise.resolve();
  shared??=new GLTFLoader().loadAsync(new URL('../../assets/models/fauna.glb',import.meta.url).href);
  ready=shared.then(g=>library=g.scene).catch(e=>console.error('Animal model load failed',e));
  return ready;
 }
 function begin(){for(const r of rigs.values())r.root.visible=false}
 function draw(a,t,key=a){
  if(!library){load();return false;}
  const k=a.kind||'elephant';
  let r=rigs.get(key);
  if(!r){
   const source=library.getObjectByName(k);
   if(!source)return false;
   // Clone bone transforms per animal while sharing immutable geometry and maps.
   const root=source.clone(),parts={},bones=new Map();
   let skin;
   root.traverse(o=>{
    if(o.isSkinnedMesh)skin=o;
    if(!o.isBone)return;
    parts[o.name.slice(k.length+1)]=o;
    bones.set(o.name,o);
    if(a.stag===false&&o.name.includes('antler'))o.scale.setScalar(.0001);
   });
   const template=source.children.find(o=>o.isSkinnedMesh);
   const skeleton=template.skeleton.clone();
   skeleton.bones=template.skeleton.bones.map(o=>bones.get(o.name));
   skin.bind(skeleton,template.bindMatrix);
   skin.castShadow=skin.receiveShadow=true;
   skin.computeBoundingSphere();
   skin.boundingSphere.radius*=1.42;
   scene.add(root);
   r={root,parts,skin,x:a.x,z:a.z,t,cycle:a.phase||0,motion:0,dip:0,yaw:a.yaw};
   rigs.set(key,r);
  }
  const {root,parts:p}=r,scale=a.scale||1,dt=Math.min(.1,Math.max(0,t-r.t)),dist=Math.hypot(a.x-r.x,a.z-r.z);
  const hip=r.hip??=(p.leg1x1?.position.y||.25),swim=k==='otter'||k==='crocodile',fast=['chase','flee'].includes(a.state);
  const blend=1-Math.exp(-dt*10);
  r.motion+=((dist>.0001?1:0)-r.motion)*blend;
  r.cycle+=Math.min(dist,dt*10)*2*PI/(scale*hip*(k==='elephant'?1.13:fast?2.88:1.62));
  r.yaw+=Math.atan2(sin(a.yaw-r.yaw),cos(a.yaw-r.yaw))*blend;
  Object.assign(r,{x:a.x,z:a.z,t});
  const phase=r.cycle,b=t+(r.offset??=(a.phase||0)*.13),m=r.motion,ele=k==='elephant';
  const strike=a.state==='strike'?sin(a.wind*5.7):0;
  const feed={deer:1.36,sambar:1.4,tahr:1.16,goat:1.15,boar:.47,gaur:.93,cow:1.07,buffalo:.87,chicken:1.39}[k]||0;
  r.dip+=((a.state==='graze'?feed*(.88+.11*cos(b*(k==='chicken'?6:1.4))):0)-r.dip)*(1-Math.exp(-dt*3));
  root.visible=true;root.scale.setScalar(scale);
  const lift=swim?(k==='otter'?-.148:-.073)+.018*sin(t*3):a.state==='bathe'?.091*sin(t*2):-.035*hip*m*cos(2*phase);
  root.position.set(a.x+sin(r.yaw)*strike*.23,a.y+lift*scale,a.z+cos(r.yaw)*strike*.23);
  // Match the terrain under the front and rear feet. Ignore discontinuities at banks.
  let pitch=0,roll=0;
  if(ground&&p.leg1x1&&!swim){
   const dx=sin(r.yaw),dz=cos(r.yaw);
   const slope=(x,z,d)=>{
    const delta=ground(a.x+x*d,a.z+z*d)-ground(a.x-x*d,a.z-z*d);
    return Math.abs(delta)<1.6*d?Math.atan2(delta,2*d):0;
   };
   pitch=-slope(dx,dz,Math.max(.12,p.leg1x1.position.z*scale));
   roll=slope(dz,-dx,Math.max(.12,p.leg1x1.position.x*scale));
  }
  r.pitch=(r.pitch??pitch)*(1-blend)+pitch*blend;
  r.roll=(r.roll??roll)*(1-blend)+roll*blend;
  root.rotation.set(r.pitch-strike*.14,r.yaw,r.roll,'YXZ');
  p.body.scale.y=1+.011*sin(b*2.6);
  p.head.rotation.set((k==='otter'?-.19:0)+r.dip+.035*sin(b*2.2)+.047*m*sin(2*phase)-strike*.19,.13*sin(b*.93)*(1-m),0);
  for(const s of [-1,1]){
   const ear=p['ear'+s];
   if(ear)ear.rotation.y=s*(ele?.28*sin(b*2.3):.22*Math.pow(cos(b*1.8+s),14));
   const wing=p['wing'+s];
   if(wing)wing.rotation.z=s*(k==='chicken'?.055*sin(b*3):.79*sin(b*({kite:3,kingfisher:31,egret:7}[k]||12)));
   if(k==='chicken')p['leg'+s].rotation.x=s*m*.4*sin(phase);
   for(const f of [-1,1]){
    const n=s+'x'+f,l=p['leg'+n];if(!l)continue;
    const u=phase+(s<0?PI:0)+(f<0?(fast?PI:PI*.62):0);
    if(swim){l.rotation.x=1.02+.32*cos(u);continue}
    const swing=Math.max(0,sin(u)),flex=swing*m*(ele?.27:fast?1.04:.66)*f;
    l.rotation.x=cos(u)*m*(ele?.24:fast?.68:.41)-flex*.48-(f>0?strike*.55:0);
    const shin=p['shin'+n];
    shin.rotation.x=flex;
    // Compensate for the lost reach when the upper and lower leg rotate.
    const upper=l.rotation.x,lower=upper+flex;
    const reach=-shin.position.y*cos(upper)+shin.position.z*sin(upper)
      +(hip+shin.position.y)*cos(lower)-shin.position.z*sin(lower);
    l.position.y=reach-(swim||a.state==="bathe"?0:lift)+hip*m*swing*(ele?.064:fast?.26:.15);

   }
  }
  for(let i=0;p['tail'+i];i++){
   const o=p['tail'+i];
   o.rotation.y=(swim?.18:k==='dog'?.21:.087)*sin(b*(swim?3:k==='dog'?7:2)-i*.53);
   o.rotation.x=.046*sin(b*2-i*.34);
  }
  if(ele)for(let i=0;i<7;i++){
   const o=p['trunk'+i];
   o.rotation.z=.049*sin(b*1.8-i*.42);
   o.rotation.x=a.state==='drink'?-.07-.24*Math.max(0,sin(t*1.1)):a.state==='bathe'?-.32+.09*sin(t*2-i*.4):-.053+.063*sin(b*1.65-i*.45);
  }
  return true;
 }
 return {get ready(){return load()},begin,draw,rigs};
}



