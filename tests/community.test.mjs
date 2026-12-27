import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {community} from '../src/systems/community.js'
const at=new Vector3()
function person(x,z,archetype='walker'){
 const joint=()=>({rotation:{}})
 return {mesh:{position:new Vector3(x,0,z),visible:true,rotation:{y:0}},visual:{},archetype,phase:0,arms:[joint()],elbows:[joint()],animate(){},words:'Hello'}
}
function make(people,busStops=[],trafficVehicles=[]){
 return community({people,busStops,trafficVehicles,town:{teaShops:[],gardenSpots:[],standSpots:[]},collision:{circleHits:()=>false},surfaceHeight:()=>0})
}
test('near miss moves pedestrian sideways and survives reload',()=>{
 const data=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}})
 const p=person(.1,-6),v=make([p])
 v.update(.05,at,1,{driving:{speed:14,length:4,spec:{width:2},mesh:{rotation:{y:0}}}})
 assert.ok(p.mesh.position.x>.1)
 assert.equal(v.safe(at),false)
 const q=person(0,0),reloaded=make([q])
 reloaded.update(.05,at,2,{})
 assert.match(reloaded.talk(q),/nearly hit/)
 delete globalThis.localStorage
})
test('rain sends walker to cover and clearing weather brings them back',()=>{
 const p=person(0,0),v=make([p],[{x:4,z:-2,rot:0}])
 v.update(.1,at,1,{rain:true})
 assert.equal(p.task.type,'shelter')
 for(let i=0;i<10;i++)v.update(.1,at,2+i/10,{})
 assert.ok(p.mesh.position.x<.16)
})
test('attack triggers intervention, flight and a phone call',()=>{
 const people=[person(5,0),person(-6,0),person(0,8)],v=make(people)
 v.update(.05,at,1,{})
 let helper
 v.incident('attack',at,null,p=>helper=p)
 assert.equal(helper,people[0])
 assert.equal(people[1].task.type,'flee')
 assert.equal(people[2].task.type,'call')
})
test('stopped bus boards waiting passengers in sequence',()=>{
 const b={x:0,z:6,roadX:0,roadZ:0,edge:1,rot:0}
 const people=[person(0,3,'waiter'),person(0,4,'waiter')]
 for(const p of people)p.stop=b
 const bus=person(0,0);bus.kind='bus';bus.length=10;bus.spec={width:2.5};bus.ai={active:true,e:{id:1},fx:1,fz:0,speed:0}
 const v=make(people,[b],[bus])
 for(let i=0;i<100;i++)v.update(.05,at,1+i*.05,{})
 assert.ok(people[0].aboard<people[1].aboard)
 assert.equal(people[1].mesh.visible,false)
})
