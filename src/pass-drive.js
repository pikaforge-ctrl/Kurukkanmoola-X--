import {nearestRoad,surfaceHeight} from './world-layout.js'

// Two axle profiles, sprung chassis and speed-dependent brake cooling.
export function passDynamics(v,input,dt,holes,mud,local){
 const p=v.mesh.position, speed=Math.abs(v.speed),heavy=v.length>6
 const road=p.x>=-3650&&p.x<=1220&&p.z>1970&&p.z<3580?nearestRoad(p.x,p.z,true):null
 const estate=road?.road.name==='Elamala Estate Track'&&road.distance<7
 const here=estate||road?.road.name==='High Range Pass'&&road.distance<15
 if(!here&&!v.heat&&!v.passBounce&&!v.flat&&!v.passWear)return 1
 const brake=input.brake||v.speed*(Number(input.forward)-Number(input.backward))<0
 const tau=heavy?54:39
 v.heat=Math.max(0,Math.min(1.4,(v.heat||0)*Math.exp(-dt*(1+speed*.026)/tau)+(here&&brake?speed*dt*(heavy?.006:.004):0)))
 if(v.heat<.001)v.heat=0
 input.fade=1-.42*Math.max(0,Math.min(1,(v.heat-.72)/.55))
 let grip=1,front=0,rear=0
 if(here){
 const yaw=v.mesh.rotation.y,dx=-Math.sin(yaw),dz=-Math.cos(yaw),half=(v.spec.wheelbase||v.length*.62)*.5
 input.slope=Math.atan2(surfaceHeight(p.x+dx*half,p.z+dz*half)-surfaceHeight(p.x-dx*half,p.z-dz*half),2*half)
 const onMud=input.wet&&Math.hypot(p.x-mud.x,p.z-mud.z)<24
 if(road.distance>3.8||onMud)grip=input.wet?.62:.83
 if(estate){
 const jeep=['jeep','highrange','suv'].includes(v.kind)
 grip=(jeep?.88:.72)*(input.wet?.74:.95)
 const ruts=Math.sin(p.x*1.21+p.z*.85)*Math.cos(p.z*.74)
 front=.48*ruts;rear=.41*Math.sin(p.x*.93+p.z*.41)
 v.speed*=Math.exp(-dt*(jeep?.056:.12)*(input.wet?1.45:1))
 }
 for(const s of holes){
 if(Math.abs(s.x-p.x)>9||Math.abs(s.z-p.z)>9)continue
 const axle=d=>{
 const [x,z]=local(s,p.x+d*dx,p.z+d*dz)
 const r=(x/1.24)**2+((z-s.offset)/(.65+v.spec.width*.42))**2
 return Math.max(0,1-r)**2
 }
 front=axle(half);rear=axle(-half)
 const impact=Math.max(front,rear)
 if(input.wet)grip*=1-impact*Math.min(.36,speed*.014)
 if(impact>.6&&speed>16)v.tyreWear=(v.tyreWear||0)+dt*impact*(speed-16)*.45
 if(v.tyreWear>=1){v.flat=true;if(v.machine)v.machine.puncture=true}
 }
 input.load=heavy?.87:1
 }
 input.surfaceGrip=(input.surfaceGrip??1)*grip*(v.flat&&!v.machine?.58:1)
 let y=v.passBounce||0,dy=v.springSpeed||0,steps=Math.max(1,Math.ceil(dt*120))
 const target=-.064*(front+rear),frequency=heavy?12:17
 for(let i=0;i<steps;i++){
 dy+=((target-y)*frequency**2-1.22*frequency*dy)*dt/steps
 y+=dy*dt/steps
 }
 v.passBounce=Math.abs(y)+Math.abs(dy)<.0001?0:y
 v.springSpeed=dy;v.passPitch=(rear-front)*.028
 return (1-(v.passWear||0))*(v.flat?.58:1)
}
