import {DatabaseSync} from 'node:sqlite'
import {economy,schema} from './economy.mjs'

export async function openBank(local,env=process.env){
  const {LIBSQL_URL:url,LIBSQL_AUTH_TOKEN:authToken}=env
  if(!url && !authToken && !import.meta.url.startsWith('file:///var/task/') && !env.RENDER && env.NODE_ENV!=='production')return local()
  if(!authToken || !/^(libsql|https):\/\/[a-z0-9.-]+(:443)?\/?$/i.test(url))
    throw Error('Set LIBSQL_URL (host only) and LIBSQL_AUTH_TOKEN in server secrets')
  const {createClient}=await import('@libsql/client/web')
  return persistentBank(createClient({url:url.replace(/^libsql:/i,'https:'),authToken}))
}

const tables=['partners','cars','district','wallets','deeds','receipts','rewards','resale']
export async function persistentBank(client){
  await client.batch([...schema,
    'CREATE TABLE IF NOT EXISTS kx_revision(id INTEGER PRIMARY KEY, version INTEGER NOT NULL)',
    'INSERT OR IGNORE INTO kx_revision VALUES(1,0)'
  ],'write')

  // Run synchronous game rules against a private copy of one consistent snapshot.
  // Only replay the transaction's writes if no other deployment committed first.
  const writes=[]
  let db,bank,version
  async function restore(){
    const [head,...data]=await client.batch(['SELECT version FROM kx_revision WHERE id=1',
      ...tables.map(name=>'SELECT * FROM '+name)],'read')
    db=new DatabaseSync(':memory:')
    const next=economy(db,Date.now,writes)
    for(const [i,{columns,rows}] of data.entries()){
      const insert=db.prepare('INSERT INTO '+tables[i]+' VALUES('+columns.map(()=>'?').join(',')+')')
      for(const row of rows)insert.run(...columns.map(c=>row[c]))
    }
    version=head.rows[0].version
    bank=next
  }
  await restore()
  async function save(request,account){
    try{
      if(!bank)await restore()
      writes.length=0
      const result=bank(request,account)
      if(writes.length){
        // A stale version violates NOT NULL and rolls back the whole batch.
        await client.batch([{
          sql:'UPDATE kx_revision SET version=CASE WHEN version=? THEN version+1 END WHERE id=1',
          args:[version]
        },...writes],'write')
        version++
      }
      return result
    }catch(error){
      // Commit outcome may be unknown after a lost connection.
      bank=null
      db?.close()
      db=null
      throw error
    }
  }
  let tail=Promise.resolve()
  return (request,account)=>{
    const result=tail.then(()=>save(request,account))
    tail=result.catch(()=>{})
    return result
  }
}
