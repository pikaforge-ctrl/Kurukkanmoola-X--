import {GLTFLoader} from '../../vendor/examples/jsm/loaders/GLTFLoader.js';
export function installJunction(scene,collision,y){
 let sign,root,spray,hands=[],lit=[];
 function update(hour,seconds,camera){
  if(sign)sign.visible=Math.hypot(camera.x-8.1,camera.z-13.9)<420;
  if(!root)return;
  root.visible=Math.hypot(camera.x,camera.z)<850;
  if(!root.visible)return;
  const night=hour<6||hour>=18;
  for(const [m,v] of lit)m.emissiveIntensity=night?v:.12;
  for(const [obj,i,period] of hands)obj.rotation.set(0,i*Math.PI/2,-hour*2*Math.PI/period,'YXZ');
  spray.scale.y=1+.09*Math.sin(seconds*2);
  spray.position.y=.67*(1-spray.scale.y);
 }
 const towerReady=new GLTFLoader().loadAsync(new URL('./junction.glb',import.meta.url).href).then(({scene:model})=>{
  spray=model.getObjectByName('Spray');
  for(let i=0;i<4;i++)for(const [name,period] of [['Hour',12],['Minute',1]])hands.push([model.getObjectByName(name+i),i,period]);
  if(!spray||hands.some(([o])=>!o))throw Error('Missing junction animation mesh');
  const seen=new Set();
  model.traverse(o=>{
   if(!o.isMesh)return;
   o.receiveShadow=true;o.castShadow=o!==spray;
   const m=o.material;if(seen.has(m))return;seen.add(m);
   const v={dial:1.3,sign:1.5,jet:.68,gold:.36,bronze:.25}[m.name];
   if(v){m.emissive.copy(m.color);lit.push([m,v])}
  });
  model.position.y=y;root=model;scene.add(root);
  for(let i=0;i<32;i++){
   const rot=i*Math.PI/16;
   collision.add({x:7.31*Math.sin(rot),z:7.31*Math.cos(rot),w:1.53,d:.65,rot,baseY:y-.45,height:1.35,kind:'fountain'});
  }
  collision.add({x:0,z:0,w:5.2,d:5.2,baseY:y,height:16.42,kind:'tower'});
 }).catch(e=>console.error('Clock tower load failed',e));
 const signReady=new GLTFLoader().loadAsync(new URL('./love.glb',import.meta.url).href).then(({scene:model})=>{
  const x=8.1,z=13.9,rot=.22;
  model.position.set(x,y,z);
  model.rotation.y=rot;
  model.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=o.receiveShadow=true;
   const m=o.material;
   if(m.name==='Ruby'||m.name==='Midnight enamel'){
    m.emissive.copy(m.color);
    lit.push([m,m.name==='Ruby'?1.25:3]);
   }
  });
  sign=model;
  scene.add(sign);
  collision.add({x,z,rot,w:13.36,d:1.8,baseY:y-.3,height:2.2,kind:'townSign'});
  collision.add({x,z,rot,w:2.5,d:.3,baseY:y+1.9,height:1.65,kind:'townSign'});
 }).catch(e=>console.error('Roundabout sign load failed',e));
 update.ready=Promise.all([towerReady,signReady]);
 return update;
}
