// Pure simulation helpers, independent of the renderer.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function circleBox(x,z,r,b){const nx=clamp(x,b.minX,b.maxX),nz=clamp(z,b.minZ,b.maxZ);return (x-nx)**2+(z-nz)**2<r*r;}
export function moveWithCollision(position,dx,dz,blocked){
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return true;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.22));let hit=false;
 for(let i=0;i<steps;i++){const x=position.x+dx/steps,z=position.z+dz/steps;if(dx!==0){if(!blocked(x,position.z))position.x=x;else hit=true;}if(dz!==0){if(!blocked(position.x,z))position.z=z;else hit=true;}}return hit;
}
export function driveStep(state,input,dt,maxSpeed){
 const throttle=(input.forward?1:0)-(input.backward?1:0),braking=input.brake||throttle*state.speed<0;
 const grip=clamp(input.surfaceGrip??1,.2,1.25);
 const accel=braking?17*(input.fade??1)*Math.min(1,grip):throttle?7*(input.load??1)*Math.min(1,grip):2.7;
 if(braking){const n=Math.max(0,Math.abs(state.speed)-accel*dt);state.speed=Math.sign(state.speed)*n;}
 else if(throttle)state.speed+=throttle*accel*dt;
 else state.speed=Math.sign(state.speed)*Math.max(0,Math.abs(state.speed)-accel*dt);
 state.speed=clamp(state.speed,-maxSpeed*.3,maxSpeed);
 const target=((input.left?1:0)-(input.right?1:0))*.48;
 state.steer+=(target-state.steer)*(1-Math.exp(-8*dt));
 state.yaw+=grip*state.steer*state.speed/Math.max(1.15,state.wheelbase)*dt/(1+Math.abs(state.speed)*.026);
 return {dx:-Math.sin(state.yaw)*state.speed*dt,dz:-Math.cos(state.yaw)*state.speed*dt};
}

// A vehicle beneath a bridge (or above a lower road) must not block movement on a different level.
export function vehicleCircleHits(v,x,z,r,y,height=1.75){
 if(!v?.mesh?.visible)return false;
 const p=v.mesh.position, spec=v.spec||{}, thickness=spec.height||((v.length||0)>5?3.25:1.8);
 if(p.y+thickness<y-.4||p.y>y+height)return false;
 const dx=x-p.x,dz=z-p.z,a=v.mesh.rotation.y,c=Math.cos(a),s=Math.sin(a),hw=(spec.width||1.5)/2,hd=(v.length||spec.length||3)/2;
 return circleBox(c*dx-s*dz,s*dx+c*dz,r,{minX:-hw,maxX:hw,minZ:-hd,maxZ:hd});
}
