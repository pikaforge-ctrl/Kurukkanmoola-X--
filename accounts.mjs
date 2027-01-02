import {soulLedger} from './souls.mjs'
import {startVillage} from './src/systems/village-clock.js'
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {DatabaseSync} from 'node:sqlite'

const hash=value=>createHash('sha256').update(value).digest('hex')
const derive=promisify(scrypt)
const ttl=30*86400
const cookie='__Host-kx'
const bytes=()=>randomBytes(32).toString('hex')

export async function accounts(path){
  let sql
  if(process.env.LIBSQL_URL){
    const {createClient}=await import('@libsql/client/web')
    const client=createClient({url:process.env.LIBSQL_URL.replace(/^libsql:/i,'https:'),authToken:process.env.LIBSQL_AUTH_TOKEN})
    sql=async(sql,...args)=>(await client.execute({sql,args})).rows[0]
  }else{
    const db=new DatabaseSync(path)
    sql=async(s,...args)=>db.prepare(s).get(...args)
  }
  await sql('CREATE TABLE IF NOT EXISTS kx_users(name TEXT PRIMARY KEY,account TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,digest TEXT NOT NULL)')
  await sql('CREATE TABLE IF NOT EXISTS kx_sessions(id TEXT PRIMARY KEY,name TEXT NOT NULL,expires INTEGER NOT NULL)')
  await sql('CREATE INDEX IF NOT EXISTS kx_expiry ON kx_sessions(expires)')
  await sql('CREATE TABLE IF NOT EXISTS kx_village(account TEXT PRIMARY KEY,revision INTEGER NOT NULL,data TEXT NOT NULL)')
  async function village(account,q,res,json){
    const row=await sql('SELECT revision,data FROM kx_village WHERE account=?',account)
    const revision=row?.revision||0, records=JSON.parse(row?.data||'{}')
    if(q.revision!==revision||!q.changes)return json(res,200,{revision,records})
    const entries=Object.entries(q.changes)
    const invalid=()=>json(res,400,{error:'Invalid village save.'})
    if(!entries.length||entries.length>64)return invalid()
    for(const [id,m] of entries){
      if(!/^(home|walker|crosser|waiter|sitter|stander|landmark)[0-9]{1,3}$/.test(id)||!m||typeof m!=='object'||Array.isArray(m))return invalid()
      const next={}
      for(const [field,value] of Object.entries(m)){
        if(field==='ties'&&value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length<=4&&Object.entries(value).every(([id,score])=>/^(home|walker|crosser|waiter|sitter|stander|landmark)[0-9]{1,3}$/.test(id)&&Number.isInteger(score)&&score>=0&&score<=100))next[field]=value
        else if(field==='event'&&['near','attack','crash'].includes(value)||
           field==='opportunity'&&['','food','rest','company','courage','hope'].includes(value)||
           field==='rumour'&&['the close call','the fight','the crash'].includes(value)||
           ['visits','updated','eventAt','met','simAt','prayerDay','answerId','socialAt','topicAt','answerAt'].includes(field)&&Number.isSafeInteger(value)&&value>=0&&value<=Date.now()+60000||
           ['hunger','fatigue','lonely','trust','happiness','sadness','anger','fear','hope','bond'].includes(field)&&Number.isInteger(value)&&value>=0&&value<=100)next[field]=value
        else return invalid()
      }
      records[id]=next
    }
    const data=JSON.stringify(records)
    if(Object.keys(records).length>256||data.length>80000)return invalid()
    const result=revision
      ?await sql('UPDATE kx_village SET revision=revision+1,data=? WHERE account=? AND revision=? RETURNING revision',data,account,revision)
      :await sql('INSERT OR IGNORE INTO kx_village VALUES(?,1,?) RETURNING revision',account,data)
    if(!result)return json(res,409,{retry:true})
    return json(res,200,{revision:result.revision,saved:true})
  }
  const town=await startVillage(sql)
  const souls=await soulLedger(sql)
  const attempts=new Map()
  let busy=0
  return async function handle(req,res,route,q,bank,json){
    const reply=(code,error)=>json(res,code,{error})
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'') ||
       (req.headers.origin && req.headers.origin.split('//')[1]!==req.headers.host) ||
       (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site'])))return reply(403,'Use the game website.')
    const token=req.headers.cookie?.match(/(?:^|; *)__Host-kx=([a-f0-9]{64})(?:;|$)/)?.[1]
    const set=(value,age)=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age)
    const now=Date.now()
    if(route==='logout'){
      if(token)await sql('DELETE FROM kx_sessions WHERE id=?',hash(token))
      set('',0)
      return json(res,200,{ok:true})
    }
    const user=token && await sql('SELECT name,account FROM kx_sessions JOIN kx_users USING(name) WHERE id=? AND expires>?',hash(token),now)
    if(route==='session')return json(res,200,{name:user?.name||null,town:town.current(),soulAdmin:souls.admin(user)})
    const guest=typeof q.secret==='string' && /^[a-f0-9]{64}$/.test(q.secret) && hash(q.secret)
    if(route==='souls'){
      if(user?q.username!==user.name:q.username||!guest||await sql('SELECT 1 FROM kx_users WHERE account=?',guest))return reply(401,'Reload to switch accounts.')
      const [code,data]=await souls.handle(user?.account||guest,user,q,town.current().day)
      return json(res,code,data)
    }
    if(route==='economy'){
      // Never take an account ID from the JSON payload. Bind each tab to its original identity.
      if(user){
        if(q.username!==user.name)return reply(401,'Reload to switch accounts.')
        if(q.action==='village')return village(user.account,q,res,json)
        q.initial=0
        return json(res,200,await bank(q,user.account))
      }
      if(q.username || !guest || await sql('SELECT 1 FROM kx_users WHERE account=?',guest))return reply(401,'Sign in again.')
      if(q.action==='village')return village(guest,q,res,json)
      return json(res,200,await bank(q))
    }
    if(user)return reply(409,'Sign out first.')
    const name=typeof q.name==='string'?q.name.trim().toLowerCase():''
    if(!/^[a-z0-9_]{3,24}$/.test(name)||typeof q.password!=='string'||q.password.length<12||q.password.length>128)
      return reply(400,'Use a valid username and a password of 12–128 characters.')
    for(const [key,item] of attempts)if(item.until<=now)attempts.delete(key)
    const count=attempts.get(name)||{until:now+60000,n:0}
    attempts.set(name,count)
    if(++count.n>8||busy>=2||attempts.size>1000)return reply(429,'Please retry in a minute.')
    busy++
    try{
      const register=route==='register'
      const record=await sql('SELECT salt,digest FROM kx_users WHERE name=?',name)
      const salt=register?bytes():record?.salt||bytes()
      const digest=await derive(q.password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
      if(register){
        if(!guest)return reply(400,'Open the game first.')
        const created=await sql('INSERT OR IGNORE INTO kx_users VALUES(?,?,?,?) RETURNING name',name,guest,salt,digest.toString('hex'))
        if(!created)return reply(409,'Username or guest save already registered. Try signing in.')
      }else if(!record||!timingSafeEqual(digest,Buffer.from(record.digest,'hex')))return reply(401,'Incorrect username or password.')
      const value=bytes()
      await sql('DELETE FROM kx_sessions WHERE expires<=?',now)
      await sql('INSERT INTO kx_sessions VALUES(?,?,?)',hash(value),name,now+ttl*1000)
      set(value,ttl)
      return json(res,200,{name})
    }finally{busy--}
  }
}

