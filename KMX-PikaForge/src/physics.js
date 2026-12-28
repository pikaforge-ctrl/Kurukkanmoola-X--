// Pure simulation helpers, independent of the renderer.
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function circleBox(x,z,r,b){const nx=clamp(x,b.minX,b.maxX),nz=clamp(z,b.minZ,b.maxZ);return (x-nx)**2+(z-nz)**2<r*r;}
export function moveWithCollision(position,dx,dz,blocked){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.22));let hit=false;
 for(let i=0;i<steps;i++){const x=position.x+dx/steps,z=position.z+dz/steps;if(!blocked(x,position.z))position.x=x;else hit=true;if(!blocked(position.x,z))position.z=z;else hit=true;}return hit;
}
export function driveStep(state,input,dt,maxSpeed){
 const throttle=Number(!!input.forward)-Number(!!input.backward);
 const base=Math.max(1.1,state.wheelbase), grip=(input.wet?.64:1)*(input.surfaceGrip??1);
 const grade=Math.sin(input.slope||0)*9.81;
 const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
 let dx=0,dz=0;
 for(let i=0;i<steps;i++){
  const u=state.speed,a=Math.abs(u),sign=Math.sign(u);
  const braking=input.brake||throttle*u<0;
  const limit=throttle<0?maxSpeed*.3:maxSpeed;
  const power=Math.min(6.2,12/base)*grip**.5;
  const engine=throttle*power*(throttle<0?.55:1)*Math.max(0,1-.76*(a/limit)**2);
  const resistance=.28+.022*a+.0008*a*a;
  if(braking)state.speed=sign*Math.max(0,a-(9*grip+sign*grade+resistance)*h);
  else {
   const free=u+(engine-grade)*h;
   state.speed=Math.sign(free)*Math.max(0,Math.abs(free)-resistance*h);
   if(!throttle&&a<.08&&Math.abs(grade)<1)state.speed=0;
  }
  state.speed=clamp(state.speed,-maxSpeed*.3,maxSpeed);
  const target=(Number(!!input.left)-Number(!!input.right))*.55/(1+.035*a);
  state.steer+=(target-state.steer)*(1-Math.exp(-8*h));
  const speed=(state.speed+u)*.5;
  const maxYaw=8.6*grip/Math.max(.1,Math.abs(speed));
  const turn=clamp(Math.tan(state.steer)*speed/base,-maxYaw,maxYaw)*h;
  dx-=Math.sin(state.yaw+turn/2)*speed*h;
  dz-=Math.cos(state.yaw+turn/2)*speed*h;
  state.yaw+=turn;
 }
 return {dx,dz};
}

// Resolve a pedestrian against an oriented vehicle footprint, including deep overlaps.
export function contact(p,center,yaw,width,length,r){
 const c=Math.cos(yaw),s=Math.sin(yaw),dx=p.x-center.x,dz=p.z-center.z;
 const x=c*dx-s*dz,z=s*dx+c*dz;
 const a=width/2+r-Math.abs(x),b=length/2+r-Math.abs(z);
 if(a<=0||b<=0)return null;
 const side=a<b?(Math.sign(x)||1)*a:0,end=a<b?0:(Math.sign(z)||1)*b;
 return {x:c*side+s*end,z:-s*side+c*end};
}
