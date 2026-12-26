import assert from 'node:assert/strict'
import {households} from '../src/households.js'
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
function setup(){
 const all=['hut','hut','bakery','veg'].map((kind,i)=>({kind,name:kind,x:i*10,z:0,r:{door:{x:i*10,z:0}}}))
 const adults=[1,2].map(index=>({profile:{index,id:'w'+index,name:'Adult '+index,employment:'unemployed'}}))
 const pupils=[{name:'Anu',home:all[0]}]
 const life=households(all,adults,pupils,'town',storage)
 return {all,adults,pupils,life}
}
let {all,adults,pupils,life}=setup()
life.update(9)
assert.equal(pupils[0].guardian,'Adult 1')
assert.equal(life.activity(adults[0],9),'Job hunting')
assert.equal(adults[0].application,all[2])
assert.equal(adults[1].application,all[3])
assert(life.hire(adults[0],all[2]))
assert(!life.hire(adults[1],all[2]))
assert(!life.hire(adults[0],all[3]))
assert(!life.hire(pupils[0],all[3]))
assert.equal(life.activity(adults[0],9),'Working')
life.update(12)
assert.equal(adults[1].profile.job,'Produce seller')
assert.equal(life.activity(adults[0],17),'Family time')
assert.equal(life.activity(adults[0],23),'Sleeping')
const restored=setup()
assert.equal(restored.adults[0].profile.job,'Baker')
assert.equal(restored.adults[1].workplace,restored.all[3])
console.log('Passed family, timetable, manual/automatic hire, exclusion and reload checks')
