import {KeyAnnouncer} from './key-announce.mjs';
import {pcmBase64, decodePCM, eventText} from './voice-codec.mjs';

export class DoubaoVoice {
  constructor(hooks) {
    this.hooks = hooks; this.phase = 'idle'; this.active = false; this.nodes = new Set();
    this.nextAt = 0; this.manualMuted = false; this.musicMuted = false; this.muted = false;
    this.toolQueue = Promise.resolve(); this.seenCalls = new Set(); this.suppress = false;
    this.outputVolume=.45;this.outputGain=null;
    this.keyMuted=false;this.keys=new KeyAnnouncer({
      begin:item=>{this.clearAudio();this.suppress=true;this.answerNode=null;this.send({type:'key_announce',key:item.key,revision:item.revision});},
      started:item=>{this.suppress=false;this.status('豆包正在报音名 · '+item.note);},
      audioDelay:()=>Math.max(0,((this.nextAt-(this.audio?.currentTime||0))+.06)*1000),
      echo:async midi=>{if(!this.hooks.keyEcho)throw Error('No pitch output');return this.hooks.keyEcho(midi);},
      echoStart:()=>{this.keyMuted=true;this.applyMute();},
      echoEnd:()=>{const changed=this.keyMuted;this.keyMuted=false;if(changed&&this.active)this.applyMute();},
      warning:text=>this.status(text)
    });
    this.connected = null; this.timer = null; this.generation = 0;
  }
  status(text) {
    const status=document.getElementById('voice-status');status.textContent=text;
    const inline=document.getElementById('key-voice-state');if(inline)inline.textContent=text;
    const start=document.getElementById('key-voice-start'),stop=document.getElementById('key-voice-stop');
    if(start)start.disabled=this.active||this.phase==='connecting';if(stop)stop.disabled=this.phase==='idle';
    const panel=status.closest?.('.voice-panel');if(panel)panel.dataset.active=String(this.active);
  }
  async settings() {
    const res = await fetch('/api/status', {cache: 'no-store'});
    if (!res.ok) throw Error('本地服务不可用，请重新启动点拍。');
    this.config = await res.json();
    const label = this.config.configured ? '豆包已配置' : '豆包待配置';
    document.getElementById('connection').textContent = '本地课程可用 · ' + label;
    document.getElementById('model').textContent = '豆包 Seeduplex';
    document.getElementById('voice-key-status').textContent = this.config.configured
      ? '密钥已保存在本机；留空可保留原密钥。' : '请填写豆包语音控制台创建的 API Key。';
    document.getElementById('voice-id').value = this.config.voice;
    document.getElementById('voice-speed').value = this.config.speed;
    if (!this.config.configured) document.getElementById('voice-settings').open=true;
    if(this.phase==='idle')this.status(this.config.configured?'已准备好，点击开始语音对话。':'请先在豆包设置中填写密钥。');
    return this.config;
  }
  async saveSettings() {
    if (this.active || this.phase === 'connecting') throw Error('先结束对话，再修改设置。');
    const voice = document.getElementById('voice-id').value.trim();
    const speed = Number(document.getElementById('voice-speed').value);
    await this.settings();
    const input = document.getElementById('voice-api-key');
    const res = await fetch('/api/voice/config', {method: 'POST', headers: {
      'Content-Type': 'application/json', 'X-Dianpai-Token': this.config.token},
      body: JSON.stringify({apiKey: input.value.trim(), voice, speed})});
    const data = await res.json();
    if (!res.ok) throw Error(data.error || '保存设置失败');
    input.value = '';
    await this.settings();
    this.status('设置已保存。点击“开始语音对话”即可连接。');
  }
  async start() {
    if (this.active) return;
    if (this.phase === 'connecting') return this.connected;
    this.phase = 'connecting'; const generation = ++this.generation;
    document.getElementById('voice-start').disabled = true;
    document.getElementById('voice-stop').disabled = false;
    this.status('正在检查配置…');
    try {
      const c = await this.settings();
      if (!c.configured) {
        document.getElementById('voice-settings').open = true;
        document.getElementById('voice-api-key').focus();
        throw Error('请先填写并保存豆包 API Key。');
      }
      if (!navigator.mediaDevices?.getUserMedia) throw Error('当前浏览器无法使用麦克风，请用 Chrome 或 Edge 打开本机页面。');
      this.hooks.prepare();
      // Prepare and validate context before requesting the microphone or opening
      // a socket, so initialization errors cannot turn into a server timeout.
      let initialContext;
      try { initialContext = this.hooks.context(); JSON.stringify(initialContext); }
      catch { throw Error('点拍状态准备失败，请刷新页面后重新连接。'); }
      window.speechSynthesis?.cancel();
      this.audio = new AudioContext();
      this.outputGain=this.audio.createGain();this.outputGain.gain.value=this.outputVolume;this.outputGain.connect(this.audio.destination);
      await this.audio.resume();
      this.status('请允许麦克风访问…');
      const stream = await navigator.mediaDevices.getUserMedia({audio: {
        channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true}, video: false});
      if (generation !== this.generation) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream;
      for (const track of stream.getAudioTracks()) track.onended = () => this.fail('麦克风已断开，请检查设备后重新连接。');
      await this.audio.audioWorklet.addModule('./voice-worklet.mjs');
      this.source = this.audio.createMediaStreamSource(this.stream);
      this.mic = new AudioWorkletNode(this.audio, 'dianpai-mic');
      this.source.connect(this.mic); this.mic.connect(this.audio.destination);
      this.manualMuted = false; this.musicMuted = false; this.muted = false; this.suppress = false;
      this.seenCalls.clear(); this.toolQueue = Promise.resolve();
      const ws = new WebSocket(`ws://${location.hostname}:${c.wsPort}/voice?token=${encodeURIComponent(c.token)}`);
      this.ws = ws;
      this.mic.port.onmessage = ev => {
        if (!this.active || this.muted || ws.readyState !== WebSocket.OPEN) return;
        if (ws.bufferedAmount > 64000) { this.fail('网络发送积压，已停止收音。请检查网络并重新连接。'); return; }
        this.send({type: 'audio', audio: pcmBase64(new Int16Array(ev.data))});
      };
      this.status('正在连接豆包实时语音…');
      this.connected = new Promise((resolve, reject) => {
        this.startResolve = resolve; this.startReject = reject;
        this.connectTimeout = setTimeout(() => this.fail('豆包连接超时，请检查服务权限和网络。'), 18000);
      });
      ws.onopen = () => {
        try { this.send({type: 'start', context: initialContext}); }
        catch { this.fail('连接初始化失败，请刷新点拍页面后重新开始。'); }
      };
      ws.onmessage = ev => { try { this.handle(JSON.parse(ev.data)); } catch (err) { this.fail(err.message); } };
      ws.onerror = () => this.fail('语音连接失败，请确认点拍本地服务仍在运行。');
      ws.onclose = () => {
        if (this.phase !== 'idle') this.fail('语音已断开。可点击“开始语音对话”重新连接。');
      };
      await this.connected;
    } catch (err) {
      if (err.name === 'NotAllowedError') err = Error('麦克风未授权。请在浏览器中允许麦克风后重试。');
      if (err.name === 'NotFoundError') err = Error('没有找到麦克风，请连接麦克风后重试。');
      if (generation === this.generation) this.fail(err.message);
      throw err;
    }
  }
  send(event) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(event)); }
  handle(ev) {
    const typ = ev.type;
    if(ev.bridge_key_id&&ev.bridge_key_id!==this.keys.current?.id)return;
    if(typ==='bridge.key_start'){this.keys.started(ev);return;}
    if(typ==='bridge.key_done'){this.keys.done(ev);return;}
    if(typ==='bridge.key_failed'){this.suppress=false;this.keys.failed(ev);return;}
    if (typ === 'session.created') {
      clearTimeout(this.connectTimeout); this.active = true; this.phase = 'ready';
      this.status('已连接 · 正在听。可以直接说话，也可以随时打断。');
      this.startResolve?.(); this.startReject = null;
      this.timer = setInterval(() => { try { this.syncContext(); } catch { this.fail('点拍状态同步失败，请刷新页面后重新连接。'); } }, 900);
      return;
    }
    if (typ === 'bridge.error') { this.fail(ev.message); return; }
    if (typ === 'session.closed') { this.stop(); return; }
    if (typ === 'bridge.tools') {
      this.toolQueue = this.toolQueue.then(() => this.runTools(ev)).catch(err => this.fail(err.message));
      return;
    }
    if (typ === 'conversation.item.input_audio_transcription.started') {
      this.keys.cancel();this.clearAudio(); this.suppress = false; this.userNode = null; this.answerNode = null;
      this.userText = ''; this.status('正在听…');
      this.hooks.onSpeech(); this.syncContext(true);
    } else if (typ === 'conversation.item.input_audio_transcription.delta' || typ === 'conversation.item.input_audio_transcription.completed') {
      const text = eventText(ev);
      if (text) {
        // Official ASR results are snapshots; text/delta variants can be incremental.
        this.userText = text;
        this.userNode ||= this.hooks.chat('', true);
        this.userNode.textContent = this.userText;
      }
      if (typ.endsWith('completed')) { this.answerNode = null; this.hooks.onUtterance?.(this.userText);this.syncContext(true); this.status('正在思考…'); }
    } else if (typ === 'response.output_text.delta' || typ === 'response.output_text.done') {
      if(ev.bridge_key_id)return;
      if (this.suppress) return;
      this.answerNode ||= this.hooks.chat('', false);
      const text = eventText(ev);
      if (typ.endsWith('done')) { if (text) this.answerNode.textContent = text; }
      else this.answerNode.textContent += text;
    } else if (typ === 'response.output_audio.delta') {
      if (!this.suppress) this.playPCM(ev.audio || ev.delta);
    } else if (typ === 'response.canceled') {
      if(!this.keys.current?.started)this.clearAudio();
    } else if (typ === 'response.done') {
      if (!this.muted) this.status('已连接 · 正在听');
      this.answerNode = null;
    } else if (typ === 'conversation.item.input_audio_transcription.failed') {
      this.status('没有听清，请再说一次。');
    }
  }
  async runTools(ev) {
    if (!this.active || !Array.isArray(ev.items)) return;
    const results = [];
    for (const item of ev.items) {
      let result;
      if (this.seenCalls.has(item.call_id)) result = {ok: false, error: '重复调用已忽略'};
      else {
        this.seenCalls.add(item.call_id);
        try { result = await this.hooks.tool(item.name,item.arguments||{}); }
        catch (err) { result = {ok: false, error: err.message}; }
      }
      results.push({call_id: item.call_id, result});
    }
    this.syncContext(true);
    this.send({type: 'tool_results', batch_id: ev.batch_id, items: results});
  }
  setOutputVolume(value){if(!Number.isFinite(value)||value<0||value>1)throw Error('音量应为0到100%');this.outputVolume=value;if(this.outputGain&&this.audio?.state!=='closed')this.outputGain.gain.setTargetAtTime(value,this.audio.currentTime,.03);}
  cancelKeyAnnouncements(){const busy=!!this.keys.current;this.keys.cancel();if(busy){this.clearAudio();this.suppress=false;this.send({type:'interrupt'});}}
  announceKey(event){if(!this.active||this.manualMuted||this.musicMuted)return false;return this.keys.enqueue(event);}
  playPCM(encoded) {
    if (!encoded || !this.audio || this.audio.state === 'closed') return;
    const samples = decodePCM(encoded), now = this.audio.currentTime;
    if (this.nextAt - now > 20) throw Error('语音播放积压，请重新连接。');
    const buffer = this.audio.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(samples, 0);
    const node = this.audio.createBufferSource(); node.buffer = buffer;
    node.connect(this.outputGain||this.audio.destination); this.nodes.add(node);
    node.onended = () => this.nodes.delete(node);
    const at = Math.max(now + .025, this.nextAt); node.start(at); this.nextAt = at + buffer.duration;
    this.status('教学伙伴正在讲解 · 可以直接插话');
  }
  clearAudio() { for (const node of this.nodes) { try { node.stop(); } catch {} } this.nodes.clear(); this.nextAt = 0; }
  interrupt() { this.keys.cancel();this.clearAudio(); this.suppress = true; this.answerNode = null; this.send({type: 'interrupt'}); }
  applyMute() {
    const next = this.manualMuted || this.musicMuted || this.keyMuted;
    if (next !== this.muted) { this.muted = next; this.send({type: 'mute', value: next}); }
    for (const track of this.stream?.getAudioTracks() || []) track.enabled = !next;
    document.getElementById('voice-mute').textContent = this.manualMuted ? '恢复麦克风' : '暂停麦克风';
    if(next&&this.keyMuted)this.status('正在播放对应琴音 · 稍后继续听你说话');
    else if (next) this.status(this.musicMuted ? '音乐播放中 · 已暂停收音，点击“返回对话”继续交流' : '麦克风已暂停');
    else if (this.active) this.status('已连接 · 正在听');
  }
  holdForMusic(value) { if(value&&this.keys.current)this.interrupt();this.musicMuted = value; if (this.active) this.applyMute(); }
  toggleMute() { if (!this.active) return; this.manualMuted = !this.manualMuted; this.applyMute(); }
  syncContext(force = false) {
    if (!this.active) return;
    const context = this.hooks.context(), json = JSON.stringify(context);
    if (force || json !== this.lastContext) { this.send({type: 'context', context}); this.lastContext = json; }
  }
  fail(message) { this.stop(message || '语音连接失败'); }
  stop(message = '对话已结束 · 麦克风已释放') {
    const ws = this.ws; this.ws = null; this.active = false; this.phase = 'idle'; this.generation++;
    clearTimeout(this.connectTimeout); clearInterval(this.timer); this.timer = null;
    this.startReject?.(Error(message)); this.startReject = null; this.startResolve = null;
    this.keys.cancel();this.keyMuted=false;this.clearAudio();
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
    this.mic?.disconnect(); this.source?.disconnect(); this.mic = this.source = null;
    this.audio?.close().catch(() => {}); this.audio = null;this.outputGain=null;
    if (ws) {
      ws.onclose = ws.onerror = ws.onmessage = null;
      if (ws.readyState === WebSocket.OPEN) { ws.send(JSON.stringify({type: 'end'})); setTimeout(() => ws.close(), 2300); }
      else ws.close();
    }
    document.getElementById('voice-start').disabled = false;
    document.getElementById('voice-stop').disabled = true;
    this.status(message);
  }
}
