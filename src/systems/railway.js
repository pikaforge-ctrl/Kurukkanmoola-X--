import {createCommuters} from './metro-commuters.js';
import {buildMetroStation} from './metro-station.js';
import * as THREE from 'three';

export const METRO_FARE=5;
export const DWELL_SECONDS=30;
export const METRO_SPACING=1000;
export const stationNames=[
 'Town North','College Junction','East Market','East Highway','Lagoon Gate','Backwater East',
 'South Islands','Backwater West','Sunset Road','South Junction','Paddy Fields','West Temple',
 'River District','Forest Gate','Tea Road','Chaya District','North Bazaar','Town Entrance'
];

// Solve the ellipse perimeter to 18 km, then sample by arc length.
export function makeRailRoute(surfaceHeight,waterLevelAt,isWater){
 const count=128,rz=1550,cz=550-rz;
 function makeCurve(rx){
  const pts=Array.from({length:count},(_,i)=>{
   const a=2*Math.PI*i/count;
   return new THREE.Vector3(rx*Math.sin(a),0,cz+rz*Math.cos(a));
  });
  const c=new THREE.CatmullRomCurve3(pts,true,'centripetal');c.arcLengthDivisions=6000;return c;
 }
 let lo=3000,hi=5900;
 for(let i=0;i<28;i++){const mid=(lo+hi)/2;if(makeCurve(mid).getLength()<21600)lo=mid;else hi=mid;}
 const curve=makeCurve((lo+hi)/2),length=21600,n=2700,step=length/n;
 const points=Array.from({length:n},(_,i)=>curve.getPointAt(i/n));
 const heights=points.map(p=>Math.max(surfaceHeight(p.x,p.z),isWater(p.x,p.z)?waterLevelAt(p.x,p.z):-Infinity)+22);
 const rise=step*.045;
 for(let i=0;i<n*2;i++){const a=i%n,b=(i+1)%n;heights[b]=Math.max(heights[b],heights[a]-rise);}
 for(let i=n*2;i>0;i--){const a=i%n,b=(i-1)%n;heights[b]=Math.max(heights[b],heights[a]-rise);}
 function at(distance){
  const u=(((distance%length)+length)%length)/length,f=u*n,i=Math.floor(f)%n;
  const p=curve.getPointAt(u);p.y=THREE.MathUtils.lerp(heights[i],heights[(i+1)%n],f-Math.floor(f));return p;
 }
 function frame(distance){
  const p=at(distance),forward=at(distance+1).sub(at(distance-1)).normalize();
  const right=new THREE.Vector3(forward.z,0,-forward.x).normalize();
  const up=new THREE.Vector3().crossVectors(forward,right).normalize();
  const rotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,forward));
  return {p,forward,right,up,rotation};
 }
 // Select dry station sites, keeping every track interval within 1–2 km.
 const stepStop=100, units=length/stepStop, valid=[];
 for(let i=0;i<units;i++){
  const p=at(i*stepStop);
  valid[i]=!isWater(p.x,p.z)&&!isWater(p.x+25,p.z)&&!isWater(p.x-25,p.z)&&!isWater(p.x,p.z+25)&&!isWater(p.x,p.z-25);
 }
 const paths=Array.from({length:19},()=>new Map());paths[0].set(0,{cost:0});
 for(let k=1;k<=18;k++)for(const [prev,v] of paths[k-1])for(let gap=10;gap<=20;gap++){
  const next=prev+gap;
  if(next>units|| (k===18?next!==units:next===units)||!valid[next%units])continue;
  const cost=v.cost+(gap-12)**2;
  if(!paths[k].has(next)||cost<paths[k].get(next).cost)paths[k].set(next,{cost,prev});
 }
 if(!paths[18].has(units))throw new Error('Cannot place dry metro stations on this route');
 const ds=[units];let cursor=units;
 for(let k=18;k>0;k--){cursor=paths[k].get(cursor).prev;ds.unshift(cursor);}

 const stops=stationNames.map((name,index)=>{const distance=ds[index]*100,p=at(distance);return {name,index,distance,x:p.x,z:p.z};});
 return {length,at,frame,stops};
}

