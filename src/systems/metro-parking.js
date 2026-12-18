import * as T from 'three';

const wrap=(n,d)=>(n%d+d)%d;
const slots=[-6,-2,2,6];
const up=new T.Vector3(0,1,0);
const palette={asphalt:0x414954,white:0xf1f4eb,gold:0xffbc3e,teal:0x009993,steel:0x87939d,navy:0x113659};
const mats=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new T.MeshStandardMaterial({color})]));
const cube=new T.BoxGeometry();

export function parkingMotion(t,arrival,departure,cycle){
 const age=wrap(t-arrival,cycle),duration=wrap(departure-arrival,cycle);
 if(age>duration+9)return null;
 const moving=age<9||age>duration;
 const u=Math.min(1,age/9,(duration+9-age)/9);
 return {moving,inbound:age<9,progress:u*u*(3-2*u)};
}

export function parkingLocation(s,{nearestRoad,terrainHeight,isWater,collision},remote=false){
 const a=s.architecture,b=a.access.get(1);
 const foot=a.pos(14,0,b.dir*(24+b.run));
 foot.y=terrainHeight(foot.x,foot.z);
 const near=nearestRoad(foot.x,foot.z);
 const target=new T.Vector3(...[near.road.a[0]*(1-near.t)+near.road.b[0]*near.t,0,near.road.a[1]*(1-near.t)+near.road.b[1]*near.t]);
 let best=null;
 for(let radius=0;radius<=152;radius+=8){
  if(best&&radius>best.cost+28)break;
  for(let i=0;i<(radius?24:1);i++){
   const x=foot.x+radius*Math.cos(i*Math.PI/12),z=foot.z+radius*Math.sin(i*Math.PI/12);
   const {road:r,t,distance}=nearestRoad(x,z,true);
   if(!remote&&distance>120)continue;
   const dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],len=Math.hypot(dx,dz);
   if(len<1)continue;
   for(const sign of (remote?[1]:[-1,1])){
    const front=new T.Vector3(-dz*sign/len,0,dx*sign/len),right=new T.Vector3(front.z,0,-front.x);
    const depth=remote?24:r.width/2+10;
    const center=new T.Vector3(r.a[0]+dx*t,0,r.a[1]+dz*t).addScaledVector(front,depth);
    if(remote){
     center.set(x,0,z);front.copy(center).sub(target).normalize();right.set(front.z,0,-front.x);
    }
    center.y=terrainHeight(center.x,center.z);
    const pos=(x,z,h=0)=>{
     const p=center.clone().addScaledVector(right,x).addScaledVector(front,z);
     p.y=terrainHeight(p.x,p.z)+h;return p;
    };
    const gate=pos(0,-depth),local=p=>{const v=p.clone().sub(center);return [right.dot(v),front.dot(v)];};
    const [fx,fz]=local(foot);
    let cost=center.distanceTo(foot);
    if(cost>105||cost>=best?.cost||Math.abs(fx)<11&&Math.abs(fz)<11)continue;
    let valid=true,grade=0;
    if(remote){
     if(Math.abs(fx)<11&&fz<10)continue;
     for(let j=-12;j>=-24;j-=3){
      const p=pos(0,j);
      if(isWater(p.x,p.z)||collision.circleHits(p.x,p.z,4)){valid=false;break;}
     }
    }
    for(let u=-8;valid&&u<=8;u+=2)for(let v=-8;v<=8;v+=2){
     const p=pos(u,v),l=a.local(p.x,p.z),ac=a.access.get(l.x<0?-1:1);
     const rd=nearestRoad(p.x,p.z,true);
     if(isWater(p.x,p.z)||collision.circleHits(p.x,p.z,1.5)||rd.distance<rd.road.width/2+.6||
       (Math.abs(Math.abs(l.x)-16)<5&&l.z*ac.dir>=23&&l.z*ac.dir<29+ac.run)){
      valid=false;break;
     }
     grade=Math.max(grade,Math.abs(p.y-center.y));
    }
    if(!valid||grade>(remote?3.8:1.5))continue;
    const edge=fx>0?1:-1;
    const walkStart=pos(edge*8.7,fz>0?7.9:-.7);
    const dist=walkStart.distanceTo(foot);
    for(let j=0;j<=dist;j++){
     const p=walkStart.clone().lerp(foot,j/dist);
     if(isWater(p.x,p.z)||collision.circleHits(p.x,p.z,.47,p.y-.5,p.y+2)){valid=false;break;}
    }
    cost+=grade*9+(valid?0:90);
    if(!best||cost<best.cost)best={s,center,gate,local,pos,front,right,depth,foot,walkStart,edge,dist,cost,valid,remote};
   }
  }
 }
 return best;
}

