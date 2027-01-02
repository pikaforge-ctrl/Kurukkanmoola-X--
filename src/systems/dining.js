import * as T from 'three';
import data from './dining-mesh.js';

// Blender flat-shaded meshes. Decode once, share geometry across all settlements.
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});
const cache=new Map();
function geometry(name){
  if(cache.has(name))return cache.get(name);
  const [palette,vertices,faces]=data[name],colors=palette.map(n=>new T.Color(n));
  const points=[],tint=[];
  for(const [id,...face] of faces){
    for(let j=2;j<face.length;j++)for(const i of [face[0],face[j-1],face[j]]){
      points.push(vertices[i*3]/1000,vertices[i*3+1]/1000,vertices[i*3+2]/1000);
      colors[id].toArray(tint,tint.length);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geo.computeVertexNormals();geo.computeBoundingSphere();cache.set(name,geo);
  return geo;
}
export const food=u=>u.kind==='tea'||u.kind==='restaurant';
export function openShop(r){
  if(r.type==='hotel'||r.type==='teaShop'){
    const tea=r.type==='teaShop',hw=tea?3.2:r.info.hw;
    // Preserve the landmark and venue records, including their original door positions.
    return {...r,info:{...r.info,hw,hd:tea?2.8:r.info.hd,units:[{
      kind:tea?'tea':'restaurant',x0:-hw+.15,x1:hw-.15,n:Math.round(hw/1.6)
    }]}};
  }
  if(r.type==='shopHouse'&&r.info.units&&(Math.hypot(r.x,r.z*1.3)<950||r.info.units.some(food)))return r;
}
export function diningRoom(r,u,solid,box,lit){
  const tea=r.type==='teaShop',hd=r.info.hd,x0=u.x0-.15,x1=u.x1+.15;
  const w=x1-x0,mid=(x0+x1)/2;
  const root=new T.Group();root.position.set(r.x,r.y,r.z);root.rotation.y=r.rot;
  r.mesh.add(root);
  function part(name,x,y,z,detail=false){
    const m=new T.Mesh(geometry(name),material);
    m.position.set(x,y,z);m.receiveShadow=true;root.add(m);
    if(detail)(r.closeDetails??=[]).push(m);
    return m;
  }
  if(tea){
    part('roof',0,0,0);
    box(0,.035,3.52,6.46,.13,1.47,'#ad7751');
    for(const x of [-2.96,2.96])for(const z of [2.84,4.22])solid(x,z,.29,.29);
  }else{
    for(let i=0;i<u.n;i++){
      const x=x0+1.6+i*3.2;
      part('portal',x,0,hd);
      for(const s of [-1,1])solid(x+s*1.42,hd,.23,.27);
    }
  }
  for(const x of [x0+.18,x1-.18])box(x,.59,0,.055,.96,hd*2-.4,'#176b6c');
  const restaurant=u.kind==='restaurant',compact=restaurant&&u.n===1;
  const cx=x0+(compact?.94:1.6),cz=-hd+(restaurant?2.6:1.8);
  if(!restaurant){
    part('bar',cx,0,cz);solid(cx,cz,1.5,.8);
  }else if(compact){
    // Leave the right-hand aisle clear in a single-bay restaurant.
    part('pass',cx,0,cz).scale.x=1.88/3.2;
    solid(cx,cz,1.88,.74);
  }
  const c=Math.cos(r.rot),s=Math.sin(r.rot);
  u.counter={cos:c,sin:s,y:r.y,hw:.75,x:r.x+cx*c+cz*s,z:r.z-cx*s+cz*c};
  for(let j=0;j<u.n;j++){
    const x=x0+(j+.5)*3.2;
    const door=restaurant&&!compact&&j===u.n-1;
    if(restaurant&&!door){
      part('cookline',x,0,-hd,true);
      solid(x,-hd+.56,2.83,.76);
      if(!compact){
        part('pass',x,0,cz);
        solid(x,cz,3.2,.74);
      }
    }else{
      part('kitchen',x,0,-hd+.47,true);
      solid(x,-hd+.47,2.32,.52);
      if(door){
        part('galleyDoor',x,0,cz);
        for(const d of [-1,1])solid(x+d*1.13,cz,.96,.23);
      }
    }
    part('lamp',x,2.43,hd-1.25,true);
    box(x,2.46,hd-1.25,.17,.09,.17,'#ffdf90',false,lit);
  }
  const sides=w>5?[-1,1]:[-1];
  for(const side of sides){
    const x=mid+side*(w/2-1.04);
    const gap=restaurant&&side===1?2.35:1.63;
    for(let z=hd-2.04;z>=cz+gap;z-=3.1){
      part('table',x,0,z);solid(x,z,1,2.13);
    }
  }
  const fan=part('fan',mid,2.52,0,true);
  (r.fans??=[]).push(fan);
  return {cx,cz};
}