// Passenger itineraries and train positions share one service calendar.
export const METRO_CONFIG={maxSpeed:70/3.6,dwell:30,acceleration:1};
export function metroSchedule(train=0,stops=null){
 const ds=stops?stops.map(s=>s.distance):Array.from({length:18},(_,i)=>i*1200);
 const length=21600,dir=train%2?-1:1;
 const order=Array.from({length:18},(_,i)=>dir===1?i:(18-i)%18);
 const legs=order.map((index,i)=>{
  const next=order[(i+1)%18],distance=((ds[next]-ds[index])*dir+length)%length;
  const ramp=METRO_CONFIG.maxSpeed/METRO_CONFIG.acceleration;
  const peak=Math.min(METRO_CONFIG.maxSpeed,Math.sqrt(distance*METRO_CONFIG.acceleration));
  const accel=peak/METRO_CONFIG.acceleration;
  return {index,distance,peak,accel,seconds:distance/peak+accel};
 });
 const cycle=legs.reduce((n,l)=>n+l.seconds+METRO_CONFIG.dwell,0);
 let start=(train%2?-120:0)+(train>=2?cycle/2:0);
 const arrivals=[];
 for(const leg of legs){arrivals[leg.index]=start;start+=METRO_CONFIG.dwell+leg.seconds;}
 return {ds,dir,length,legs,cycle,arrivals};
}
export function metroService(time,train=0,stops=null){
 const {ds,dir,length,legs,cycle,arrivals}=metroSchedule(train,stops);
 let t=((time-arrivals[0])%cycle+cycle)%cycle;
 for(const l of legs){
  if(t<METRO_CONFIG.dwell)return {index:l.index,stopped:true,remaining:METRO_CONFIG.dwell-t,distance:ds[l.index],direction:dir,speed:0};
  t-=METRO_CONFIG.dwell;
  if(t<l.seconds){
   const a=METRO_CONFIG.acceleration,brake=l.seconds-t;
   const travelled=t<l.accel?.5*a*t*t:brake<l.accel?l.distance-.5*a*brake*brake:l.peak*(t-l.accel/2);
   const speed=Math.min(l.peak,a*t,a*brake);
   return {index:l.index,stopped:false,remaining:brake,distance:(ds[l.index]+dir*travelled+length)%length,direction:dir,speed};
  }
  t-=l.seconds;
 }
 return {index:0,stopped:true,remaining:METRO_CONFIG.dwell,distance:0,direction:dir,speed:0};
}
export function departures(schedules,index,time){
 return schedules.map(({cycle,arrivals},train)=>{
  const elapsed=((time-arrivals[index])%cycle+cycle)%cycle;
  const boarding=elapsed<METRO_CONFIG.dwell;
  const seconds=Math.ceil(boarding?METRO_CONFIG.dwell-elapsed:cycle-elapsed);
  return {train,boarding,seconds};
 }).sort((a,b)=>Number(b.boarding)-Number(a.boarding)||a.seconds-b.seconds);
}

