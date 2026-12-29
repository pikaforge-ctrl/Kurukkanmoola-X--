import {roadChains,stops,surfaceHeight,nearestRoad,terrainHeight} from '../src/world-layout.js'
import {passDynamics} from '../src/pass-drive.js'
import {driveStep} from '../src/physics.js'
import assert from 'node:assert/strict'
import test from 'node:test'
const c=roadChains.find(c=>c.name==='High Range Pass')
const at=i=>({x:c.pts[i][0],z:c.pts[i][1]})
const mud=at(155)
const holes=[]
for(let i=4;i<360;i+=24)if(i<64||i>80){
 const s=at(i),b=at(i+1);s.rot=Math.atan2(s.z-b.z,b.x-s.x);s.offset=i%48===4?1.4:-1.4;holes.push(s)
}
const local=(s,x,z)=>[(x-s.x)*Math.cos(s.rot)-(z-s.z)*Math.sin(s.rot),(x-s.x)*Math.sin(s.rot)+(z-s.z)*Math.cos(s.rot)]
test('both pass lanes and stop entrances have continuous road contact',()=>{
 assert.equal(stops.length,20)
 for(const side of [1,-1]){
 let last
 for(let i=0;i<c.pts.length-1;i++){
 const [x,z]=c.pts[i],[a,b]=c.pts[i+1],l=Math.hypot(a-x,b-z)
 for(let j=0;j<l;j+=.5){
 const X=x+(j*(a-x)-side*1.75*(b-z))/l,Z=z+(j*(b-z)+side*1.75*(a-x))/l,h=surfaceHeight(X,Z)
 assert.ok(!last||Math.abs(last-h)<.21,'height spike '+i+' '+(last-h));last=h
 }
 }
 }
 for(const s of stops)assert.ok(Math.abs(surfaceHeight(s.x,s.z)-s.y)<.5,s.name)
})
// Longitudinal replay along both surveyed lanes, with steering constrained to the spline.
for(const dir of [-1,1])for(const hz of [30,60])test('pass '+dir+' at '+hz+' Hz',()=>{
 const dt=1/hz,state={steer:0,speed:0,wheelbase:2.58,yaw:0}
 const v={spec:{width:1.85,wheelbase:2.58},mesh:{rotation:{}},length:4.2}
 let distance=0,remaining=0,seconds=0,bounce=0
 for(let i=dir===1?0:c.pts.length-1;i+dir>=0&&i+dir<c.pts.length;i+=dir){
 const [x,z]=c.pts[i],[a,b]=c.pts[i+dir],l=Math.hypot(a-x,b-z)
 v.mesh.rotation.y=state.yaw=Math.atan2(x-a,z-b)
 while(remaining<l){
 const X=x+(remaining*(a-x)-(b-z)*1.7)/l,Z=z+(remaining*(b-z)+(a-x)*1.7)/l
 v.mesh.position={x:X,z:Z};v.speed=state.speed
 const input={forward:v.speed<10,backward:false,brake:v.speed>12,wet:true}
 const load=passDynamics(v,input,dt,holes,mud,local)
 driveStep(state,input,dt,25*load)
 remaining+=state.speed*dt;seconds+=dt;bounce=Math.max(bounce,Math.abs(v.passBounce||0))
 if(seconds>850||!Number.isFinite(state.speed))throw Error('stall at '+i)
 }
 remaining-=l;distance+=l
 }
 assert.ok(distance>5400&&bounce>.001&&bounce<.14)
 console.log({dir,hz,seconds,bounce})
})
test('brake heat fades and recovers, heavy vehicles climb more slowly',()=>{
 const vehicle=length=>({length,speed:16,spec:{width:2},mesh:{position:at(130),rotation:{y:0}}})
 const truck=vehicle(9),car=vehicle(4)
 function sample(v,brake){
 const input={forward:!brake,backward:false,brake}
 passDynamics(v,input,1/60,holes,mud,local)
 return input
 }
 assert.ok(sample(truck,false).load<sample(car,false).load)
 for(let i=0;i<900;i++)sample(truck,true)
 assert.ok(sample(truck,true).fade<.95)
 truck.speed=0
 for(let i=0;i<5400;i++)sample(truck,false)
 assert.equal(sample(truck,false).fade,1)
})
test('mud reduces available grip in rain',()=>{
 const v={length:4,speed:7,spec:{width:1.8},mesh:{position:mud,rotation:{y:0}}}
 const dry={forward:true},rain={forward:true,wet:true}
 for(const input of [dry,rain])passDynamics(v,input,1/60,holes,mud,local)
 assert.ok(rain.surfaceGrip<dry.surfaceGrip)
})

test('Cascade Bridge spans the gorge east of the former waterfall',()=>{
 const bridge=stops[4]
 assert.equal(bridge.name,'Cascade Bridge')
 assert.ok(Math.hypot(bridge.x-c.pts[58][0],bridge.z-c.pts[58][1])>150)
 assert.ok(bridge.i>63&&bridge.i<82)
 assert.ok(bridge.y-terrainHeight(bridge.x,bridge.z)>40)
 assert.ok(Math.abs(surfaceHeight(bridge.x,bridge.z)-bridge.y)<.3)
})

