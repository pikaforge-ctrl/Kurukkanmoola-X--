import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {economy} from '../economy.mjs'
import {persistentBank} from '../storage.mjs'
import {createClient} from '@libsql/client'

function fixture(){
 let t=1000
 const bank=economy(':memory:',()=>t)
 const position={}
 function call(id,op,extra={}){
  const presence=position[id]??={id,name:id,x:0,y:0,z:650,free:true}
  return bank({secret:id.repeat(64),initial:500000,action:op?'multi':'sync',op,presence,nonce:randomUUID(),...extra})
 }
 const a=(...args)=>call('a',...args),b=(...args)=>call('b',...args)
 const from=a().code,to=b().code
 function pair(mode){
  const invite=a('invite',{mode,to,stop:0}).multi.activity.id
  assert.ok(b('accept',{invite}).multi.activity.active)
 }
 return {a,b,pair,position,to,from,advance:ms=>t+=ms,call}
}
test('transfers reject replay, overdraft, self and fractions',()=>{
 const {a,b,to,from}=fixture()
 const payment={amount:75,to,nonce:'receipt'}
 assert.equal(a('pay',payment).balance,499925)
 assert.ok(a('pay',payment).error)
 for(const amount of [-1,0,4.5,600000])assert.ok(a('pay',{amount,to}).error)
 assert.ok(a('pay',{amount:1,to:from}).error)
 assert.equal(b().balance,500075)
})
test('property consent, house access, shared business income and revocation',()=>{
 const {a,b,to}=fixture()
 const house=a(null,{firstDone:true}).gift
 assert.ok(house)
 const enter=()=>b('enter',{action:'enter',key:house})
 a('share',{key:house,to});assert.ok(enter().error)
 b('joinProperty',{key:house});assert.equal(enter().error,undefined)
 assert.ok(b('list',{action:'list',key:house}).error)
 a('revoke',{key:house});assert.ok(enter().error)
 const key='Supermarket 638, -131'
 a('buy',{action:'buy',key});a('share',{key,to});b('joinProperty',{key})
 b('checkout',{action:'checkout',store:0,cart:[1,...Array(15).fill(0)]})
 assert.equal(a().balance,200016);assert.equal(b().balance,499984)
})
test('vehicle sales enforce buyer, listed price, single ownership and payment',()=>{
 const {a,b,to,call}=fixture()
 const key=a('dealer',{model:'taxi'}).multi.cars[0].id
 a('offer',{key,amount:320,to,direct:true})
 assert.ok(call('c','purchase',{key,amount:320}).error)
 assert.ok(b('purchase',{key,amount:1}).error)
 assert.equal(b('purchase',{key,amount:320}).balance,499680)
 assert.ok(b('purchase',{key,amount:320}).error)
 assert.equal(a().balance,499570)
 b('offer',{key,amount:250});assert.equal(a('purchase',{key,amount:250}).multi.cars[0].mine,true)
})
test('taxi fare settles once, ride requires proximity and disconnect releases passenger',()=>{
 const {a,b,position,pair,advance}=fixture()
 position.b.vehicle='taxi';pair('Taxi')
 position.b.x=80;b();assert.ok(a('board').error)
 position.b.x=0;b();assert.ok(a('board').multi.activity.riding)
 position.b.z=0;assert.equal(b().balance,500040);assert.equal(a().balance,499960)
 assert.equal(b().balance,500040)
 position.a.z=0;pair('Ride');assert.ok(a('board').multi.activity.riding)
 advance(21000);assert.equal(a().multi.activity,null)
})
test('delivery needs both players and chase respects head start',()=>{
 const {a,b,position,pair,advance}=fixture()
 pair('Delivery');assert.ok(a().multi.activity.loaded)
 advance(13000);position.a.z=0;assert.equal(a().balance,500000)
 position.b.z=0;assert.equal(b().balance,500120);assert.equal(a().balance,500120)
 pair('Chase');advance(9000);assert.ok(a().multi.activity)
 advance(1500);assert.match(b().multi.note,/caught/)
})
test('libSQL reload preserves garage and shared deeds',async()=>{
 const db=createClient({url:'file::memory:'})
 try{
  const run=async(bank,id,op,extra={})=>bank({secret:id.repeat(64),initial:1000,action:op?'multi':'sync',op,presence:{id,name:id,x:1,y:0,z:1},nonce:randomUUID(),...extra})
  const bank=await persistentBank(db)
  const to=(await run(bank,'b')).code
  const key=(await run(bank,'a',null,{firstDone:true})).gift
  await run(bank,'a','share',{key,to});await run(bank,'b','joinProperty',{key})
  await run(bank,'a','dealer',{model:'hatch'})
  const reload=await persistentBank(db)
  assert.equal((await run(reload,'a')).multi.cars[0].model,'hatch')
  assert.ok((await run(reload,'b')).deeds[key].shared)
 }finally{db.close()}
})

test('auto fare settles once, ride requires proximity and disconnect releases passenger',()=>{
 const {a,b,position,pair,advance}=fixture()
 position.b.vehicle='auto';pair('Auto')
 position.b.x=80;b();assert.ok(a('board').error)
 position.b.x=0;b();assert.ok(a('board').multi.activity.riding)
 position.b.z=0;assert.equal(b().balance,500040);assert.equal(a().balance,499960)
 assert.equal(b().balance,500040)
 position.a.z=0;pair('Ride');assert.ok(a('board').multi.activity.riding)
 advance(21000);assert.equal(a().multi.activity,null)
})
