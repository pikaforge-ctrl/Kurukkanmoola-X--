import {economy} from '../economy.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
test('starter, listing, viewing, sale and payroll',()=>{
 let t=0,n=0,key
 const bank=economy(':memory:',()=>t)
 const call=(id,action='sync',extra={})=>bank({secret:id.repeat(64),initial:500000,nonce:String(++n),action,key,...extra})
 assert.equal(call('a').gift,undefined)
 key=call('a','sync',{firstDone:true}).gift
 assert.ok(key)
 assert.equal(call('a','sync',{firstDone:true}).gift,undefined)
 assert.ok(call('b','enter').error)
 call('b','agent')
 assert.ok(call('b','enter').error)
 call('a','list')
 assert.ok(!call('b','represent').error)
 assert.ok(!call('b','enter').error)
 assert.ok(call('c','enter').error)
 assert.ok(!call('b','invite',{inside:key,code:call('c').code}).error)
 assert.ok(!call('c','enter').error)
 call('b')
 assert.ok(call('c','enter').error)
 assert.equal(call('d','buy').balance,203000)
 assert.equal(call('a').balance,663350)
 assert.equal(call('b').balance,633650)
 assert.ok(call('b','enter').error)
 assert.ok(!call('d','enter').error)
 for(let i=0;i<25;i++){t+=10000;call('b')}
 assert.equal(call('b').balance,633690)
})
