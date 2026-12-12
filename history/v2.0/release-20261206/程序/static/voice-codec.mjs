// Streaming, duration-preserving downsampler. Frame boundaries survive render quanta.
export class PCMFramer {
  constructor(rate) {
    if (!Number.isFinite(rate) || rate < 16000) throw Error('不支持的麦克风采样率');
    this.ratio = rate / 16000;
    this.weight = 0; this.sum = 0; this.frame = new Int16Array(320); this.index = 0;
  }
  push(samples, emit) {
    for (const sample of samples) {
      let remaining = 1;
      while (remaining > 1e-9) {
        const part = Math.min(remaining, this.ratio - this.weight);
        this.sum += sample * part; this.weight += part; remaining -= part;
        if (this.weight >= this.ratio - 1e-9) {
          const value = Math.max(-1, Math.min(1, this.sum / this.ratio));
          this.frame[this.index++] = Math.round(value * (value < 0 ? 32768 : 32767));
          this.weight = 0; this.sum = 0;
          if (this.index === 320) { emit(this.frame); this.frame = new Int16Array(320); this.index = 0; }
        }
      }
    }
  }
}
export function pcmBase64(frame) {
  const bytes = new Uint8Array(frame.length * 2), view = new DataView(bytes.buffer);
  frame.forEach((n, i) => view.setInt16(i * 2, n, true));
  return btoa(String.fromCharCode(...bytes));
}
export function decodePCM(text) {
  const raw = atob(text), view = new DataView(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) view.setUint8(i, raw.charCodeAt(i));
  if (raw.length % 2) throw Error('语音音频帧不完整');
  const out = new Float32Array(raw.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 32768;
  return out;
}
export function eventText(event) {
  // Provider samples may put text directly or inside content/results.
  if (typeof event.text === 'string') return event.text;
  if (typeof event.transcript === 'string') return event.transcript;
  if (typeof event.delta === 'string') return event.delta;
  if (typeof event.content === 'string') return event.content;
  if (Array.isArray(event.results)) return event.results.map(x => x.text || '').join('');
  if (Array.isArray(event.content)) return event.content.map(x => x.text || x.transcript || '').join('');
  return '';
}
