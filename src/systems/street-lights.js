import * as THREE from 'three';
import {edgePoint} from './road-graph.js';

// Two opposing approaches share a phase. Each change has a one-second all-red interval.
export function aspect(time, axis) {
  const t = (time + axis * 13) % 26;
  return t < 10 ? 'green' : t < 12 ? 'amber' : 'red';
}

export function createSignals(nodes, out, hub, height) {
  const junctions = new Map();
  const heads = [];
  for (const node of nodes) {
    const arms = out[node.id];
    if (node.id === hub?.id || arms.length < 3 || !arms.some(a => a.e.width >= 6)) continue;
    if (arms.some(a => a.e.len < 24)) continue;
    const lines = new Map();
    const stop = Math.max(6,...arms.map(a=>a.e.width/2+2));
    let main;
    for (const {e,dir} of arms) {
      const p = edgePoint(e, dir===1 ? stop : e.len-stop);
      const dx=p.tx*dir, dz=p.tz*dir;
      main ??= {dx,dz};
      const axis = Math.abs(dx*main.dx + dz*main.dz) > .707 ? 0 : 1;
      const x=p.x-dz*(e.width/2+.55), z=p.z+dx*(e.width/2+.55);
      lines.set(e.id,{axis,stop,x,z,y:Math.max(height(x,z),height(p.x,p.z),p.y??-Infinity),yaw:Math.atan2(dx,dz)});
    }
    if (new Set([...lines.values()].map(l=>l.axis)).size===2) {
      junctions.set(node.id,lines);
      heads.push(...lines.values());
    }
  }
  return {junctions,heads};
}

// Render only nearby signals with three shared draw calls.
export function signalModels(scene, heads) {
  const pool = (geo,n) => {
    const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial(),n);
    mesh.frustumCulled=false;
    mesh.count=0;
    scene.add(mesh);
    return mesh;
  };
  const poles=pool(new THREE.CylinderGeometry(.065,.105,3.2,8),100);
  const housing=pool(new THREE.BoxGeometry(.53,1.46,.36),100);
  const bulbs=pool(new THREE.SphereGeometry(.164,10,7),300);
  const temp=new THREE.Object3D(),color=new THREE.Color();
  function put(mesh,h,y,offset,tint) {
    temp.position.set(h.x+Math.sin(h.yaw)*offset,h.y+y,h.z+Math.cos(h.yaw)*offset);
    temp.rotation.y=h.yaw;
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count,temp.matrix);
    mesh.setColorAt(mesh.count++,color.set(tint));
  }
  let last=-1;
  return (pos,time)=>{
    if(Math.abs(time-last)<.1)return;
    last=time;
    poles.count=housing.count=bulbs.count=0;
    for(const h of heads){
      if(Math.abs(pos.x-h.x)>200||Math.abs(pos.z-h.z)>200||poles.count>=100) continue;
      put(poles,h,1.6,0,0x495359);
      put(housing,h,3.55,0,0x151f27);
      const phase=aspect(time,h.axis);
      put(bulbs,h,3.99,.18,phase==='red'?0xff3022:0x461f21);
      put(bulbs,h,3.55,.18,phase==='amber'?0xffbd20:0x453725);
      put(bulbs,h,3.11,.18,phase==='green'?0x21ff86:0x12382a);
    }
    for(const m of [poles,housing,bulbs])if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}
  };
}

// A fixed pair of player beams and two pooled traffic beams keep shader counts constant.
export function headlamps(scene) {
  const beams=Array.from({length:4},()=>{
    const light=new THREE.SpotLight(0xfff1cd,0,42,.39,.56,1.45);
    scene.add(light,light.target);
    return light;
  });
  function aim(light,v,side) {
    if(!v){light.intensity=0;return;}
    const p=v.mesh.position, a=v.mesh.rotation.y, dx=-Math.sin(a),dz=-Math.cos(a);
    const offset=side*v.spec.width*.31, distance=v.length/2+.11;
    light.position.set(p.x+dx*distance-dz*offset,p.y+.84,p.z+dz*distance+dx*offset);
    light.target.position.copy(light.position).addScaledVector({x:dx,y:-.063,z:dz},18);
    light.intensity=side?105:75;
  }
  return (enabled,vehicle,others,pos)=>{
    aim(beams[0],enabled&&vehicle,-1);
    aim(beams[1],enabled&&vehicle,1);
    const nearby=enabled?others.filter(v=>v!==vehicle&&v.mesh.visible&&v.mesh.position.distanceToSquared(pos)<3600)
      .sort((a,b)=>a.mesh.position.distanceToSquared(pos)-b.mesh.position.distanceToSquared(pos)):[];
    aim(beams[2],nearby[0],0);
    aim(beams[3],nearby[1],0);
  };
}
