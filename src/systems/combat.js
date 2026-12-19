import * as THREE from 'three';
import {edgePoint} from './road-graph.js';

export function pickTarget(player, people, reach) {
  const p=player.position, a=player.rotation.y;
  let target=null, best=reach;
  for(const n of people) {
    if(n.interior || !n.mesh.visible || n.active===false || n.reaction?.down)continue;
    const q=n.mesh.position, dx=q.x-p.x, dz=q.z-p.z, d=Math.hypot(dx,dz);
    if(Math.abs(q.y-p.y)>1.4 || d>best || -dx*Math.sin(a)-dz*Math.cos(a)<.3*d)continue;
    target=n;best=d;
  }
  return target;
}

// Project the incident onto a road, leaving approach distance for the patrol.
export function patrolRoute(edges,p){
  let best=Infinity, route=null;
  for(const e of edges){
    if(e.width<4 || e.len<12)continue;
    for(let i=1;i<e.pts.length;i++){
      const [x,z]=e.pts[i-1], dx=e.pts[i][0]-x,dz=e.pts[i][1]-z;
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1)));
      const dist=Math.hypot(p.x-x-dx*t,p.z-z-dz*t);
      const s=e.cum[i-1]+(e.cum[i]-e.cum[i-1])*t;
      const dir=s>e.len/2?1:-1, run=Math.min(55,dir>0?s:e.len-s);
      const score=dist+Math.max(0,30-run)*.5;
      if(score<best){best=score;route={e,dir,s:s-dir*run,remaining:run};}
    }
  }
  return route;
}

