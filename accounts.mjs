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
    if(route==='session')return json(res,200,{name:user?.name||null})
    const guest=typeof q.secret==='string' && /^[a-f0-9]{64}$/.test(q.secret) && hash(q.secret)
    if(route==='economy'){
      // Never take an account ID from the JSON payload. Bind each tab to its original identity.
      if(user){
        if(q.username!==user.name)return reply(401,'Reload to switch accounts.')
        q.initial=0
        return json(res,200,await bank(q,user.account))
      }
      if(q.username || !guest || await sql('SELECT 1 FROM kx_users WHERE account=?',guest))return reply(401,'Sign in again.')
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