// Find an unobstructed connection to a nearby road. Use a bend if the
// direct route intersects water or a building.
function connector(lot,{roads,terrainHeight,isWater,collision}){
 const origin=lot.gate;
 const targets=roads.map(r=>{
  const dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1];
  const t=T.MathUtils.clamp(((origin.x-r.a[0])*dx+(origin.z-r.a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  const p=new T.Vector3(r.a[0]+dx*t,0,r.a[1]+dz*t);
  return {p,d:p.distanceTo(origin)};
 }).sort((a,b)=>a.d-b.d);
 function clear(p,q){
  const n=Math.ceil(p.distanceTo(q)/3),v=new T.Vector3();
  for(let i=0;i<=n;i++){
   v.lerpVectors(p,q,i/n);
   if(collision.circleHits(v.x,v.z,3.4)||isWater(v.x,v.z))return false;
   for(const k of [-3,3])if(isWater(v.x+k,v.z)||isWater(v.x,v.z+k))return false;
  }
  return true;
 }
 for(const {p} of targets.slice(0,32)){
  if(lot.local(p)[1]>-20)continue;
  if(clear(origin,p))return [origin,p];
 }
 for(const off of [50,-50,130,-130,240,-240,400,-400]){
  for(const {p} of targets.slice(0,20)){
   const mid=origin.clone().lerp(p,.5).addScaledVector(lot.right,off);
   if(lot.local(mid)[1]<-20&&clear(origin,mid)&&clear(mid,p))return [origin,mid,p];
  }
 }
 // South Islands has no dry route to the mainland. Span the channel
 // to a dry road shoulder and raise the driving surface over the water.
 for(const {p} of targets){
  if(isWater(p.x,p.z)||terrainHeight(p.x,p.z)<20)continue;
  const bend=origin.clone().addScaledVector(lot.front,-14);
  let free=true;
  for(let j=0;j<=300;j++){
   const v=bend.clone().lerp(p,j/300);
   if(collision.circleHits(v.x,v.z,3.5)){free=false;break;}
  }
  if(free){lot.bridge=true;return [origin,bend,p];}
 }
 return [origin];
}

function build(lot,scene){
 const {pos,front,right,center,s}=lot;
 const group=new T.Group();scene.add(group);lot.group=group;
 const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,front));
 function box(m,x,z,h,w,d,height){
  const mesh=new T.Mesh(cube,mats[m]);mesh.position.copy(pos(x,z,h));
  mesh.quaternion.copy(rotation);mesh.scale.set(w,height,d);group.add(mesh);
 }
 function surface(m,x0,x1,z0,z1,h){
  const geo=new T.PlaneGeometry(x1-x0,z1-z0,Math.ceil(x1-x0),Math.ceil(z1-z0));
  const attr=geo.attributes.position;
  for(let i=0;i<attr.count;i++){
   const p=pos((x0+x1)/2+attr.getX(i),(z0+z1)/2-attr.getY(i),h);
   attr.setXYZ(i,p.x,p.y,p.z);
  }
  geo.computeVertexNormals();const mesh=new T.Mesh(geo,mats[m]);mesh.receiveShadow=true;group.add(mesh);
 }
 surface('asphalt',-9,9,lot.remote?-14:-9.8,8,.045);
 if(lot.remote)surface('asphalt',-4,4,-24,-13.9,.046);
 for(const x of [-8,-4,0,4,8])surface('white',x-.07,x+.07,.4,7,.069);
 for(const x of slots){
  const m=x<0?'teal':'gold';
  surface(m,x-1.9,x+1.9,.4,.76,.075);
  box(m,x,6.8,.18,2.5,.32,.23);
  for(const dx of [-.76,.76])box('white',x+dx,6.8,.302,.32,.33,.025);
 }
 for(let i=-3;i<=3;i++)surface('white',i*2-.45,i*2+.45,-4.6,-4.46,.068);
 for(const x of [-4,4]){
  for(const dx of [-2.6,2.6])box('steel',x+dx,7.5,1.3,.12,.12,2.6);
  const c=document.createElement('canvas');c.width=768;c.height=196;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#102d4a';ctx.fillRect(0,0,768,196);
  ctx.fillStyle=x<0?'#31dcc3':'#ffcc52';ctx.fillRect(0,0,164,196);
  ctx.font='bold 138px Arial';ctx.fillStyle='#102d4a';ctx.fillText('P',36,148);
  ctx.fillStyle='white';ctx.font='bold 56px Arial';ctx.fillText(x<0?'PLAYER PARKING':'KMMR FLEET',192,82,550);
  ctx.font='36px Arial';ctx.fillText(s.name.toUpperCase(),194,149,530);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(6.8,1.74),new T.MeshBasicMaterial({map:tex}));
  sign.position.copy(pos(x,7.5,3.32));sign.quaternion.copy(rotation);sign.rotateY(Math.PI);group.add(sign);
  const back=sign.clone();back.rotateY(Math.PI);back.translateZ(.02);group.add(back);
 }
 lot.yaw=Math.atan2(front.x,front.z);
}

