import {raceDesk} from '../pf-server.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fleet} from '../src/pf-fleet.js'
const routes=JSON.parse(readFileSync(new URL('../pf-routes.json',import.meta.url)))
test('Rental identity, track limits and LAN timing for all 35 models',()=>{
 let t=10000,desk=raceDesk(()=>t),player={x:4850,z:1476}
 for(const [i,s] of fleet.entries()){
  let id='test'+i,kind=s.id
  let {token}=desk.request({id,op:'rent',kind},player)
  assert.ok(token)
  assert.equal(desk.packet('another',{...player,kind,token}),null)
  assert.equal(desk.packet(id,{...player,kind,token:'bad'}),null)
  assert.ok(desk.request({id,op:'rent',kind},player).error)
  assert.equal(desk.packet(id,{x:0,z:0,kind,token}),null)
  let event=i%8,{slot,ticket}=desk.request({op:'join',id,event,token},player)
  t=slot
  assert.ok(desk.request({op:'split',id,token,ticket,index:2,...player},player).error)
  let r=routes[event],result
  for(let k=1;k<r.length;k++){
   t+=2000
   result=desk.request({op:'split',id,token,ticket,index:k,x:r[k][0],z:r[k][1]},player)
   assert.ok(!result.error,result.error)
  }
  assert.equal(result.place,1)
  const packet=desk.packet(id,{...player,kind,token,damage:.23,compression:[.1,.03],rpm:5400,gear:3,braking:true})
  assert.equal(packet.result.time,(r.length-1)*2000)
  assert.ok(!('token' in packet));assert.equal(packet.rpm,5400);assert.equal(packet.compression[0],.1)
  let pass=desk.request({id,op:'permit',token},{x:4105,z:1500})
  assert.equal(!!pass.ok,[1,4,5].includes(s.cat))
 }
})
