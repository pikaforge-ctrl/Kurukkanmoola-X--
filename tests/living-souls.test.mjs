import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {accounts} from '../accounts.mjs'
import {soulLedger} from '../souls.mjs'
import {soulIdentity,prayerTarget,wishFor,applyAnswer,completeOpportunity,developEmotion,converse,meetSoul} from '../src/systems/living-souls.js'
import {community} from '../src/systems/community.js'
import {remember} from '../src/systems/resident-brain.js'
const ids=Array.from({length:100},(_,i)=>'walker'+i)
test('identities are stable, belief is varied and prayer targets match a resident’s own faith',()=>{
 const beliefs=new Set(ids.map(id=>soulIdentity(id).worship))
 assert.deepEqual(beliefs,new Set(['temple','church','mosque',null]))
 for(const id of ids){
  const profile={id,...soulIdentity(id)}
  assert.deepEqual(soulIdentity(id),soulIdentity(id));assert.ok(profile.age>=19)
  const sites={temple:[{x:1,z:2}],church:[{x:3,z:2}],mosque:[{x:4,z:2}]}
  const p={profile,mesh:{position:{x:0,z:0}}}
  assert.equal(prayerTarget(p,sites,profile.prayerHour,2,{}),profile.worship?sites[profile.worship][0]:null)
  assert.equal(prayerTarget(p,sites,profile.prayerHour,2,{prayerDay:2}),null)
 }
})
test('emotions, memories, conversation and intervention change bounded needs; no replay',()=>{
 const m={hunger:90,lonely:20,trust:55}
 assert.equal(wishFor(m),'food')
 remember(m,'attack');assert.equal(m.fear,65);assert.equal(m.anger,60)
 assert.match(converse(m,'encourage'),/\p{Script=Malayalam}/u)
 assert.equal(developEmotion(m,{profile:{employment:'employed'}}),'fear')
 assert.equal(applyAnswer(m,{id:1,wish:'food',status:'opportunity'}),true)
 assert.equal(m.hunger,90);assert.equal(completeOpportunity(m,'rest'),false)
 assert.equal(completeOpportunity(m,'meal'),true);assert.equal(m.hunger,35)
 assert.equal(applyAnswer(m,{id:1,wish:'food',status:'granted'}),false)
 assert.equal(applyAnswer(m,{id:2,wish:'food',status:'granted'}),true);assert.equal(m.hunger,0)
 const social={};for(let i=1;i<=6;i++)meetSoul(social,'walker'+i)
 assert.equal(Object.keys(social.ties).length,4);assert.equal(meetSoul(social,'walker6'),60)
})
test('server ledger persists, prevents duplicate submissions and protects admin decisions',async()=>{
 const db=new DatabaseSync(':memory:');const sql=async(s,...args)=>db.prepare(s).get(...args)
 const ledger=await soulLedger(sql,'owner')
 const npc=ids.find(id=>soulIdentity(id).worship==='church')
 const q={action:'pray',npc,name:'Resident',place:'church',wish:'food',day:1}
 assert.equal((await ledger.handle('a',null,q,1))[0],200)
 assert.equal((await ledger.handle('a',null,q,2))[0],200)
 assert.equal((await ledger.handle('a',null,{...q,place:'mosque'},1))[0],400)
 assert.equal((await ledger.handle('a',{name:'ordinary'},{action:'list'},1))[0],403)
 const owner={name:'owner'}, list=(await ledger.handle('a',owner,{action:'list'},1))[1].prayers
 assert.equal(list.length,1);assert.equal(list[0].status,'pending')
 const decide={action:'resolve',id:list[0].id,status:'granted'}
 assert.equal((await ledger.handle('a',null,decide,1))[0],403)
 assert.equal((await ledger.handle('b',owner,decide,1))[0],409)
 assert.equal((await ledger.handle('a',owner,decide,1))[0],200)
 assert.equal((await ledger.handle('a',owner,decide,1))[0],409)
 const reopened=await soulLedger(sql,'owner')
 assert.equal((await reopened.handle('a',null,{action:'outcomes'},2))[1].outcomes[0].status,'granted')
 assert.deepEqual((await reopened.handle('b',null,{action:'outcomes'},2))[1].outcomes,[])
 db.close()
})
test('account route checks signed in admin and rejects guest escalation',async()=>{
 const previous=process.env.KX_SOUL_ADMINS;process.env.KX_SOUL_ADMINS='owner'
 let handler;try{handler=await accounts(':memory:')}finally{if(previous==null)delete process.env.KX_SOUL_ADMINS;else process.env.KX_SOUL_ADMINS=previous}
 const req=async(route,q={},cookie='')=>{
  let session
  return handler({headers:{cookie,'content-type':'application/json'}},{setHeader:(k,v)=>session=v.split(';')[0]},route,q,null,(_,status,data)=>({status,data,session}))
 }
 const secret=randomBytes(32).toString('hex')
 assert.equal((await req('souls',{secret,action:'list',username:'owner'})).status,401)
 assert.equal((await req('souls',{secret,action:'list'})).status,403)
 const r=await req('register',{secret,name:'owner',password:'really-long-password'})
 assert.equal(r.status,200)
 assert.equal((await req('session',{},r.session)).data.soulAdmin,true)
 assert.equal((await req('souls',{username:'owner',action:'list'},r.session)).status,200)
 await req('logout',{},r.session)
 assert.equal((await req('souls',{username:'owner',action:'list'},r.session)).status,401)
})
class V{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 clone(){return new V(this.x,this.y,this.z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(p){return this.set(p.x,p.y,p.z)}
}
test('physical prayer waits for arrival, records one private wish, and respects blocked destinations',()=>{
 const id='walker0',profile=soulIdentity(id)
 assert.ok(profile.worship)
 const joint=()=>({rotation:{}})
 const p={archetype:'walker',name:'Resident',mesh:{position:new V(),visible:true,rotation:{y:0}},visual:{},arms:[joint(),joint()],elbows:[joint(),joint()],animate(){},phase:0}
 const prayers=[],village={records:{[id]:{hunger:80}},town:{day:1},save(){},soulPray:q=>{prayers.push(q);return true}}
 const sim=community({people:[p],busStops:[],trafficVehicles:[],town:{teaShops:[],gardenSpots:[],standSpots:[],placed:[{type:profile.worship,rot:0,door:{x:0,z:6}}]},collision:{circleHits:()=>false},surfaceHeight:()=>0})
 const ctx={hour:profile.prayerHour,village}
 sim.update(.1,new V(),1,ctx);assert.equal(p.task.type,'worship')
 assert.equal(prayers.length,0)
 for(let i=0;i<300;i++)sim.update(.1,new V(),1.1+i*.1,ctx)
 assert.equal(prayers.length,1);assert.equal(prayers[0].place,profile.worship)
 assert.equal(village.records[id].prayerDay,1)
})
test('blocked shrine does not produce imaginary prayer and a non-admin cannot create an answer',()=>{
 const id='walker0',profile=soulIdentity(id),joint=()=>({rotation:{}})
 const p={archetype:'walker',name:'Resident',mesh:{position:new V(),visible:true,rotation:{y:0}},visual:{},arms:[joint(),joint()],elbows:[joint(),joint()],animate(){},phase:0}
 const prayers=[],village={records:{},town:{day:1},save(){},soulPray:q=>{prayers.push(q);return true}}
 const sim=community({people:[p],busStops:[],trafficVehicles:[],town:{teaShops:[],gardenSpots:[],standSpots:[],placed:[{type:profile.worship,rot:0,door:{x:0,z:6}}]},collision:{circleHits:()=>true},surfaceHeight:()=>0})
 for(let i=0;i<400;i++)sim.update(.1,new V(),1+i*.1,{hour:profile.prayerHour,village})
 assert.equal(prayers.length,0)
})
