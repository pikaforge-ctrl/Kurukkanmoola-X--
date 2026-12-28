import test from 'node:test'
import assert from 'node:assert/strict'
import {economy} from '../economy.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
const key='Supermarket 638, -131'
const cart=[2,...Array(15).fill(0)]
const request=(user,action,extra={})=>({secret:user.repeat(64),action,store:0,initial:300000,nonce:randomUUID(),...extra})
test('player and NPC receipts, wages, debt and replay protection',()=>{
 let t=0
 const bank=economy(':memory:',()=>t)
 const call=(...args)=>bank(request(...args))
 assert.equal(call('a','buy',{key}).balance,0)
 call('b','start',{role:'Billing'})
 assert.ok(call('b','wage').error)
 t+=250000
 assert.equal(call('b','wage').balance,300050)
 assert.equal(call('a','sync').balance,-50)
 const sale=request('c','checkout',{cart})
 assert.equal(bank(sale).balance,299936)
 assert.ok(bank(sale).error)
 assert.ok(call('d','checkout',{initial:0,cart}).error)
 assert.equal(call('b','npc',{item:0}).error,undefined)
 const state=call('a','sync')
 assert.equal(state.balance,98)
 assert.deepEqual(state.deeds[key],{sales:148,wages:50})
})
test('simultaneous HTTP purchases and restart',async()=>{
 const path=join(mkdtempSync(join(tmpdir(),'kx-test-')),'test.sqlite')
 const port=19743
 let child
 async function start(){
  child=spawn(process.execPath,['server.mjs'],{env:{...process.env,KX_DATABASE:path,KX_IMPORT_WALLET:'1',PORT:port},stdio:['ignore','pipe','inherit']})
  await once(child.stdout,'data')
 }
 async function stop(){const done=once(child,'exit');child.kill();await done}
 async function post(user,action,extra){
  const r=await fetch('http://127.0.0.1:'+port+'/api/economy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request(user,action,extra))})
  return r.json()
 }
 try{
  await start()
  const results=await Promise.all(['a','b'].map(u=>post(u,'buy',{key})))
  assert.equal(results.filter(r=>r.error==='Already sold').length,1)
  const [winner,other]=results[0].error?['b','a']:['a','b']
  assert.equal((await post(other,'checkout',{cart})).balance,299936)
  await stop();await start()
  assert.equal((await post(winner,'sync')).balance,64)
  assert.equal((await post(other,'sync')).balance,299936)
  assert.equal((await post(other,'buy',{key})).error,'Already sold')
 }finally{if(child.exitCode===null&&!child.killed)await stop()}
})