// Each siding stays outside its own main line and rejoins before the next stop.
export function branchOffset(distance,stops){
 const d=(distance%21600+21600)%21600;
 const next=stops.findIndex(s=>s.distance>d);
 const start=stops[next<0?stops.length-1:next-1].distance;
 const end=next<0?21600:stops[next].distance;
 const u=Math.max(0,Math.min(1,(Math.min(d-start,end-d)-100)/120));
 return 3.8*u*u*(3-2*u);
}
export function createRailway({createPerson,scene,surfaceHeight,waterLevelAt,isWater,collision,field}) {
  const route=makeRailRoute(surfaceHeight,waterLevelAt,isWater);
  const root=new THREE.Group();scene.add(root);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const material=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness:.72,metalness});
  const bodyPlaceholder=material('#368d98',.35), concrete=material('#9c9c91'), steel=material('#666f73',.65), tie=material('#64564a'), trim=material('#e3b45d');
  const batches=new Map(), dummy=new THREE.Object3D();
  function instance(mat,p,scale,q){
    if(!batches.has(mat))batches.set(mat,[]);
    dummy.position.copy(p);dummy.scale.set(...scale);dummy.quaternion.copy(q||new THREE.Quaternion());dummy.updateMatrix();
    batches.get(mat).push(dummy.matrix.clone());
  }
  function offset(f,x,y,z=0){return f.p.clone().addScaledVector(f.right,x).addScaledVector(f.up,y).addScaledVector(f.forward,z);}
  const schedules=Array.from({length:4},(_,t)=>metroSchedule(t,route.stops));
  const branches=new Map();
  function switchTrack(time,t){
    const svc=metroService(time,t,route.stops);
    if(!svc.stopped)return 'Track locked until the next stop';
    const departure=time+svc.remaining;
    if(Math.abs((branches.get(t)??-Infinity)-departure)<.1){
      branches.delete(t);return 'Main track selected';
    }
    branches.set(t,departure);
    return 'Outer passing track selected for this leg';
  }
  function lane(time,t,d,svc){
    const departure=branches.get(t);
    if(departure===undefined||svc.stopped)return 2.2;
    const arrival=time+svc.remaining;
    const leg=schedules[t].legs.find(l=>l.index===svc.index);
    return 2.2+(Math.abs(arrival-leg.seconds-departure)<.1?branchOffset(d,route.stops):0);
  }
  const deckCells=new Map();
  const cell=(x,z)=>Math.floor(x/32)+','+Math.floor(z/32);
  const identity=new THREE.Quaternion();
  const n=Math.ceil(route.length/8), step=route.length/n;
  for(let i=0;i<n;i++){
    const f=route.frame((i+.5)*step);
    const d=(i+.5)*step,shift=branchOffset(d,route.stops);
    const width=shift>0?16:11.2;
    for(const dx of [-13,0,13])for(const dz of [-13,0,13]){
      const key=cell(f.p.x+dx,f.p.z+dz);
      if(!deckCells.has(key))deckCells.set(key,new Map());
      deckCells.get(key).set(i,{f,width});
    }
    if(shift>0)for(const side of [-1,1]){
      const slope=side*(branchOffset(d+4,route.stops)-branchOffset(d-4,route.stops))/8;
      const q=f.rotation.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan(slope)));
      const x=side*(2.2+shift);
      for(const rail of [-.79,.79])instance(steel,offset(f,x+rail,.04),[.14,.19,step+.27],q);
      for(const z of [-3,-1,1,3])instance(tie,offset(f,x+slope*z,-.19,z),[3.2,.18,.24],q);
    }
    instance(concrete,offset(f,0,-.85),[width,1.2,step+.25],f.rotation);
    for(const track of [-2.2,2.2]){
      for(const side of [-1,1])instance(steel,offset(f,track+side*.79,.04),[.14,.19,step+.22],f.rotation);
    }
    for(const side of [-1,1])instance(steel,offset(f,side*(width/2-.3),-.1),[.12,.2,step+.22],f.rotation);
    if(i%5===0&&!route.stops.some(s=>f.p.distanceToSquared(route.at(s.distance))<28**2)){
      const p=f.p, ground=surfaceHeight(p.x,p.z);
      // Leave roads and existing buildings clear of columns.
      if((!field||field.clearance(p.x,p.z)>5)&&!collision.circleHits(p.x,p.z,2)){
        const top=p.y-1.45, h=top-ground+1;
        if(h>0){collision.add({x:p.x,z:p.z,w:2.1,d:2.1,baseY:ground-1,height:h,kind:"rail-pier"});instance(concrete,new THREE.Vector3(p.x,ground-1+h/2,p.z),[2.1,h,2.1],identity);
          instance(concrete,offset(f,0,-1.7),[5.3,1,2.6],f.rotation);}
      }
    }
  }
  for(let d=0;d<route.length;d+=3.2){
    const f=route.frame(d);for(const x of [-2.2,2.2])instance(tie,offset(f,x,-.19),[3.2,.18,.24],f.rotation);
  }
  const people=new Map();
  function person(role,female=false){
   const key=role+female;
   if(!people.has(key))people.set(key,createPerson(role,female).mesh);
   return people.get(key).clone();
  }
  const stations=route.stops.map((s,index)=>{
    const f=route.frame(s.distance);
    const architecture=buildMetroStation({person,frame:f,station:s,instance,materials:{concrete,steel,trim,bodyPlaceholder},surfaceHeight,collision,field,scene:root});
    return {...s,index,entrance:architecture.entrance,architecture};
  });
  for(const [mat,matrices] of batches){
    const m=new THREE.InstancedMesh(boxGeo,mat,matrices.length);
    matrices.forEach((v,i)=>m.setMatrixAt(i,v));m.instanceMatrix.needsUpdate=true;m.receiveShadow=true;root.add(m);
  }
  const body=material('#186b77',.25), glass=material('#223c49',.35), white=material('#e4dfcf'), wheel=material('#34383a',.6);
  const trains=[],doorPanels=[];
  const seatMaterial=material("#24aeb4"),chrome=material("#a5b4b7",.65);
  const windowMaterial=new THREE.MeshStandardMaterial({color:"#477681",transparent:true,opacity:.48,roughness:.22,depthWrite:false});
  const stripLight=new THREE.MeshBasicMaterial({color:'#fff6da'});
  const gripGeo=new THREE.TorusGeometry(.098,.017,5,12);
  const poleGeo=new THREE.CylinderGeometry(.04,.04,1,8);
  function part(group,mat,x,y,z,w,h,d){
    const m=new THREE.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);
  }
  for(let t=0;t<4;t++){
    const cars=[];
    for(let c=0;c<3;c++){
      const car=new THREE.Group();root.add(car);cars.push(car);
      const silverBody=white;
      part(car,steel,0,.72,0,2.65,.18,12.8);
      for(const side of [-1,1]){
       part(car,stripLight,side*.83,3.278,0,.17,.055,12.6);
       part(car,chrome,side*.59,3.06,0,.04,.04,12.5);
       for(let i=-5;i<=5;i++){
        const grip=new THREE.Mesh(gripGeo,seatMaterial);
        grip.position.set(side*.59,2.83,i);car.add(grip);
        part(car,chrome,side*.59,2.99,i,.025,.15,.025);
       }
       if(side<0)part(car,silverBody,-1.29,2,0,.12,2.3,2);
       for(const end of [-1,1]){
        part(car,silverBody,side*1.29,1.39,end*3.66,.12,1.1,5.48);
        part(car,windowMaterial,side*1.295,2.52,end*3.66,.035,1.16,5.48);
        for(const z of [1,2.1,4,6.28])part(car,silverBody,side*1.29,2.5,end*z,.13,1.24,.15);
        part(car,body,side*1.37,1.54,end*3.66,.04,.12,5.48);
       }
       part(car,silverBody,side*1.29,3.27,0,.12,.35,12.8);
      }
      part(car,steel,0,3.36,0,2.5,.1,12.8);
      for(const z of [-5,5])for(const side of [-1,1]){
       part(car,seatMaterial,side*.98,1.2,z,.55,.18,2.1);
       part(car,seatMaterial,side*1.2,1.53,z,.14,.65,2.1);
       const pole=new THREE.Mesh(poleGeo,chrome);pole.position.set(side*.65,2.05,z);pole.scale.y=2.6;car.add(pole);
      }
      const doors=new THREE.Group();car.add(doors);doorPanels.push({doors,t,c});
      for(const z of [-.46,.46])part(doors,silverBody,1.32,2.03,z,.09,2.4,.9);
      part(car,silverBody,0,3.48,0,2.7,.28,12.9);
      part(car,steel,0,.86,0,2.69,.2,12.9);
      part(car,body,0,3.57,0,2.6,.1,12.8);
      // Window band, framed doors and turquoise accents on the stainless body.
      for(const side of [-1,1]){

       for(const z of [-3.1,3.1]){
        part(car,body,side*1.38,2.03,z,.06,2.35,.86);
        part(car,glass,side*1.42,2.66,z,.04,.9,.65);
        part(car,wheel,side*1.445,1.98,z,.02,2.15,.025);
       }

      }
      // A rounded turquoise cab and inset dark windshield at both ends.
      if(c===0||c===2){
       const end=c===0?1:-1;
       const nose=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),body);
       nose.scale.set(1.34,1.48,.76);nose.position.set(0,2.12,end*6.22);car.add(nose);
       const screen=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),glass);
       screen.scale.set(1.06,1.0,.19);screen.position.set(0,2.53,end*6.79);car.add(screen);
       part(car,wheel,0,.64,end*6.65,1.8,.32,.5);
       part(car,steel,0,.63,end*6.96,.45,.26,.32);
       for(const x of [-.87,.87]){
        part(car,white,x,1.38,end*6.73,.34,.13,.16);
       }
       const cv=document.createElement('canvas');cv.width=512;cv.height=96;
       const ctx=cv.getContext('2d');ctx.fillStyle='#14272c';ctx.fillRect(0,0,512,96);
       ctx.fillStyle='#ffb34b';ctx.textAlign='center';ctx.font='bold 42px Arial';ctx.fillText('M0'+(t+1)+'  •  CITY LINE',256,64);
       const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
       const label=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.29),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
       label.position.set(0,3.18,end*6.88);if(end<0)label.rotation.y=Math.PI;car.add(label);
      }
      for(const z of [-4.5,4.5])part(car,wheel,0,.45,z,2,.55,1.7);    }
    trains.push(cars);
  }
  const commuters=createCommuters({stations,route,root,trains,person,
    schedules});
  let lastSecond;
  function update(time,viewer){
    if(lastSecond!==Math.floor(time)){
      lastSecond=Math.floor(time);
      for(const s of stations)if(!viewer||viewer.distanceToSquared(s.architecture.origin)<150**2)
        s.architecture.display(departures(schedules,s.index,time),commuters.loads);
    }
    for(const s of stations)s.architecture.details.visible=!viewer||viewer.distanceToSquared(s.architecture.origin)<150**2;
    for(const d of doorPanels){
     const svc=metroService(time,d.t,route.stops);
     d.doors.visible=!(svc.stopped);
    }
    trains.forEach((cars,t)=>{
      const service=metroService(time,t,route.stops);
      cars.forEach((car,c)=>{
        const dir=service.direction;
        const f=route.frame(service.distance+dir*(1-c)*14);
        car.position.copy(f.p).addScaledVector(f.right,dir*lane(time,t,service.distance+dir*(1-c)*14,service)).addScaledVector(f.up,.17);

        car.quaternion.copy(f.rotation);
        if(dir<0)car.rotateY(Math.PI);
      });
    });
    commuters.update(time,viewer);
  }
  update(0,stations[0].architecture.origin);
  
  function floorAt(x,z,y=Infinity){
   let h=-Infinity;
   const nearby=deckCells.get(cell(x,z));
   if(nearby)for(const {f,width} of nearby.values()){
     const dx=x-f.p.x,dz=z-f.p.z;
     const along=dx*f.forward.x+dz*f.forward.z;
     const top=f.p.y+along*f.forward.y+.14;
     if(Math.abs(along)<=4.15&&Math.abs(dx*f.right.x+dz*f.right.z)<=width/2&&y>=top-.75)
       h=Math.max(h,top);
   }
   for(const s of stations)if(Math.abs(s.x-x)<180&&Math.abs(s.z-z)<180)h=Math.max(h,s.architecture.floorAt(x,z,y));
   return h;
  }
  function liftAt(p){for(const s of stations){const l=s.architecture.liftAt(p);if(l)return l;}return null;}
  function stationAt(p){
   for(const s of stations){if(Math.hypot(p.x-s.x,p.z-s.z)>160)continue;
    const l=s.architecture.local(p.x,p.z);
    if(s.architecture.atCounter(l)&&Math.abs(p.y-s.architecture.origin.y+6)<1.5)return s;
   }return null;
  }
  function trainFrame(time,t){
   const service=metroService(time,t,route.stops),f=route.frame(service.distance);
   const dir=service.direction;
   const q=f.rotation.clone();
   if(dir<0)q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));
   const center=f.p.clone().addScaledVector(f.right,dir*lane(time,t,service.distance,service)).addScaledVector(f.up,.17);
   return {service,center,q};
  }
  function escalatorAt(p){
   for(const s of stations){if(Math.hypot(p.x-s.x,p.z-s.z)>160)continue;
    const v=s.architecture.escalatorAt(p);if(v)return v;
   }return null;
  }
  function excludesVegetation(x,z){
   for(const s of stations){
    if(Math.abs(x-s.x)>180||Math.abs(z-s.z)>180)continue;
    const l=s.architecture.local(x,z);
    if(Math.abs(l.x)<31&&Math.abs(l.z)<33)return true;
    const a=s.architecture.access.get(l.x<0?-1:1);
    if(Math.abs(Math.abs(l.x)-16)<13&&l.z*a.dir>=20&&l.z*a.dir<40+a.run)return true;
   }return false;
  }
  function blocks(x,z,y,r){
   return stations.some(s=>Math.abs(s.x-x)<180&&Math.abs(s.z-z)<180&&s.architecture.blocks(x,z,y,r));
  }
  return {departures:(i,time)=>departures(schedules,i,time),switchTrack,route,stations,commuters,blocks,update,floorAt,liftAt,stationAt,trainFrame,escalatorAt,excludesVegetation,service:(time,t)=>metroService(time,t,route.stops),near(p){return stations.find(s=>s.entrance&&Math.hypot(p.x-s.entrance.x,p.z-s.entrance.z)<5)||null;}};
}
