import {Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const highrangeSpec={
  id:'highrange',name:'Highrange 4x4',color:'#354b36',
  length:4.38,width:2.07,max:24,wheelbase:2.38
};
// Exclude the side mirrors from the body collision width.
export const ksrtcSpec={
  id:'bus',name:'KSRTC ordinary',color:'#c8362b',
  length:10.98,width:2.64,max:24,wheelbase:5.74
};
let jeep,bus;
export async function loadVehicles(){
  const loader=new GLTFLoader();
  const load=async name=>(await loader.loadAsync(new URL('../../assets/vehicles/'+name+'.glb',import.meta.url).href)).scene;
  [jeep,bus]=await Promise.all([load('Highrange'),load('KSRTC')]);
}
export const createHighrange=(source=jeep)=>buildVehicle(source,highrangeSpec,.4);
export const createKSRTC=(source=bus)=>buildVehicle(source,ksrtcSpec,.51);

function buildVehicle(source,spec,tireRadius){
  const mesh=new Group(), visual=new Group(), model=source.clone(true);
  mesh.add(visual);
  visual.add(model);
  // Both supplied models face +Z. Game vehicles face -Z, so the local axle is reversed.
  model.rotation.y=Math.PI;
  const wheels=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'].map(name=>{
    const wheel=model.getObjectByName(name);
    if(!wheel)throw new Error('Missing vehicle wheel '+name);
    wheel.rotation.order='YXZ';
    return wheel;
  });
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;
    if(o.material.name==='Lamp'){
      o.material=o.material.clone();
      o.material.emissive.set(0xffefc0);
      o.material.emissiveIntensity=1.2;
    }
  });
  function roll(distance,steer){
    for(const [i,wheel] of wheels.entries()){
      wheel.rotation.x=(wheel.rotation.x+distance/tireRadius)%(2*Math.PI);
      wheel.rotation.y=i<2?steer:0;
    }
  }
  return {mesh,visual,wheels,roll,lights:[],spec,speed:0,steer:0,
    radius:spec.width*.57,length:spec.length,kind:spec.id};
}

export function rollFromMotion(v,x,z,steer){
  const p=v.mesh.position,a=v.mesh.rotation.y;
  const travel=-(p.x-x)*Math.sin(a)-(p.z-z)*Math.cos(a);
  v.roll(travel,steer);
}
