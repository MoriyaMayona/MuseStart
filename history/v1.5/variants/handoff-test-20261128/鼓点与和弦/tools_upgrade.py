from pathlib import Path
import json
R=Path(__file__).parent
p=R/'static/doubao.mjs';s=p.read_text(encoding='utf-8-sig')
s=s.replace("if(this.nextAt-now>8)throw Error('助手音频积压，已停止旧音频，请重连。');", "if(this.audio.state==='suspended')void this.audio.resume();if(this.nextAt-now>120){this.interrupt();this.status('讲解过长，已打断；请分步提问，语音连接保持。');return;}")
# Providers synthesize faster than playback. Eight seconds is normal queued speech,
# not a broken connection. Bound individual PCM allocation and total queued time.
s=s.replace('const samples=decodePCM(encoded),now=this.audio.currentTime;',"if(encoded.length>2000000){this.interrupt();return}const samples=decodePCM(encoded),now=this.audio.currentTime;")
p.write_text(s,encoding='utf-8')
p=R/'js/app.js';s=p.read_text(encoding='utf-8-sig')
s=s.replace("const S={style:","const S={matrixEnabled:false,matrixBits:'0'.repeat(32),songMelody:true,songChords:true,style:")
s=s.replace('return grooves(s)[s.drum]',"return s.matrixEnabled&&window.ProjectStudio?ProjectStudio.groove(s):grooves(s)[s.drum]")
s=s.replace("['chords','metronome','midi'].includes(part)","['chords','metronome','midi','song'].includes(part)")
s=s.replace("part==='midi'?ChordData.lessons[S.lesson].bars:cycle(S,part)","['midi','song'].includes(part)?ChordData.lessons[S.lesson].bars:cycle(S,part)")
s=s.replace("['chords','midi','metronome'].includes(r.part)","['chords','midi','metronome','song'].includes(r.part)")
s=s.replace("if(part==='drums'||part==='ensemble')", "if(part==='drums'||part==='ensemble'||part==='song')")
s=s.replace("if(part==='midi')midiTick(r,t);", "if(part==='midi')midiTick(r,t);if(part==='song')songTick(r,t);")
s=s.replace("if((part==='chords'||part==='ensemble')", "if((part==='chords'||part==='ensemble'||part==='song'&&s.songChords)")
s=s.replace('const c=ChordRules.harmony(s,s.chord);',"const c=part==='song'?ProjectStudio.harmony(s,r.bar,r.tick/r.unitsPerBeat):ChordRules.harmony(s,s.chord);")
s=s.replace("midi:'MIDI 示范'", "midi:'MIDI 示范',song:'三声部作品'")
s=s.replace("async function operate(action,value){", "async function operate(action,value){if(action==='songPlay')return play('song',false);")
s=s.replace("else{const valid={", "else if(action==='matrixBits'){if(typeof value!=='string'||! /^[01]{32}$/.test(value))throw Error('矩阵必须32位');S.matrixBits=value}\n else{const valid={matrixEnabled:[true,false],songMelody:[true,false],songChords:[true,false],")
s=s.replace("if(['tonic','scale'].includes(action))", "if(action==='matrixEnabled'||action==='matrixBits')drumsView='';if(['tonic','scale'].includes(action))")
s=s.replace("function midiTick(r,t){", "function songTick(r,t){const s=r.actual,pos=r.bar*pulses(s.meter)+r.tick/r.unitsPerBeat;for(const [at,d,midi] of ProjectStudio.notes(s)){if(Math.abs(at-pos)<.00001&&s.songMelody){voices.add(synthChord(ctx,melodyBus,s,midi,t,d*60/s.bpm,.65));notify('song-note',{midi,at:pos,duration:d});}}}\nfunction midiTick(r,t){")
p.write_text(s,encoding='utf-8')
p=R/'static/tools.json';a=json.loads(p.read_text(encoding='utf-8-sig'))
for x in a:
 if x['name']=='select_chord_option':x['description']='选择七级调内和弦或第8自定义和弦';x['parameters']['properties']['option']['maximum']=8
a.append({'type':'function','name':'studio_action','description':'编辑矩阵、作品、录制和两首歌曲教学。action和value按产品知识执行。','parameters':{'type':'object','properties':{'action':{'type':'string','enum':['setting','cell','song','play_song','course','check','next','record','save','load','list','undo','export','clear','preset']},'value':{'type':'string','maxLength':200}},'required':['action','value'],'additionalProperties':False}})
p.write_text(json.dumps(a,ensure_ascii=False,indent=2),encoding='utf-8')
p=R/'static/voice-controls.mjs';s=p.read_text(encoding='utf-8-sig');s=s.replace('async apply(name,args,request', 'async apply(name,args,request')
# Add after the existing method opening, before validation/dispatch.
start=s.index('async apply(');brace=s.index('{',s.index(')',start)) if False else -1
needle="if(!this.validate(name,args))"
s=s.replace(needle,"if(name==='studio_action'&&this.validate(name,args)){const message=await globalThis.ProjectStudio.action(args.action,args.value);return {ok:true,status:'applied',message}}\n  "+needle)
s=s.replace("const state=this.w.getState(),catalog=this.w.catalog();", "const state=this.w.getState(),catalog=this.w.catalog();state.project=globalThis.ProjectStudio?.snapshot();")
s=s.replace("chords:catalog.plans.map((degrees,i)=>({option:i+1,degrees,names:degrees.map(d=>d==='six'?'主和弦6':globalThis.ChordRules?.harmony(state.selected,d).name??String(d+1))}))", "chords:Array.from({length:8},(_,i)=>({option:i+1,name:globalThis.ChordRules?.harmony(state.selected,i).name}))")
s=s.replace("const raw=text.replace", "const studio=globalThis.ProjectStudio?.parse(text);if(studio)return studio;\n const raw=text.replace")
p.write_text(s,encoding='utf-8')
p=R/'static/workstation-assistant.mjs';s=p.read_text(encoding='utf-8-sig');s=s.replace("['repeat_step','exit_tutorial','set_music_volume','set_assistant_volume']", "['repeat_step','exit_tutorial','set_music_volume','set_assistant_volume','studio_action']")
p.write_text(s,encoding='utf-8')
p=R/'index.html';s=p.read_text(encoding='utf-8-sig');s=s.replace('<section aria-labelledby="customTitle">','<div id="projectStudio"></div><section aria-labelledby="customTitle">');s=s.replace('<script src="js/doubao-bootstrap.js">','<script src="js/project-studio.js"></script><script src="js/project-serial.js"></script><script src="js/doubao-bootstrap.js">');s=s.replace('，本地指令可用','，本地指令可用');p.write_text(s,encoding='utf-8')
