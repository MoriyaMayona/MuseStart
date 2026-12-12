import {PCMFramer} from './voice-codec.mjs';
class PushToTalk extends AudioWorkletProcessor {
 constructor(){super();this.active=true;this.framer=new PCMFramer(sampleRate);this.port.onmessage=e=>{if(e.data==='stop'){this.active=false;if(this.framer.index){this.port.postMessage(this.framer.frame);}this.port.postMessage('closed');}};}
 process(inputs){if(this.active&&inputs[0]?.[0])this.framer.push(inputs[0][0],frame=>this.port.postMessage(frame));return true;}
}
registerProcessor('melostart-ptt',PushToTalk);