export function createParking(ctx){
 const {railway,scene,createVehicle,terrainHeight}=ctx;
 const lots=railway.stations.map(s=>parkingLocation(s,ctx)||parkingLocation(s,ctx,true)).filter(Boolean);
 const clearCells=new Set();
 const bridges=[];
 function bridgeHeight(x,z){
  for(const b of bridges){
   const dx=x-b.a.x,dz=z-b.a.z;
   const u=(dx*b.dx+dz*b.dz)/b.length;
   if(u<0||u>b.length||Math.abs(dx*b.dz-dz*b.dx)>b.length*3.85)continue;
   return Math.max(terrainHeight(x,z),b.start+(b.end-b.start)*u/b.length);
  }
  return -Infinity;
 }
 function pave(a,b,width,color,h,bridge=false){
  if(bridge){
   const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
   const start=terrainHeight(a.x,a.z),end=terrainHeight(b.x,b.z);
   bridges.push({a,dx,dz,length,start,end});
   const parts=Math.ceil(length/18);
   const point=(i,side)=>new T.Vector3(a.x+dx*i/parts+dz*side/length,start+(end-start)*i/parts,a.z+dz*i/parts-dx*side/length);
   for(let i=0;i<parts;i++){
    const mid=point(i+.5,0);
    if(mid.y<terrainHeight(mid.x,mid.z)-.5)continue;
    for(const side of [-4,0,4]){
     const l=point(i,side),r=point(i+1,side),span=new T.Mesh(cube,mats.steel);
     span.position.lerpVectors(l,r,.5);span.position.y+=side ? .32 : -.48;
     span.scale.set(side ? .24 : 8.2,side ? .72 : .94,l.distanceTo(r)+.08);
     span.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),r.clone().sub(l).normalize());
     scene.add(span);
    }
    const ground=terrainHeight(mid.x,mid.z);
    if(mid.y-ground>1){
     const pier=new T.Mesh(cube,mats.steel);pier.position.copy(mid);pier.position.y=(ground+mid.y)/2;
     pier.scale.set(1.8,mid.y-ground+1,1.8);scene.add(pier);
    }
   }
  }
  const dist=a.distanceTo(b),n=Math.max(1,Math.ceil(dist/1.25));
  const right=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();
  const geo=new T.PlaneGeometry(width,dist,4,n),attr=geo.attributes.position;
  for(let i=0;i<attr.count;i++){
   const p=a.clone().lerp(b,.5-attr.getY(i)/dist).addScaledVector(right,attr.getX(i));
   attr.setXYZ(i,p.x,Math.max(terrainHeight(p.x,p.z),bridge?bridgeHeight(p.x,p.z):-Infinity)+h,p.z);
   if(i%5===2){
    const x=Math.floor(p.x/7),z=Math.floor(p.z/7);
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)clearCells.add((x+j)*10000+z+k);
   }
  }
  geo.computeVertexNormals();const mesh=new T.Mesh(geo,mats[color]);mesh.receiveShadow=true;scene.add(mesh);
 }
 const fleet=[],templates=new Map();
 for(const lot of lots){
  build(lot,scene);lot.s.parking=lot;
  pave(lot.walkStart,lot.foot,1.7,'steel',.065);
  lot.lane=lot.remote?connector(lot,ctx):[];
  for(let i=1;i<lot.lane.length;i++)pave(lot.lane[i-1],lot.lane[i],lot.bridge?7.6:6.6,'asphalt',.06,lot.bridge&&i===2);
  lot.bays=[0,1].map(lane=>{
   const kind=lane?'jeep':'hatch';
   if(!templates.has(kind))templates.set(kind,createVehicle(kind));
   const v=templates.get(kind),mesh=v.mesh.clone();mesh.visible=false;scene.add(mesh);
   const x=slots[lane+2],door=lot.pos(x-1.38,3.6),corner=lot.pos(x-1.38,-.64);
   const route=[door,corner,lot.pos(lot.edge*8.7,-.64),lot.walkStart,lot.foot];
   const lengths=route.map((p,i)=>i?p.distanceTo(route[i-1]):0),length=lengths.reduce((a,b)=>a+b);
   const bay={mesh,ground:terrainHeight,spec:v.spec,length:v.length,x,lot,route,lengths,seconds:length/1.65,kind};
   fleet.push(bay);return bay;
  });
 }
 const {trips}=railway.commuters;
 for(const trip of trips){
  if(trip.train||trip.car)continue;
  const origin=railway.stations[trip.from].parking?.bays[trip.lane];
  const dest=railway.stations[trip.to].parking?.bays[trip.lane];
  if(origin){
   origin.arrival=trip.arrival+trip.purchase-108-origin.seconds-9;
   origin.cycle=trip.cycle;trip.parkingIn=origin;
  }
  if(dest){
   dest.departure=trip.arrival+trip.leave+108+dest.seconds;
   trip.parkingOut=dest;
  }
 }
 function update(time,viewer){
  for(const lot of lots)lot.group.visible=!viewer||viewer.distanceToSquared(lot.center)<340**2;
  for(const bay of fleet){
   const {lot,mesh,x}=bay;
   const motion=parkingMotion(time,bay.arrival,bay.departure,bay.cycle);
   mesh.visible=!!motion&&lot.group.visible;
   if(!mesh.visible)continue;
   const f=motion.progress;
   const lateral=(1-f)**3*(lot.remote?-x:motion.inbound?-11:11);
   mesh.position.copy(lot.pos(x+lateral,-lot.depth+f*(lot.depth+3.6),.076));
   mesh.rotation.y=lot.yaw+Math.atan2(3*(1-f)**2*(lot.remote?x:motion.inbound?11:-11),lot.depth+3.6);
  }
 }
 function area(x,z,pad=0){
  for(const lot of lots){
   if(Math.abs(lot.center.x-x)>17+pad||Math.abs(lot.center.z-z)>17+pad)continue;
   const [u,v]=lot.local(new T.Vector3(x,0,z));
   if(Math.abs(u)<9+pad&&v>=-10-pad&&v<=8+pad)return {lot,u,v};
  }
 }
 function spot(vehicle){
  const {x,z}=vehicle.mesh.position,a=area(x,z);
  if(!a||a.u>=0)return null;
  const bay=a.u<-4?-6:-2;
  const angle=vehicle.mesh.rotation.y-a.lot.yaw;
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
  if(Math.abs(a.u-bay)+(vehicle.spec.width*c+vehicle.length*s)/2>2||
     Math.abs(a.v-3.68)+(vehicle.length*c+vehicle.spec.width*s)/2>3)return null;
  return a.lot.s;
 }
 return {lots,fleet,update,area,spot,bridgeHeight,clear:(x,z)=>clearCells.has(Math.floor(x/7)*10000+Math.floor(z/7))};
}
