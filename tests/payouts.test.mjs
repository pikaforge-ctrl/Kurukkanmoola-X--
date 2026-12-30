import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {economy} from '../economy.mjs'
import {missions} from '../src/missions.js'

const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8')
const mission=missions[0]
test('lost mission response can be retried without a second credit',()=>{
 const bank=economy(':memory:')
 const claim=(nonce,missionId=mission.id)=>bank({action:'mission',missionId,nonce,initial:0,amount:999},'player')
 assert.ok(claim('a','missing').error)
 assert.equal(claim('b').balance,mission.reward)
 const retry=claim('c')
 assert.ok(!retry.error)
 assert.equal(retry.balance,mission.reward)
})
test('mission remains active until payment succeeds',async()=>{
 const source=game.slice(game.indexOf('let claimingMission'),game.indexOf('function updateMission()'))
 const completed=new Set(),messages=[]
 let saved=0,reply={error:'offline'}
 const claim=Function('bank','missionCompleted','activeMissionId','saveMissionState','toast','say',
  'let missionStepKey,missionWaypointRef;'+source+';return claimMission')(
  async()=>reply,completed,mission.id,()=>saved++,m=>messages.push(m),()=>{})
 await claim(mission)
 assert.equal(saved,0)
 assert.equal(completed.size,0)
 assert.deepEqual(messages,['offline'])
 reply={}
 await claim(mission)
 assert.equal(saved,1)
 assert.ok(completed.has(mission.id))
})
for(const event of ['served','fare'])test(event+' only reports earnings after payment',async()=>{
 const source=game.slice(game.indexOf('async function payJob'),game.indexOf('function serveCustomer'))
 const log=[]
 let paid=false
 const pay=Function('addMoney','recordMissionEvent','toast','activeMissionId',source+';return payJob')(
  async()=>paid,e=>log.push(e),m=>log.push(m),mission.id)
 await pay(50,event,'Done')
 assert.deepEqual(log,[])
 paid=true
 const pending=pay(50,event,'Done')
 assert.deepEqual(log,[])
 await pending
 assert.deepEqual(log,[event,'Done +₹50'])
})
test('sales dialogue animates the shopper in the aisle',()=>{
 const retail=readFileSync(new URL('../src/retail.js',import.meta.url),'utf8')
 const talk=retail.slice(retail.indexOf('function talk()'),retail.indexOf('function counter()'))
 assert.ok(talk.includes('shopper.visual?.speak'))
 assert.ok(!talk.includes('buyer.visual?.speak'))
})
