// Sample the actual road/deck/terrain surface at the four wheel contacts.
// Only ordinary vehicles use this chassis; motorsport has its own suspension.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;
export function wheelContacts(x,z,yaw,spec,heightAt){
  const base=finite(heightAt(x,z),0),halfBase=Math.max(.55,finite(spec.wheelbase,finite(spec.length,4)*.62)*.5);
  const halfTrack=Math.max(.12,finite(spec.width,1.6)*.39),c=Math.cos(yaw),s=Math.sin(yaw);
  const sample=(lx,lz)=>finite(heightAt(x+c*lx+s*lz,z-s*lx+c*lz),base);
  const fl=sample(-halfTrack,-halfBase),fr=sample(halfTrack,-halfBase),rl=sample(-halfTrack,halfBase),rr=sample(halfTrack,halfBase);
  const front=(fl+fr)*.5,rear=(rl+rr)*.5,left=(fl+rl)*.5,right=(fr+rr)*.5;
  // Keep the body clear of a convex road crest as well as the average contact plane.
  return {base,wheels:[fl,fr,rl,rr],height:Math.max(base,(front+rear)*.5),
    pitch:Math.atan2(front-rear,2*halfBase),roll:Math.atan2(right-left,2*halfTrack)};
}
export function stepChassis(previous,contact,{x,z,speed=0,steer=0,dt=1/60,clearance=.08,heavy=false,narrow=false}){
  const target=contact.height+clearance;
  const reset=!previous||!Number.isFinite(previous.y)||Math.hypot(x-previous.x,z-previous.z)>8||Math.abs(target-previous.y)>2.5;
  const state=reset?{y:target,vy:0,pitch:contact.pitch,roll:contact.roll,speed,x,z}:{...previous};
  const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps,frequency=heavy?12:18;
  const accel=reset?0:clamp((speed-state.speed)/Math.max(dt,.001),-18,12);
  const pitchGoal=clamp(contact.pitch+accel*(heavy?.009:.007),-.8,.8);
  const rollGoal=clamp((narrow?contact.roll*.42:contact.roll)-steer*speed*(narrow?.013:.006),-.55,.55);
  for(let i=0;i<steps;i++){
    state.vy+=((target-state.y)*frequency*frequency-1.65*frequency*state.vy)*h;
    state.y+=state.vy*h;
    if(state.y<target-.08){state.y=target-.08;state.vy=Math.max(0,state.vy);}
    if(state.y>target+.26){state.y=target+.26;state.vy=Math.min(0,state.vy);}
    state.pitch+=(pitchGoal-state.pitch)*(1-Math.exp(-h*(heavy?6:9)));
    state.roll+=(rollGoal-state.roll)*(1-Math.exp(-h*(heavy?6:9)));
  }
  // Preserve centre clearance on curbs and crests; passive wheel travel remains bounded.
  state.y=Math.max(contact.base+clearance,state.y);
  Object.assign(state,{x,z,speed});return state;
}
export function roadGrip({onRoad=true,wet=false,offroad=false}={}){
  if(onRoad)return {grip:wet?.82:1,speed:wet?.94:1};
  return {grip:offroad?(wet?.70:.88):(wet?.48:.67),speed:offroad?.88:(wet?.62:.78)};
}
// Use actual displacement projected along the desired movement. A glancing scrape
// retains useful tangential movement; a head-on stop doesn't keep pushing at full speed.
export function contactSpeed(speed,desiredX,desiredZ,actualX,actualZ,hit){
  if(!hit)return speed;
  const d2=desiredX*desiredX+desiredZ*desiredZ;
  if(d2<1e-12)return 0;
  const progress=clamp((actualX*desiredX+actualZ*desiredZ)/d2,0,1);
  return progress<.06?0:speed*progress*.86;
}
