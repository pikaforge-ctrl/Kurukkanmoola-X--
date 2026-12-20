// 80 ms of mono signed PCM at the voice context's 16 kHz sample rate.
class Capture extends AudioWorkletProcessor {
 constructor(){
  super()
  this.packet=new Int16Array(1280)
  this.offset=0
 }
 process(inputs){
  const channel=inputs[0]?.[0]
  if(channel)for(const sample of channel){
   this.packet[this.offset++]=Math.round(Math.max(-1,Math.min(1,sample))*32767)
   if(this.offset===1280){
    this.port.postMessage(this.packet)
    this.offset=0
   }
  }
  return true
 }
}
registerProcessor('capture',Capture)
