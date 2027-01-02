import {wishes,worshipPlaces,soulIdentity} from './src/systems/living-souls.js'
const validId=id=>typeof id==='string'&&/^(home|walker|crosser|waiter|sitter|stander|landmark)[0-9]{1,3}$/.test(id)
export async function soulLedger(sql,adminNames=process.env.KX_SOUL_ADMINS||''){
 const admins=new Set(adminNames.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))
 await sql('CREATE TABLE IF NOT EXISTS kx_prayers(id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT NOT NULL, npc TEXT NOT NULL, name TEXT NOT NULL, place TEXT NOT NULL, wish TEXT NOT NULL, day INTEGER NOT NULL, status TEXT NOT NULL DEFAULT \'pending\', UNIQUE(account,npc,day))')
 await sql("CREATE UNIQUE INDEX IF NOT EXISTS kx_one_pending_prayer ON kx_prayers(account,npc) WHERE status='pending'")
 const admin=user=>!!user&&admins.has(user.name)
 async function handle(account,user,q,day){
  if(!account)return [401,{error:'Sign in or start a guest game.'}]
  if(q.action==='pray'){
   const {npc,name,place,wish}=q
   const visitDay=q.day??day
   if(!Number.isSafeInteger(visitDay)||visitDay<1||visitDay>day)return [400,{error:'Invalid prayer day.'}]
   if(!validId(npc)||typeof name!=='string'||name.length<1||name.length>100||!worshipPlaces.includes(place)||soulIdentity(npc).worship!==place||!Object.hasOwn(wishes,wish))return [400,{error:'Invalid prayer.'}]
   await sql('INSERT OR IGNORE INTO kx_prayers(account,npc,name,place,wish,day) VALUES(?,?,?,?,?,?)',account,npc,name,place,wish,visitDay)
   return [200,{ok:true}]
  }
  if(q.action==='outcomes'){
   const row=await sql("SELECT json_group_array(json_object('id',id,'npc',npc,'wish',wish,'status',status)) AS data FROM kx_prayers WHERE account=? AND id IN (SELECT max(id) FROM kx_prayers WHERE account=? AND status IN ('granted','opportunity') GROUP BY npc)",account,account)
   return [200,{outcomes:JSON.parse(row.data)}]
  }
  if(!admin(user))return [403,{error:'Administrator access required.'}]
  if(q.action==='list'){
   const row=await sql("SELECT json_group_array(json_object('id',id,'npc',npc,'name',name,'place',place,'wish',wish,'day',day,'status',status)) AS data FROM (SELECT * FROM kx_prayers WHERE account=? ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,id DESC LIMIT 500)",account)
   return [200,{prayers:JSON.parse(row.data)}]
  }
  if(q.action==='resolve'){
   if(!Number.isSafeInteger(q.id)||!['granted','opportunity'].includes(q.status))return [400,{error:'Invalid decision.'}]
   const row=await sql("UPDATE kx_prayers SET status=? WHERE id=? AND account=? AND status='pending' RETURNING id",q.status,q.id,account)
   return row?[200,{ok:true}]:[409,{error:'Prayer already answered or unavailable.'}]
  }
  return [400,{error:'Unknown action.'}]
 }
 return {admin,handle}
}
