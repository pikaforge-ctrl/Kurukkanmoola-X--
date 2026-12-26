import {townServices} from '../src/town-services.js'
import {society} from '../src/society.js'
import {societyPanel} from '../src/society-panel.js'
import {households} from '../src/households.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
class Group{
 children=[];rotation={};scale={setScalar(n){this.n=n}};position={set(x,y,z){Object.assign(this,{x,y,z})}}
 add(o){this.children.push(o)}
 remove(o){this.children=this.children.filter(a=>a!==o)}
}
const code=readFileSync(new URL('../src/venues.js',import.meta.url),'utf8').replace(/^import .*$/gm,'').replaceAll('export function','function')
const {venues,entrances}=Function('townServices','society','societyPanel','T','BAY','households',code+';return {venues,entrances}')(townServices,society,societyPanel,{Group},3.2,households)
const placed=['bank','hospital','school','hut','hut','hut','hut','teaShop','supermarket','villa','temple','shopHouse'].map((type,i)=>({type,service:i<3?type:null,door:{x:i*20,z:0},rot:0,y:0}))
placed.at(-1).info={hw:3.2,units:[{kind:'veg',i:0,n:1},{kind:'bakery',i:1,n:1}]}
const town={placed},doors=entrances(town)
assert.equal(doors.length,10);assert.equal(doors.at(-1).x,221.6)
let hour=10,items={},pageTitle,bag={}
const p=new Group().position,walker={mesh:new Group(),active:true,profile:{name:'Saji',job:'Job seeker'}}
walker.mesh.visible=true;walker.mesh.position.set(0,0,1)
const scene=new Group()
const v=venues({world:{town,npcLife:{walkers:[walker]}},scene,p,hour:()=>hour,person:()=>({mesh:new Group(),animate(){}}),box(){},sign:()=>new Group(),page(t){pageTitle=t},btn:(t,f)=>items[t]=f,bank:async()=>({balance:42}),bag,goods:Array(16).fill(['Fruit',5]),save(){},toast(){}})
v.visits(1);assert.equal(walker.mesh.visible,false)
for(const a of doors){
 p.set(a.x,0,a.z);const match=v.nearest();assert.equal(match.kind,a.kind)
 v.enter(match);assert(v.atExit);assert(!v.blocked(p.x,p.z));assert(v.blocked(p.x+6,p.z-2));for(let x=0;x<11;x+=.1)assert(!v.blocked(p.x+x,p.z-.7));assert(v.blocked(p.x+14,p.z));assert(v.blocked(p.x,p.z-8.4))
 p.z-=3;assert(!v.atExit);v.tick(.1,1);items={};await v.service();assert.equal(pageTitle,a.name)
 if(a.kind==='school'){assert.equal(match.roster.length,5);hour=17;v.tick(1,2);assert.equal(match.roster.length,0)}
 if(a.kind==='hut')assert.equal(match.roster.length,2)
 if(a.kind==='bakery'){await items['Fruit · ₹5']();assert.equal(bag.Fruit,1)}
 v.exit();assert.equal(scene.children.length,3)
}
v.visits(26);assert(walker.mesh.visible);assert(!walker.visiting)
console.log('Passed 10 entrance fixtures, bounds, roster, purchase, visitor return and cleanup')
