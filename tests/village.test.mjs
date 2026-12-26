import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {accounts} from '../accounts.mjs'
import {villageSync} from '../src/systems/village-sync.js'
import {decide,remember,pavementRoute} from '../src/systems/resident-brain.js'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('village saves survive reopening, stale writes, registration and account isolation',async()=>{
 const path=join(tmpdir(),randomBytes(16).toString('hex')+'.sqlite')
 let handle=await accounts(path)
 const request=(route,q,cookie='')=>{
  let session
  return handle({headers:{cookie,'content-type':'application/json'}},{setHeader:(k,v)=>session=v.split(';')[0]},route,q,null,(_,status,data)=>({status,data,session}))
 }
 const secret=randomBytes(32).toString('hex')
 const guest={secret,action:'village'}
 const original={visits:4,event:'near',trust:28}
 const write={...guest,revision:0,changes:{walker2:original}}
 assert.equal((await request('economy',write)).data.saved,true)
 handle=await accounts(path)
 assert.deepEqual((await request('economy',{...write,changes:{walker2:{visits:0}}})).data.records.walker2,original)
 assert.deepEqual((await request('economy',{...guest,secret:'1'.repeat(64)})).data.records,{})
 assert.equal((await request('economy',{...guest,revision:1,changes:{walker2:{trust:101}}})).status,400)
 const name='village_test'
 const {session}=await request('register',{secret,name,password:randomBytes(16).toString('hex')})
 assert.equal((await request('economy',guest)).status,401)
 assert.equal((await request('economy',{action:'village',username:'other'},session)).status,401)
 assert.deepEqual((await request('economy',{action:'village',username:name},session)).data.records.walker2,original)
})
test('client uploads old browser records, retries conflicts and restores from another device',async t=>{
 const handler=await accounts(':memory:'),secret=randomBytes(32).toString('hex')
 const local=new Map([['kx-village-v1','{"home1":{"event":"attack","visits":2}}']])
 t.mock.method(globalThis,'fetch',async(url,opts)=>handler({headers:{'content-type':'application/json'}},{},'economy',JSON.parse(opts.body),null,(_,status,data)=>Response.json(data,{status})))
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)}})
 t.after(()=>{delete globalThis.localStorage})
 const device=()=>villageSync({name:null,prefix:''},secret)
 const a=device();assert.ok(await a.flush())
 local.clear()
 const b=device();assert.ok(await b.flush())
 assert.equal(b.records.home1.event,'attack')
 a.records.home2={visits:5};assert.ok(await a.flush())
 b.records.home3={visits:9};assert.ok(await b.flush())
 local.clear()
 const c=device();assert.ok(await c.flush())
 assert.equal(c.records.home2.visits,5);assert.equal(c.records.home3.visits,9)
})
test('needs change priorities and hostile events reduce trust',()=>{
 const tea={x:3,z:0},p={mesh:{visible:true,position:{x:0,z:0}},profile:{id:'walker7',home:{x:10,z:10}}}
 const m={hunger:80,fatigue:3,lonely:0}
 assert.equal(decide(p,m,12,1000,[p],[tea]),'eat')
 assert.equal(p.destination,tea)
 p.task={type:'meal',target:{x:1,z:0}}
 decide(p,m,12,21000,[p],[tea])
 assert.equal(m.hunger,20)
 remember(m,'attack',22000);assert.equal(m.trust,10)
 assert.equal(decide(p,m,23,4000000,[p],[tea]),'home')
 assert.equal(m.fatigue,0)
})

test('walker takes a detour instead of the closer dead end',()=>{
 const edge=(a,b,x,y)=>({e:{a,b,len:Math.abs(x-y)},S:[{x,z:0,s:0},{x:y,z:0,s:Math.abs(x-y)}]})
 const dead=edge(0,1,0,6),detour=edge(0,2,0,-2),finish=edge(2,3,-2,10)
 assert.equal(pavementRoute([dead,detour,finish])(0,[dead,detour],{x:10,z:0}),detour)
})
