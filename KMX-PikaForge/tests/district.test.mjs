import test from 'node:test'
import assert from 'node:assert/strict'
import {economy} from '../economy.mjs'
import {district} from '../src/district.js'
import {Group} from 'three'
test('district ledger and automatic settlement',()=>{
 let t=1000,n=0
 const bank=economy(':memory:',()=>t)
 const act=(op,i)=>bank({secret:'a'.repeat(64),nonce:String(n++),action:op?'district':'sync',op,i})
 assert.equal(act('loan').balance,500)
 assert.ok(act('loan').error)
 act('shop',0);act('shop',0)
 for(let i=0;i<150;i++){t+=4000;act()}
 assert.equal(act().balance,35)
 assert.equal(act().life.debt,440)
 act('ticket');assert.ok(act('patrol').error)
 assert.ok(act('fine').error)
 assert.equal(act().life.fine,60)
})
test('district shift selection, pickup, doorstep and payout',async()=>{
 const elements=[],panel={replaceChildren(){elements.length=0},append(e){elements.push(e)}}
 globalThis.document={querySelector:s=>s==='#districtPanel'?panel:{},createElement:()=>({})}
 let p={x:0,z:650},paid=0
 const noop=()=>{}
 const game=district({scene:new Group(),world:{town:{placed:[]},fauna:{wildlife:{forest:{player:{}}}}},box:noop,sign:()=>new Group(),combat:{state:{}},position:()=>p,car:noop,status:()=>({rank:0}),route:w=>{if(w)p=w},toast:noop,openDialog:()=>panel.open=true,closeDialog:()=>panel.open=false,balance:()=>0,outside:()=>true,weather:()=> 'sun',addMoney:n=>{paid+=n;return true}})
 const click=async t=>{game.tick(.01);game.open();const b=elements.find(e=>e.textContent.startsWith(t));assert.equal(b.disabled,false);await b.onclick()}
 await click('Food delivery');await click('Pick up');await click('Hand over')
 assert.equal(paid,95)
})

test('garage upgrades are saved per model and cannot be billed twice',()=>{
 const bank=economy(':memory:')
 const q={secret:'c'.repeat(64),initial:150,action:'district',op:'fit',model:'van'}
 for(let i=0;i<5;i++)assert.equal(bank({...q,i,nonce:String(i)}).balance,125-25*i)
 const r=bank({...q,i:3,nonce:'duplicate'})
 assert.equal(r.balance,25)
 assert.ok(r.error)
 assert.deepEqual(bank({...q,action:'sync'}).life.garage['vehicle-van'],[0,1,2,3,4])
})
