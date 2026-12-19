import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {types,goods,plan} from './src/catalog.js'
const plots=JSON.parse(readFileSync(new URL('./plots.json',import.meta.url)))
const prices=new Map(),stores=[]
for(const [type,loc] of plots){
 if(!types[type])continue
 const [name,price]=types[type],key=name+' '+loc
 prices.set(key,name==='House'?plan(loc).price:price)
 if(type==='shopHouse')prices.set('Apartment '+loc,260000)
 if(type==='supermarket')stores.push(key)
}
for(let i=1;i<=16;i++)prices.set('Land '+(i*50)+', -600',100000+i*5000)
const starters=[...prices.keys()].filter(k=>k.startsWith('House ')&&prices.get(k)===297000)
export function economy(path,now=Date.now){
 const db=new DatabaseSync(path)
 db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS wallets(account TEXT PRIMARY KEY,balance INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS deeds(property TEXT PRIMARY KEY,owner TEXT NOT NULL,sales INTEGER DEFAULT 0,wages INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS receipts(account TEXT,nonce TEXT,PRIMARY KEY(account,nonce));`)
 db.exec('CREATE TABLE IF NOT EXISTS rewards(account TEXT PRIMARY KEY,property TEXT); CREATE TABLE IF NOT EXISTS resale(property TEXT PRIMARY KEY)')
 const shifts=new Map(),agents=new Map(),brokers=new Map(),passes=new Map()
 const live=id=>agents.has(id)&&now()-agents.get(id).last<20000
 const broker=k=>live(brokers.get(k))?brokers.get(k):null
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const get=(sql,...args)=>db.prepare(sql).get(...args)
 return function transact(q){
  if(typeof q.secret!=='string'||!/^[a-f0-9]{64}$/.test(q.secret))return {error:'Invalid account'}
  const me=createHash('sha256').update(q.secret).digest('hex')
  const {action,store,key,cart,nonce}=q,market=stores[store]
  const balance=()=>get('SELECT balance FROM wallets WHERE account=?',me).balance
  const add=(id,n)=>run('UPDATE wallets SET balance=balance+? WHERE account=?',n,id)
  let resultGift
  const ownerOf=k=>get('SELECT owner FROM deeds WHERE property=?',k)?.owner
  const listed=k=>prices.has(k)&&(!ownerOf(k)||!!get('SELECT property FROM resale WHERE property=?',k))
  const access=k=>k?.startsWith('House ')&&prices.has(k)&&(ownerOf(k)===me||listed(k)&&(live(me)||passes.get(k)?.get(me)>now()&&!!broker(k)&&agents.get(broker(k)).inside===k))
  function apply(){
   if(action==='sync'){
    if(q.firstDone&&!get('SELECT account FROM rewards WHERE account=?',me)){
     const free=starters.find(k=>!get('SELECT owner FROM deeds WHERE property=?',k)&&!broker(k))
     if(free){
      run('INSERT INTO rewards VALUES(?,?)',me,free)
      run('INSERT INTO deeds(property,owner) VALUES(?,?)',free,me)
      resultGift=free
     }
    }
    return
   }
   if(typeof nonce!=='string'||nonce.length>100)return 'Missing receipt'
   if(!run('INSERT OR IGNORE INTO receipts VALUES(?,?)',me,nonce).changes)return 'Already processed'
   if(action==='agent'){
    if(shifts.has(me))return 'Finish your market shift'
    agents.set(me,{last:now(),time:0});return
   }
   if(action==='leave'){
    agents.delete(me)
    for(const [k,a] of brokers)if(a===me){brokers.delete(k);passes.delete(k)}
    return
   }
   if(action==='enter')return typeof key==='string'&&access(key)?undefined:'Private home • ask the listing agent'
   if(action==='list'||action==='cancel'){
    if(ownerOf(key)!==me)return 'Owner only'
    if(action==='list')run('INSERT OR IGNORE INTO resale VALUES(?)',key)
    else {run('DELETE FROM resale WHERE property=?',key);brokers.delete(key);passes.delete(key)}
    return
   }
   if(action==='represent'){
    if(!live(me)||!listed(key)||ownerOf(key)===me||broker(key))return 'Listing unavailable'
    brokers.set(key,me);passes.delete(key);return
   }
   if(action==='invite'){
    if(q.inside!==key||broker(key)!==me||!listed(key)||!key.startsWith('House '))return 'Agent only'
    const guest=get('SELECT account FROM wallets WHERE substr(account,1,10)=?',q.code)?.account
    if(!guest)return 'Unknown visitor ID'
    if(!passes.has(key))passes.set(key,new Map())
    passes.get(key).set(guest,now()+300000);return
   }
   if(action==='buy'){
    if(!prices.has(key))return 'Unknown property'
    const seller=ownerOf(key),a=broker(key)
    if(!listed(key)||seller===me)return 'Already sold'
    if(seller&&!a)return 'Needs a player agent'
    if(a===me)return 'Release this listing by ending your shift first'
    if(balance()<prices.get(key))return 'Insufficient funds'
    const fee=prices.get(key)*45/100
    if(a)add(a,fee)
    if(seller)add(seller,prices.get(key)-fee)
    run('DELETE FROM resale WHERE property=?',key)
    brokers.delete(key);passes.delete(key)
    run('INSERT OR REPLACE INTO deeds(property,owner) VALUES(?,?)',key,me)
    add(me,-prices.get(key));return
   }
   if(action==='legacy'){
    if(!Number.isSafeInteger(q.amount)||q.amount>320||q.amount< -1000000)return 'Invalid amount'
    if(q.amount<0&&balance() < -q.amount)return 'Insufficient funds'
    add(me,q.amount);return
   }
   if(!Number.isInteger(store)||!market)return 'Unknown market'
   const owner=get('SELECT owner FROM deeds WHERE property=?',market)?.owner
   function revenue(n){
    if(!owner)return
    add(owner,n);run('UPDATE deeds SET sales=sales+? WHERE property=?',n,market)
   }
   if(action==='checkout'){
    if(!Array.isArray(cart)||cart.length!==goods.length||!cart.every(n=>Number.isInteger(n)&&n>=0&&n<=99))return 'Invalid basket'
    const amount=cart.reduce((s,n,i)=>s+n*goods[i][1],0)
    if(!amount||balance()<amount)return 'Insufficient funds'
    add(me,-amount);revenue(amount);return
   }
   if(action==='start'){if(live(me))return 'End your agent shift first'
    if(!['Sales','Billing'].includes(q.role))return 'Invalid role'
    shifts.set(me,{store,start:now(),role:q.role,hours:0});return
   }
   const shift=shifts.get(me)
   if(!shift||shift.store!==store)return 'Clock in again'
   if(action==='stop'){shifts.delete(me);return}
   if(action==='npc'){
    if(shift.role!=='Billing'||!Number.isInteger(q.item)||!goods[q.item])return 'Billing staff only'
    revenue(goods[q.item][1]+goods[(q.item+5)%goods.length][1]);return
   }
   if(action==='wage'){
    if(now()-shift.start+500<(shift.hours+1)*250000)return 'Hour not completed'
    if(owner){
     add(owner,-50);run('UPDATE deeds SET wages=wages+50 WHERE property=?',market)
    }
    add(me,50)
    if(++shift.hours%8===0)shift.role=shift.role==='Billing'?'Sales':'Billing'
    return
   }
   return 'Unknown action'
  }
  db.exec('BEGIN IMMEDIATE')
  try{
   const initial=process.env.KX_IMPORT_WALLET!=='0'&&Number.isSafeInteger(q.initial)&&q.initial>=0&&q.initial<=1000000000?q.initial:0
   run('INSERT OR IGNORE INTO wallets VALUES(?,?)',me,initial)
   if(live(me)){
    const a=agents.get(me),t=now()
    a.inside=q.inside;a.time+=t-a.last;a.last=t
    if(a.time>=250000){a.time-=250000;add(me,40)}
   }
   const error=apply()
   const deeds=Object.fromEntries(db.prepare('SELECT * FROM deeds').all().map(r=>[r.property,r.owner===me?{sales:r.sales,wages:r.wages}:'sold']))
   const result={error,balance:balance(),deeds,gift:resultGift,agent:live(me),code:me.slice(0,10),
    resale:db.prepare('SELECT property FROM resale').all().map(r=>r.property),
    reps:Object.fromEntries([...brokers].filter(([k])=>broker(k)).map(([k,a])=>[k,a===me?'You':'Agent'])),
    allowed:typeof q.inside==='string'?!!access(q.inside):true}
   db.exec('COMMIT');return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
