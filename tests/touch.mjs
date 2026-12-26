import {rideUI} from '../src/ride-ui.js'
import assert from 'node:assert/strict'
let root,events=[]
globalThis.matchMedia=()=>({matches:true})
globalThis.document={body:{append(n){root=n}},createElement(){return {style:{},children:[],replaceChildren(){this.children=[]},append(n){this.children.push(n)},setPointerCapture(){}}}}
const ui=rideUI({press:k=>events.push(k),release:k=>events.push('up '+k)})
for(const mode of ['near','driver','car','bus']){
 ui(mode)
 assert(root.children.length>0)
 for(const button of root.children){
  button.onpointerdown({preventDefault(){},stopPropagation(){},pointerId:1})
  button.onpointercancel()
  assert.equal(events.at(-1),'up '+events.at(-2))
 }
}
assert(['KeyZ','KeyT','KeyQ','Digit4','KeyW','KeyS','KeyE','KeyR','KeyJ'].every(k=>events.includes(k)))
ui('');assert.equal(root.children.length,0)
console.log('Touch press, release, cancellation and visibility passed with mock DOM')
