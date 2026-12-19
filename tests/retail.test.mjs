import {economy} from '../economy.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {retail,goods} from '../src/retail.js'
test('market entry, checkout, rotation, property and exit',async()=>{
 let dialog,money=300032,clock=0,registry={},seq=0
 const transact=economy(':memory:',()=>clock)
 async function bank(action,data){
  const r=transact({action,...data,nonce:String(++seq),secret:'a'.repeat(64),initial:300032})
  assert.ok(!r.error,r.error);money=r.balance;registry=r.deeds;return r
 }
 globalThis.document={body:{append:d=>dialog=d},createElement:()=>({style:{},getContext:()=>({fillRect(){},fillText(){}}),replaceChildren(){this.rows=[]},append(...a){this.rows.push(...a)}})}
 globalThis.localStorage={getItem(){},setItem(){}}
 const p=new T.Vector3(638,0,-102),world={town:{placed:[{x:638,y:0,z:-131,rot:0,type:'supermarket'}]},interiors:{state:{}}}
 const shop=retail({world,p,scene:new T.Scene(),person:()=>({mesh:new T.Group(),animate(){}}),camera(){},balance:()=>money,bank,deeds:()=>registry,open(){},close(){},job(){},toast(){}})
 const click=s=>dialog.rows.find(b=>b.onclick&&b.textContent?.startsWith(s)).onclick()
 assert.equal(new Set(goods.map(g=>g[1])).size,16)
 assert.ok(shop.use())
 p.set(-5406,2600,-3800);shop.use();click('+  Milk')
 p.set(-5396,2600,-3793);shop.use();await click('Pay NPC');assert.equal(money,300000)
 p.set(-5407,2600,-3793);shop.use();await Promise.resolve();click('Supermarket');click('Supermarket');await click('Confirm');assert.equal(money,0)
 p.set(-5396,2600,-3793);shop.use();await click('Start Billing')
 for(let i=0;i<8;i++){clock+=250000;shop.tick(250,i);await Promise.resolve()}
 assert.equal(money,0);assert.equal(shop.role,'Sales')
 shop.exit();assert.equal(p.z,-102)
})
