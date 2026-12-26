import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {simulate,startVillage} from '../src/systems/village-clock.js'

test('empty server runs independently and recovers missed days without double counting',async()=>{
 const db=new DatabaseSync(':memory:')
 const sql=async(s,...args)=>db.prepare(s).get(...args)
 let now=1800000000000,callback
 const start=()=>startVillage(sql,()=>now,fn=>{callback=fn;return {}})
 const a=await start(),first=a.current()
 now+=90000
 await callback()
 const snapshot=await sql('SELECT tick,state FROM kx_town')
 assert.equal(snapshot.tick,first.tick+3)
 assert.notDeepEqual(JSON.parse(snapshot.state).people,first.people)
 const b=await start()
 assert.deepEqual(a.current(),b.current())
 now+=6000000*20+30000
 const c=await start()
 assert.equal(c.current().day,first.day+20)
 assert.deepEqual(c.current().people,simulate(null,c.current().tick).people)
 await a.pulse()
 assert.equal((await sql('SELECT tick FROM kx_town')).tick,c.current().tick)
 db.close()
})
test('residents sleep, work, eat and socialise before players connect',()=>{
 let s=simulate(null,0)
 assert.ok(s.people.every(p=>p.goal==='sleep'))
 for(let i=1;i<199;i++)s=simulate(s,i)
 assert.deepEqual(s,simulate(null,198))
 assert.ok(s.people.every(p=>p.meals&&p.worked&&p.visits))
})
