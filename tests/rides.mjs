import assert from 'node:assert/strict'
import {publish} from '../ride-state.mjs'
import {lines,toward,arrive,itinerary} from '../src/lines.js'
const players=new Map()
function post(id,vehicle,ride,x=0){
 const p={id,x,y:0,z:0,last:Date.now(),vehicle}
 publish(players,p,{vehicle,ride});players.set(id,p);return p.ride?.seat
}
const car={kind:'taxi',x:0,y:0,z:0,speed:0,npcs:['2A']}
post('host',car)
const req={driver:'host',seat:'1A'}
assert.equal(post('far',null,req,50),undefined)
assert.equal(post('a',null,req),'1A')
assert.equal(post('b',null,req),'2B')
assert.equal(post('c',null,req),'2C')
assert.equal(post('d',null,req),undefined)
car.speed=5;post('host',car);post('a',null,null)
assert.equal(post('d',null,req),undefined)
assert.equal(post('b',null,req),'1A')
const e=[{id:0,a:0,b:1},{id:1,a:1,b:2},{id:2,a:1,b:3}]
const stops=e.map(({id})=>({edge:id,x:id*20,z:0}))
const routes=lines(stops,e)
assert.equal(routes.length,2)
const opts=[{e:e[1],dir:1},{e:e[2],dir:1}]
assert.equal(toward([[],opts,[],[]],1,opts,stops[2]),opts[1])
const s={line:routes[0],destination:0};arrive(s,stops[0]);assert.equal(s.destination,1);assert.match(itinerary(s),/K1/)
console.log('Passed multiplayer seat conflicts, capacity, motion and routing checks')
