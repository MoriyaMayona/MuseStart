from pathlib import Path
import json
R=Path(__file__).parent
catalog=json.loads((R/'static/sample-catalog.json').read_text(encoding='utf-8'));ids=list(catalog)
p=R/'index.html';s=p.read_text(encoding='utf-8');s=s.replace('<script src="js/app.js">','<script src="js/sample-bank.js"></script><script src="js/app.js">');s=s.replace('<option value="original">原合成琴音</option>', ''.join('<option value="'+k+'">'+v+'</option>' for k,v in catalog.items())+'<option value="original">原合成琴音</option>');s=s.replace('<label>演奏音色<select','<label>和弦与旋律音色<select');p.write_text(s,encoding='utf-8')
p=R/'js/app.js';s=p.read_text(encoding='utf-8');s=s.replace("tone:'original',tonic", "tone:'acoustic_grand_piano',tonic",1);s=s.replace("chords:[{id:'original'", "chords:[...SampleBank.instruments,{id:'original'");s=s.replace("if(ctx.state!=='running')throw Error('浏览器音频未启动，请点击播放重试。')", "if(ctx.state!=='running')throw Error('浏览器音频未启动，请点击播放重试。');await SampleBank.prepare(ctx,S.tone)");s=s.replace("function synthChord(context,out,s,midi,t,d,v=.65){", "function synthChord(context,out,s,midi,t,d,v=.65){if(SampleBank.instruments.some(i=>i.id===s.tone))return SampleBank.play(context,out,s.tone,midi,t,d,v);")
s=s.replace("tone:['original','soft','strings']", "tone:[...SampleBank.instruments.map(i=>i.id),'original','soft','strings']")
s=s.replace("async function operate(action,value){", "async function operate(action,value){if(action==='tone'){await audio();await SampleBank.prepare(ctx,value)}")
# Sampled held notes share the selected instrument; owner-aware release stays unchanged.
s=s.replace("const o=ctx.createOscillator(),g=ctx.createGain();o.type=S.tone", "if(SampleBank.instruments.some(i=>i.id===S.tone)){item.sample=SampleBank.play(ctx,master,S.tone,item.pitch,ctx.currentTime,Infinity,.65);notify('piano-on',{index,midi:item.pitch});return}const o=ctx.createOscillator(),g=ctx.createGain();o.type=S.tone")
s=s.replace("held.delete(index);if(item.o)", "held.delete(index);if(item.sample)item.sample.stop(ctx.currentTime);if(item.o)")
s=s.replace("for(const [index,item]of held){if(item.o)", "for(const [index,item]of held){if(item.sample)item.sample.stop(ctx.currentTime);if(item.o)")
# During any active accompaniment, selecting the other part preserves the common transport.
s=s.replace("if((!run?.loop||run?.part==='metronome')&&", "if(run&&['drums','chords','ensemble'].includes(run.part)&&S.mode==='ensemble'&&['drum','chord'].includes(action)){if(run.part!=='ensemble'){run.part='ensemble';run.audiblePart='ensemble'}run.pending=true;return true}if((!run?.loop||run?.part==='metronome')&&")
# Hardware selections follow the same validated path, instead of forcing drums-only playback.
a=s.index('async function hardwareSelect(action,value){');b=s.index('\n}',a)+2;s=s[:a]+"async function hardwareSelect(action,value){return operate(action,value)}"+s[b:]
p.write_text(s,encoding='utf-8')
p=R/'static/tools.json';tools=json.loads(p.read_text(encoding='utf-8'))
for t in tools:
 if t['name']=='set_timbre':
  t['parameters']['properties']['timbre']['enum']=['acoustic','rock','jazz','electronic_808','vintage_linn','jazz_brush','original','soft','strings']+ids
p.write_text(json.dumps(tools,ensure_ascii=False,indent=2),encoding='utf-8')
p=R/'studio_tools.py';s=p.read_text(encoding='utf-8');s=s.replace("{'original','soft','strings'}",repr(set(['original','soft','strings']+ids)));p.write_text(s,encoding='utf-8')
p=R/'static/voice-controls.mjs';s=p.read_text(encoding='utf-8');s=s.replace("['original','soft','strings']", "this.w.catalog().timbres.chords.map(x=>x.id)");p.write_text(s,encoding='utf-8')
p=R/'js/project-studio.js';s=p.read_text(encoding='utf-8');s=s.replace("const s=text.trim(),call=", "const s=text.trim(),call=");needle="let m;\n";s=s.replace(needle,"let m;const instrument=window.SampleBank?.instruments.find(i=>s==='音色'+i.name||s==='换成'+i.name||s===i.name);if(instrument)return call('setting','tone='+instrument.id);\n");p.write_text(s,encoding='utf-8')
