import test from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@libsql/client'
import {persistentBank,openBank} from '../storage.mjs'
import {mkdtempSync,rmSync} from 'node:fs'

import {join} from 'node:path'


test('durable saves survive reopening, replay and overlapping servers',async t=>{
 const dir=mkdtempSync('kx-test-')
 const connect=()=>createClient({url:'file:'+join(dir,'test.db').replaceAll('\\','/')})
 let db=connect()
 t.after(()=>{db.close();try{rmSync(dir,{recursive:true,force:true})}catch(e){if(e.code!=='EPERM')throw e}})
 const a=await persistentBank(db)
 const q={secret:'a'.repeat(64),initial:1000,action:'sync'}
 const progress={completed:['intro'],missions:{},visited:['Town']}
 await a({...q,progress})
 const loan={...q,action:'district',op:'loan',nonce:'one'}
 await Promise.all([a(loan),a({...q,action:'legacy',amount:30,nonce:'two'})])
 db.close()
 db=connect()
 const b=await persistentBank(db)
 const c=await persistentBank(db)
 const r=await b(loan)
 assert.equal(r.error,'Already processed')
 assert.equal(r.balance,1530)
 assert.equal(r.life.debt,550)
 assert.deepEqual(r.life.progress,progress)
 await assert.rejects(c({...q,action:'legacy',amount:10,nonce:'three'}))
 assert.equal((await c(q)).balance,1530)
 assert.equal((await c({...q,secret:'b'.repeat(64)})).balance,1000)
})
test('production refuses ephemeral fallback',async()=>{
 await assert.rejects(openBank(()=>null,{RENDER:'true'}))
})


