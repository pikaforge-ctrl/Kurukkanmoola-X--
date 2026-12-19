import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {types,goods} from './src/catalog.js'
const plots=JSON.parse(readFileSync(new URL('./plots.json',import.meta.url)))
const prices=new Map(),stores=[]
for(const [type,loc] of plots){
 if(!types[type])continue
 const [name,price]=types[type],key=name+' '+loc
 prices.set(key,price)
 if(type==='shopHouse')prices.set('Apartment '+loc,260000)
 if(type==='supermarket')stores.push(key)
}
export function economy(path,now=Date.now){
 const db=new DatabaseSync(path)
 db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS wallets(account TEXT PRIMARY KEY,balance INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS deeds(property TEXT PRIMARY KEY,owner TEXT NOT NULL,sales INTEGER DEFAULT 0,wages INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS receipts(account TEXT,nonce TEXT,PRIMARY KEY(account,nonce));`)
 const shifts=new Map()
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 const get=(sql,...args)=>db.prepare(sql).get(...args)
 return function transact(q){
  if(typeof q.secret!=='string'||!/^[a-f0-9]{64}$/.test(q.secret))return {error:'Invalid account'}
  const me=createHash('sha256').update(q.secret).digest('hex')
  const {action,store,key,cart,nonce}=q,market=stores[store]
  const balance=()=>get('SELECT balance FROM wallets WHERE account=?',me).balance
  const add=(id,n)=>run('UPDATE wallets SET balance=balance+? WHERE account=?',n,id)
  function apply(){
   if(action==='sync')return
   if(typeof nonce!=='string'||nonce.length>100)return 'Missing receipt'
   if(!run('INSERT OR IGNORE INTO receipts VALUES(?,?)',me,nonce).changes)return 'Already processed'
   if(action==='buy'){
    if(!prices.has(key))return 'Unknown property'
    if(get('SELECT owner FROM deeds WHERE property=?',key))return 'Already sold'
    if(balance()<prices.get(key))return 'Insufficient funds'
    run('INSERT INTO deeds(property,owner) VALUES(?,?)',key,me)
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
   if(action==='start'){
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
   const error=apply()
   const deeds=Object.fromEntries(db.prepare('SELECT * FROM deeds').all().map(r=>[r.property,r.owner===me?{sales:r.sales,wages:r.wages}:'sold']))
   const result={error,balance:balance(),deeds}
   db.exec('COMMIT');return result
  }catch(e){db.exec('ROLLBACK');throw e}
 }
}
