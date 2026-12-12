// The page owns capture; reconnecting a network session must not request it again.
export class MicrophoneResource {
 constructor(obtain = options => navigator.mediaDevices.getUserMedia(options)) {
  this.obtain=obtain;this.stream=null;this.pending=null;this.epoch=0;this.requests=0;
 }
 live(){return !!this.stream?.getAudioTracks().some(t=>t.readyState==='live')}
 async acquire(){
  if(this.live()){this.setEnabled(true);return this.stream}
  if(this.pending)return this.pending;
  const epoch=this.epoch;this.requests++;
  this.pending=this.obtain({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}).then(stream=>{
   if(epoch!==this.epoch){stream.getTracks().forEach(t=>t.stop());throw new Error('麦克风申请已取消')}
   if(!stream.getAudioTracks().some(t=>t.readyState==='live')){stream.getTracks().forEach(t=>t.stop());throw new Error('麦克风没有有效音轨')}
   this.stream=stream;this.setEnabled(true);return stream;
  }).finally(()=>{if(epoch===this.epoch)this.pending=null});
  return this.pending;
 }
 setEnabled(enabled){for(const track of this.stream?.getAudioTracks()||[])track.enabled=!!enabled}
 release(){this.epoch++;this.pending=null;for(const t of this.stream?.getTracks()||[])t.stop();this.stream=null}
 snapshot(){return {requests:this.requests,live:this.live(),enabled:!!this.stream?.getAudioTracks().some(t=>t.readyState==='live'&&t.enabled)}}
}
