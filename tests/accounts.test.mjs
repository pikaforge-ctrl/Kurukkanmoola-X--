import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {accounts} from '../accounts.mjs'
import {economy} from '../economy.mjs'

test('registration links guest progress, fresh session restores and logout revokes',async()=>{
 const handler=await accounts(':memory:'),bank=economy(':memory:')
 const request=async(route,q={},cookie='')=>{
   let session
   return handler({headers:{cookie,'content-type':'application/json'}},{setHeader:(k,v)=>session=v.split(';')[0]},route,q,bank,(_,status,data)=>({status,data,session}))
 }
 const secret=randomBytes(32).toString('hex')
 const credentials={name:'test_user',password:randomBytes(18).toString('hex')}
 const guest={secret,action:'sync',initial:123,progress:{completed:['first'],missions:{},visited:['Town']}}
 const original=await request('economy',guest)
 assert.equal(original.status,200)
 const registered=await request('register',{secret,...credentials})
 assert.equal(registered.status,200)
 assert.equal((await request('economy',guest)).status,401)
 assert.equal((await request('register',{...credentials,secret:'b'.repeat(64)})).status,409)
 assert.equal((await request('login',{...credentials,password:'incorrect1234'})).status,401)
 const {session}=await request('login',credentials)
 assert.ok(session && session!==registered.session)
 const restore=await request('economy',{username:credentials.name,action:'sync'},session)
 assert.equal(restore.data.balance,123)
 assert.deepEqual(restore.data.life.progress,guest.progress)
 assert.equal(restore.data.code,original.data.code)
 assert.equal((await request('economy',{username:'someone_else'},session)).status,401)
 await request('logout',{},session)
 assert.equal((await request('session',{},session)).data.name,null)
 assert.equal((await request('economy',{username:credentials.name,action:'sync'},session)).status,401)
})
