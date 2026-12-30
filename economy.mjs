import {missions} from './src/missions.js'
import {multiplayer} from './multiplayer.mjs'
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
export const schema = [
  "CREATE TABLE IF NOT EXISTS partners(property TEXT PRIMARY KEY,member TEXT NOT NULL,accepted INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS cars(id TEXT PRIMARY KEY,model TEXT NOT NULL,owner TEXT NOT NULL,price INTEGER NOT NULL,buyer TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS district(account TEXT PRIMARY KEY,data TEXT)",
  "CREATE TABLE IF NOT EXISTS wallets(account TEXT PRIMARY KEY,balance INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS deeds(property TEXT PRIMARY KEY,owner TEXT NOT NULL,sales INTEGER DEFAULT 0,wages INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS receipts(account TEXT,nonce TEXT,PRIMARY KEY(account,nonce))",
  "CREATE TABLE IF NOT EXISTS rewards(account TEXT PRIMARY KEY,property TEXT)",
  "CREATE TABLE IF NOT EXISTS resale(property TEXT PRIMARY KEY)"
]

export function economy(path,now=Date.now,journal=null){
 const db=path instanceof DatabaseSync ? path : new DatabaseSync(path)
 db.exec('PRAGMA busy_timeout=5000')
 for(const sql of schema)db.exec(sql)
 const channel=multiplayer(now)
 const shifts=new Map(),agents=new Map(),brokers=new Map(),passes=new Map()
 const live=id=>agents.has(id)&&now()-agents.get(id).last<20000
 const broker=k=>live(brokers.get(k))?brokers.get(k):null
 const run=(sql,...args)=>{journal?.push({sql,args});return db.prepare(sql).run(...args)}
 const get=(sql,...args)=>db.prepare(sql).get(...args)
 return function transact(q,account){
  if(!account && (typeof q.secret!=='string'||!/^[a-f0-9]{64}$/.test(q.secret)))return {error:'Invalid account'}
  const me=account||createHash('sha256').update(q.secret).digest('hex')
  const {action,store,key,cart,nonce}=q,market=stores[store]
  const balance=()=>get('SELECT balance FROM wallets WHERE account=?',me).balance
  const add=(id,n)=>run('UPDATE wallets SET balance=balance+? WHERE account=?',n,id)
  let resultGift
  const ownerOf=k=>get('SELECT owner FROM deeds WHERE property=?',k)?.owner
  const mp=channel({q,me,run,get,all:(sql,...args)=>db.prepare(sql).all(...args),balance,add,ownerOf})
  const listed=k=>prices.has(k)&&(!ownerOf(k)||!!get('SELECT property FROM resale WHERE property=?',k))
  const access=k=>k?.startsWith('House ')&&prices.has(k)&&(ownerOf(k)===me||mp.partner(k)===me||listed(k)&&(live(me)||passes.get(k)?.get(me)>now()&&!!broker(k)&&agents.get(broker(k)).inside===k))
  const life=JSON.parse(get('SELECT data FROM district WHERE account=?',me)?.data||'null')||{cash:0,debt:0,due:0,shops:[0,0],day:1,ms:0,last:0,rank:0,fine:0}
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
   if(action==='multi')return mp.action()
   if(action==='district'){
    const {op,i}=q
    const pay=(n,f)=>{if(balance()<n)return 'Insufficient funds';add(me,-n);f()}
    if(op==='fit'&&typeof q.model==='string'&&/^[a-z0-9_-]{1,32}$/i.test(q.model)&&Number.isInteger(i)&&i>=0&&i<5){
     const garage=life.garage??={}
     const id='vehicle-'+q.model
     if(garage[id]?.includes(i))return 'Already installed'
     return pay(25,()=>{(garage[id]??=[]).push(i)})
    }
    if(op==='loan'&&!life.debt){life.debt=550;add(me,500);return}
    if(op==='emi'&&life.debt)return pay(110,()=>{life.debt-=110;life.due=Math.max(0,life.due-110)})
    if(op==='withdraw')return pay(50,()=>life.cash+=50)
    if(op==='deposit'&&life.cash>=50){life.cash-=50;add(me,50);return}
    if(op==='ticket'){life.fine+=60;return}
    if(op==='fine'&&life.fine)return pay(life.fine,()=>life.fine=0)
    if(op==='patrol'&&!life.fine){add(me,Math.min(300,120+life.rank*20));life.rank++;return}
    if(op==='shop'&&(i===0||i===1)&&life.shops[i]<2)return pay(life.shops[i]?150:350,()=>life.shops[i]++)
    return 'Service unavailable'
   }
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
    run('DELETE FROM partners WHERE property=?',key)
    run('DELETE FROM resale WHERE property=?',key)
    brokers.delete(key);passes.delete(key)
    run('INSERT OR REPLACE INTO deeds(property,owner) VALUES(?,?)',key,me)
    add(me,-prices.get(key));return
   }
   if(action==='mission'){
    const mission=missions.find(m=>m.id===q.missionId)
    if(!mission)return 'Unknown mission'
    // A lost response may cause another claim with a fresh request nonce.
    life.paidMissions??=[]
    if(!life.paidMissions.includes(mission.id)&&!life.progress?.completed?.includes(mission.id)){
     add(me,mission.reward)
     life.paidMissions.push(mission.id)
    }
    return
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
    mp.split(market,owner,n);run('UPDATE deeds SET sales=sales+? WHERE property=?',n,market)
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
     mp.split(market,owner,-50);run('UPDATE deeds SET wages=wages+50 WHERE property=?',market)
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
   const progressConflict=!!(q.progress && life.progress && q.progressVersion!==life.progressVersion)
   // Keep browser progress separate from authoritative balances and deeds.
   if(action==='sync' && q.progress && typeof q.progress==='object' &&
      Array.isArray(q.progress.completed) && Array.isArray(q.progress.visited) &&
      q.progress.missions && typeof q.progress.missions==='object' &&
      (!life.progress || q.progressVersion===life.progressVersion)){
    life.progress=q.progress
    life.progressVersion=(life.progressVersion||0)+1
   }
   const stamp=now()
   if(life.last && stamp-life.last<15000)life.ms+=Math.max(0,stamp-life.last)
   life.last=stamp
   if(life.ms>=600000){
    life.ms-=600000;life.day++
    add(me,life.shops.reduce((a,b)=>a+[0,65,145][b],0))
    life.due=Math.min(life.debt,life.due+110)
    if(life.due&&balance()>=110){add(me,-110);life.due-=110;life.debt-=110}
   }
   const error=apply()
   run('INSERT OR REPLACE INTO district VALUES(?,?)',me,JSON.stringify(life))
   const deeds=Object.fromEntries(db.prepare('SELECT * FROM deeds').all().map(r=>[r.property,r.owner===me?{sales:r.sales,wages:r.wages}:'sold']))
   const multi=mp.view()
   for(const item of multi.shares)if(!item.mine&&item.accepted)deeds[item.key]={shared:true,...get('SELECT sales,wages FROM deeds WHERE property=?',item.key)}
   const result={multi,error,progressConflict,life,balance:balance(),deeds,gift:resultGift,agent:live(me),code:me.slice(0,10),
    resale:db.prepare('SELECT property FROM resale').all().map(r=>r.property),
    reps:Object.fromEntries([...brokers].filter(([k])=>broker(k)).map(([k,a])=>[k,a===me?'You':'Agent'])),
    allowed:typeof q.inside==='string'?!!access(q.inside):true}
   db.exec('COMMIT');return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
