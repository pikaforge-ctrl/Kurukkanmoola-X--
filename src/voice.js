export function setupVoice(identity,animate=()=>{}){
 const amplitude=pcm=>{
  let sum=0;
  for(let i=0;i<pcm.length;i+=4)sum+=pcm[i]*pcm[i];
  return Math.min(1,Math.max(0,(Math.sqrt(sum*4/pcm.length)-190)/2650));
 };
 const button=document.querySelector('#micMenu')
 const panel=document.createElement('dialog')
 panel.innerHTML=`<button class="close" aria-label="Close">×</button><small>MULTIPLAYER</small><h2>Voice chat</h2>
 <label>Send to<select><option>Nearby · 30 units including enemies</option><option>Team only</option></select></label>
 <label>Team code · optional for nearby<input maxlength="32" placeholder="Same code as teammates"></label>
 <label>Microphone<select><option>Hold B to talk</option><option>Open mic</option></select></label>
 <p class="fine">Listen to nearby broadcasts and your team. Anyone with your code can join. Voice passes through the game server.</p>
 <button class="primary">Join voice</button><button>Disconnect</button><p role="status"></p>`
 document.body.append(panel)
 const [channel,mode]=panel.querySelectorAll('select')
 const [close,join,leave]=panel.querySelectorAll('button')
 const code=panel.querySelector('input'),status=panel.lastElementChild
 let session,held=false,onHangup=null
 function stop(message='',keepCall=false){
   if(!keepCall&&onHangup){const done=onHangup;onHangup=null;done()}
   const s=session
   session=null;delete document.body.dataset.voice
   held=false
   s?.stream?.getTracks().forEach(t=>t.stop())
   s?.ctx?.close()
   button.textContent='Voice'
   status.textContent=message
   join.disabled=false
 }
 function update(){
   const s=session
   if(!s?.track)return
   const live=!panel.open&&!document.hidden&&(held||s.open)
   s.track.enabled=live
   if(s.live!==live)s.audio=[]
   s.live=live
   button.textContent=(live?'● LIVE ':'B · ')+(s.near?'Near':'Team')
   button.style.color=live?'#ffba81':''
 }
 button.onclick=()=>{held=false;panel.showModal();update()}
 close.onclick=()=>{if(!session)stop();panel.close()}
 panel.oncancel=()=>{if(!session)stop()}
 panel.onclose=update
 leave.onclick=()=>{stop();panel.close()}
 mode.oninput=()=>stop('Join to apply changes.',true)
 for(const el of [channel,code])el.oninput=()=>stop('Join to apply changes.')
 window.addEventListener('keydown',e=>{
   if(e.code==='KeyB'&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.matches?.('input,textarea,select')){held=true;update()}
 })
 window.addEventListener('keyup',e=>{if(e.code==='KeyB'){held=false;update()}})
 window.addEventListener('blur',()=>{held=false;update()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',()=>stop())
 join.onclick=async()=>{
   stop('',true)
   const team=code.value.trim(),near=!channel.selectedIndex
   if(!near&&!team)return stop('Enter a shared team code.')
   if(!navigator.mediaDevices?.getUserMedia)return stop('Use HTTPS or localhost for microphone access.')
   join.disabled=true
   status.textContent='Connecting…'
   const s=session={near,open:!!mode.selectedIndex,audio:[],ends:new Map()}
   try{
     const ctx=s.ctx=new AudioContext({sampleRate:16000})
     await ctx.resume()
     await ctx.audioWorklet.addModule('/src/capture.js')
     if(session!==s)return
     const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})
     if(session!==s)return stream.getTracks().forEach(t=>t.stop())
     document.body.dataset.voice="on";s.stream=stream
     s.track=stream.getAudioTracks()[0]
     s.track.onended=()=>{if(session===s)stop('Microphone disconnected')}
     update()
     const node=new AudioWorkletNode(ctx,'capture')
     ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination)
     node.port.onmessage=({data})=>{
       if(s.live&&session===s){
         animate(null,amplitude(data))
         s.audio.push(btoa(String.fromCharCode(...new Uint8Array(data.buffer))))
         if(s.audio.length>3)s.audio.shift()
       }
     }
     const key=crypto.randomUUID(),id=identity()
     let first=true
     while(session===s){
       const start=performance.now()
       const res=await fetch('/api/voice',{method:'POST',signal:AbortSignal.timeout(3000),
         body:JSON.stringify({key,id,near,team,audio:s.audio.shift()||''})})
       if(!res.ok)throw Error('Game server unavailable. Join the game and retry.')
       const frames=await res.json()
       if(session!==s)return
       if(first){first=false;status.textContent='Connected · microphone paused in this menu';panel.close()}
       for(const frame of frames){
         const pcm=new Int16Array(Uint8Array.from(atob(frame.audio),c=>c.charCodeAt(0)).buffer)
         const buffer=ctx.createBuffer(1,pcm.length,16000)
         buffer.copyToChannel(Float32Array.from(pcm,x=>x/32768),0)
         const source=ctx.createBufferSource()
         source.buffer=buffer
         source.connect(ctx.destination)
         const at=Math.max(ctx.currentTime+.015,s.ends.get(frame.id)||0)
         if(at<ctx.currentTime+.35){source.start(at);const level=amplitude(pcm);setTimeout(()=>{if(session===s)animate(frame.id,level)},1000*(at-ctx.currentTime));s.ends.set(frame.id,at+buffer.duration)}
       }
       await new Promise(resolve=>setTimeout(resolve,Math.max(0,75-performance.now()+start)))
     }
   }catch(e){if(session===s){stop(e.message);if(!panel.open)button.textContent='Voice offline'}}
 }
 const dial=(team,done)=>{
  stop();onHangup=done;channel.selectedIndex=1;mode.selectedIndex=0;code.value=team
  button.onclick()
  status.textContent='Phone call · Choose Join voice to connect. Hold B to talk. Disconnect to hang up.'
 }
 dial.hangup=()=>{onHangup=null;stop();if(panel.open)panel.close()}
 return dial
}