export function createCombat({scene,world,player,person,createVehicle,createPerson,box,sign,height,solid,toast,respawn,random=Math.random}){
  const state={health:100,wanted:0,attack:null,flash:0};
  const reacting=new Set(), officers=[], shots=[];
  let patrol=null, route=null, clock=0;
  const material=color=>new THREE.MeshBasicMaterial({color});
  const black=material(0x162234), gold=material(0xffd474);
  function equip(n){
    if(n.gun)return;
    n.gun=new THREE.Group();
    box(n.gun,.07,.09,.28,0,-.07,.02,black);
    box(n.gun,.07,.14,.08,0,0,0,black);
    n.gun.position.set(.035,-.55,-.02);
    n.arms[1].add(n.gun);
  }
  function dispatch(){
    if(!patrol){
      patrol=createVehicle('suv','#f3f4ed');
      scene.add(patrol.mesh);
      patrol.bars=[];
      box(patrol.mesh,1.34,.08,.3,0,1.82,0,black);
      for(const side of [-1,1]){
        const lamp=material(side<0?0xff163b:0x168aff);
        box(patrol.mesh,.61,.15,.26,side*.33,1.93,0,lamp);
        patrol.bars.push(lamp);
        box(patrol.mesh,.035,.21,3.85,side*1.002,.695,0,black);
        sign(patrol.mesh,'POLICE',1.25,.28,side*1.027,.705,0,'#142345','#ffffff').rotation.y=side*Math.PI/2;
        const officer=createPerson('police');
        box(officer.visual,.32,.09,.35,0,1.88,-.025,black);
        box(officer.visual,.085,.08,.03,.11,1.37,-.14,gold);
        officer.mesh.visible=false;
        scene.add(officer.mesh);
        officers.push(officer);
      }
      sign(patrol.mesh,'POLICE',1.24,.28,0,1.12,1.72,'#142345','#ffffff');
    }
    route=patrolRoute(world.trafficSys.drivable,player.position);
    patrol.mesh.visible=!!route;
    toast('Police dispatched · Leave the area to escape');
    if(!route)deploy();
  }
  function react(n,mode){
    const r=n.reaction={mode,hits:0,cool:1.1,ttl:12,hurt:0,swing:0,down:0,
      start:n.mesh.position.clone(),yaw:n.mesh.rotation.y,speed:n.speed||0};
    reacting.add(n);
    if(mode==='fire'){equip(n);n.gun.visible=true;}
    return r;
  }
  function deploy(){
    const p=route?patrol.mesh.position:player.position;
    const a=patrol.mesh.rotation.y;
    officers.forEach((n,i)=>{
      const offset=(i?1:-1)*(route?1.65:8);
      const x=p.x+Math.cos(a)*offset,z=p.z-Math.sin(a)*offset;
      n.mesh.position.set(x,height(x,z),z);
      n.mesh.visible=true;
      react(n,i?'fire':'fight');
    });
    route=null;
  }
  function release(n){
    const r=n.reaction;
    if(n.gun)n.gun.visible=false;
    n.visual.rotation.x=0;
    n.animate(0,0);
    n.speed=r.speed;
    if(officers.includes(n))n.mesh.visible=false;
    else if(n.archetype==='walker'||n.archetype==='crosser'){
      n.active=false;n.mesh.visible=false;n.mesh.position.set(0,-1000,0);
    }else{
      n.mesh.position.copy(r.start);n.mesh.rotation.y=r.yaw;
      if(n.state==='sit')n.legs[0].rotation.x=n.legs[1].rotation.x=-1.45;
    }
    delete n.reaction;
    reacting.delete(n);
  }
  function reset(){
    for(const n of reacting)release(n);
    if(patrol)patrol.mesh.visible=false;
    route=null;state.wanted=0;state.attack=null;state.health=100;state.flash=0;
  }
  function clear(a,b){
    const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.45);
    for(let i=1;i<steps;i++)if(solid(a.x+(b.x-a.x)*i/steps,a.z+(b.z-a.z)*i/steps,.08))return false;
    return true;
  }
  function hit(kind){
    const n=pickTarget(player,[...world.npcs,...officers],kind==='kick'?2.15:1.75);
    if(!n||!clear(player.position,n.mesh.position))return;
    const r=n.reaction||react(n,n.role==='police'?'fight':random()<.48?'flee':random()<.7?'fight':'fire');
    r.hits++;r.hurt=.85;r.ttl=12;
    if(r.hits>=2||n.role==='police'){
      if(!state.wanted)dispatch();
      state.wanted=35;
    }else toast('Assault warning · Another hit brings police');
    if(r.hits>=4)r.down=6;
  }
  function attack(kind){
    if(state.attack){
      state.attack.next=kind;
      return;
    }
    state.attack={kind,t:0,duration:kind==='kick'?.61:.42};
  }
  function fire(n,target){
    let shot=shots.find(s=>!s.visible);
    if(!shot){
      shot=new THREE.Mesh(new THREE.BoxGeometry(.022,.022,1),gold);
      scene.add(shot);shots.push(shot);
    }
    const a=n.mesh.position.clone(), b=target.clone();
    a.y+=1.48;b.y+=1.1;
    shot.position.copy(a).lerp(b,.5);shot.lookAt(b);shot.scale.z=a.distanceTo(b);
    shot.visible=true;shot.until=clock+.095;
  }
  function update(dt,onFoot){
    clock+=dt;
    state.flash=Math.max(0,state.flash-dt);
    for(const s of shots)if(clock>s.until)s.visible=false;
    if(!onFoot)state.attack=null;
    if(state.attack){
      const a=state.attack, t=(a.t+=dt)/a.duration;
      const limb=a.kind==='kick'?person().legs[1]:person().arms[1];
      limb.rotation.x=1.68*Math.sin(Math.PI*Math.min(1,t));
      if(!a.hit&&t>=.32){a.hit=true;hit(a.kind);}
      if(t>=1){
        state.attack=null;
        if(a.next)attack(a.next);
      }
    }
    if(state.wanted){
      state.wanted=Math.max(0,state.wanted-dt);
      patrol.bars.forEach((m,i)=>m.color.set(i?0x168aff:0xff163b).multiplyScalar((Math.floor(clock*7)%2===i)?3:.18));
      if(route){
        const ds=Math.min(route.remaining,dt*Math.min(15,3+route.remaining));
        route.remaining-=ds;route.s+=ds*route.dir;
        const p=edgePoint(route.e,route.s),dx=p.tx*route.dir,dz=p.tz*route.dir;
        const x=p.x+dz*1.4,z=p.z-dx*1.4;
        patrol.mesh.position.set(x,height(x,z),z);
        patrol.mesh.rotation.y=Math.atan2(-dx,-dz);
        for(const wheel of patrol.wheels)wheel.rotation.x-=ds/.38;
        if(route.remaining<=0||patrol.mesh.position.distanceTo(player.position)<5)deploy();
      }
      if(!state.wanted){
        patrol.mesh.visible=false;route=null;
        for(const n of officers)if(n.reaction)release(n);
        toast('Police search ended');
      }
    }
    for(const n of reacting){
      const r=n.reaction,p=n.mesh.position, cop=officers.includes(n);
      if(!cop&&(r.ttl-=dt)<=0){release(n);continue;}
      // A responding officer first stops a nearby civilian who has opened fire.
      const armed=cop&&r.mode==='fire'&&[...reacting].find(other=>
        !officers.includes(other)&&other.reaction.fired&&!other.reaction.down&&
        p.distanceTo(other.mesh.position)<16&&clear(p,other.mesh.position));
      const target=armed?armed.mesh.position:player.position;
      const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
      r.hurt=Math.max(0,r.hurt-dt);r.cool-=dt;r.swing=Math.max(0,r.swing-dt);
      r.down=Math.max(0,r.down-dt);
      n.visual.rotation.x=r.down?-1.25:r.hurt*.55;
      n.animate(0,clock);
      if(r.down||r.hurt>.12||!onFoot)continue;
      const flee=r.mode==='flee', gun=r.mode==='fire';
      const inRange=d<(gun?16:1.5)&&Math.abs(target.y-p.y)<1.8;
      const yaw=Math.atan2(-dx,-dz)+(flee?Math.PI:0);
      n.mesh.rotation.y=yaw;
      if(flee||!inRange||!clear(p,target)){
        const speed=flee?4.4:cop?4.1:3;
        for(const turn of [0,.8,-.8,1.5,-1.5]){
          const x=p.x-Math.sin(yaw+turn)*dt*speed,z=p.z-Math.cos(yaw+turn)*dt*speed;
          if(solid(x,z,.28))continue;
          p.set(x,height(x,z),z);n.mesh.rotation.y=yaw+turn;n.animate(speed,clock*1.6);break;
        }
      }else{
        if(r.cool<=0){
          if(gun){fire(n,target);r.fired=true;}
          if(armed){
            armed.reaction.down=armed.reaction.ttl;
            armed.gun.visible=false;
          }else{
            state.health=Math.max(0,state.health-(gun?14:8));state.flash=.32;
          }
          r.cool=gun?2.4:1.35;r.swing=.34;
          if(!state.health){reset();respawn();toast('Recovered in town · Health restored');break;}
        }
        n.arms[1].rotation.x=gun?1.58:1.6*Math.sin(Math.PI*r.swing/.34);
      }
    }
  }
  function wildlifeHit(kind,damage){
    state.health=Math.max(0,state.health-damage);state.flash=.4;
    if(!state.health){reset();respawn();toast("Recovered in town · Health restored")}
    else toast("Attacked by a "+kind+" · −"+damage+" HP");
  }
  return {state,attack,update,reset,wildlifeHit,officers,get patrol(){return patrol;}};
}
