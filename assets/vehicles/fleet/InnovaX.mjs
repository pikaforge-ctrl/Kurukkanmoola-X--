import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Parent the returned group to the game physics transform. The ground is Y=0.
export async function loadInnova({mobile=false,base=new URL('./',import.meta.url),loader=new GLTFLoader(),collision=false}={}) {
 const group=new THREE.Group(), levels=new THREE.LOD(), variants=[];
 group.name='KurukkanmoolaX'; group.add(levels);
 const file=n=>new URL(n,base).href;
 const names=mobile?[[1,0],[2,16]]:[[0,0],[1,12],[2,32]];
 const scenes=await Promise.all(names.map(async ([i])=>(await loader.loadAsync(file('Innova_LOD'+i+'.glb'))).scene));
 for(const [idx,asset] of scenes.entries()){
  const [i,distance]=names[idx];
  levels.addLevel(asset,distance,.12);
  asset.visible=idx===0;
  const nodes={}, lamps=[];
  asset.traverse(o=>{if(o.name)nodes[o.name]=o;});
  for(const key of ['Brake','DRL','Headlights','Indicator_L','Indicator_R']){
   nodes[key]?.traverse(o=>{
    if(!o.isMesh)return;
    o.material=o.material.clone();
    lamps.push([key,o.material]);
   });
  }
  variants.push({nodes,lamps,i});
 }
 const clamp=v=>THREE.MathUtils.clamp(v,0,1);
 const axis=new THREE.Vector3(Math.cos(.265),-Math.sin(.265),0);
 function setState({distance=0,steer=0,doors={},brake=0,throttle=0,lights=false,left=false,right=false}={}){
  const yaw=THREE.MathUtils.clamp(steer,-.46,.46);
  for(const {nodes:n,lamps} of variants){
   for(const side of ['L','R']){
    n['Steer_'+side].rotation.y=yaw;
    for(const axle of ['Front','Rear']){
     const key=axle+'_'+side;
     n['Wheel_'+key].rotation.z=-distance/.344;
     n['Door_'+key].rotation.y=(side==='R'?1:-1)*clamp(doors[key]||0)*.94;
    }
   }
   n.SteeringWheel?.quaternion.setFromAxisAngle(axis,-yaw*13);
   if(n.BrakePedal)n.BrakePedal.rotation.z=clamp(brake)*.11;
   if(n.Accelerator)n.Accelerator.rotation.z=clamp(throttle)*.12;
   for(const [key,m] of lamps){
    m.emissiveIntensity={Brake:.18+clamp(brake)*3,DRL:1,Headlights:lights?3:.04,Indicator_L:left?3:0,Indicator_R:right?3:0}[key];
   }
  }
 }
 setState();
 const colliders=collision?(await loader.loadAsync(file('Innova_Collision.glb'))).scene:null;
 function dispose(){
  const resources=new Set();
  for(const scene of [group,colliders])scene?.traverse(o=>{
   if(!o.isMesh)return;
   resources.add(o.geometry);resources.add(o.material);
   for(const value of Object.values(o.material))if(value?.isTexture)resources.add(value);
  });
  group.removeFromParent();resources.forEach(item=>item.dispose());
 }
 return {group,levels,colliders,setState,dispose};
}

