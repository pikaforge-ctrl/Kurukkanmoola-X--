import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {relay} from '../voice.mjs'
import {randomUUID} from 'node:crypto'

test('game capture worklet emits complete voice packets for both participants',()=>{
 let Capture
 const frames=[]
 runInNewContext(readFileSync(new URL('../src/capture.js',import.meta.url),'utf8'),{
  AudioWorkletProcessor:class {port={postMessage:samples=>frames.push(Buffer.from(samples.buffer.slice(0)).toString('base64'))}},
  registerProcessor(name,c){assert.equal(name,'capture');Capture=c}
 })
 const worklet=new Capture()
 for(const level of [.5,-.25]){
  for(let i=0;i<10;i++)assert.equal(worklet.process([[new Float32Array(128).fill(level)]]),true)
 }
 assert.equal(frames.length,2)
 const now=Date.now(),players=new Map(['A','B','C'].map(id=>[id,{last:now,x:0,y:0,z:0}]))
 const client=(id,team)=>({key:randomUUID(),id,team,near:false,audio:''})
 const a=client('A','test'),b=client('B','test'),c=client('C','separate')
 for(const p of [a,b,c])assert.deepEqual(relay(players,p,now),[])
 for(const [sender,receiver,audio] of [[a,b,frames[0]],[b,a,frames[1]]]){
  assert.equal(Buffer.from(audio,'base64').length,2560)
  relay(players,{...sender,audio},now)
  assert.deepEqual(relay(players,receiver,now),[{id:sender.id,audio}])
  assert.deepEqual(relay(players,c,now),[])
 }
})
