import {PCMFramer} from './voice-codec.mjs';
class DianpaiMic extends AudioWorkletProcessor {
  constructor() { super(); this.framer = new PCMFramer(sampleRate); }
  process(inputs, outputs) {
    const samples = inputs[0]?.[0];
    if (samples) this.framer.push(samples, frame => this.port.postMessage(frame.buffer, [frame.buffer]));
    // Keep the graph alive without monitoring the microphone through speakers.
    for (const output of outputs) for (const channel of output) channel.fill(0);
    return true;
  }
}
registerProcessor('dianpai-mic', DianpaiMic);
