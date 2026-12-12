from pathlib import Path
p=Path(__file__).parent
f=p/'static/workstation-assistant.mjs';s=f.read_text(encoding='utf-8-sig')
s="import {KeyGuide} from './key-guide.mjs?v=1';\n"+s
s=s.replace("if(!text)return;lastUtterance=text;", "if(!text)return;keyGuide.clear();const guideReply=keyGuide.command(text);if(guideReply){notice(guideReply);return}lastUtterance=text;")
old="utterance:text=>{lastUtterance=text;"
new="""utterance:text=>{lastUtterance=text;keyGuide.clear();const guideReply=keyGuide.command(text);if(guideReply){voice.stopFence();notice(guideReply);return}const local=localRequest(text,controller.snapshot());if(Array.isArray(local)&&local.length&&local.every(x=>['set_music_volume','set_assistant_volume'].includes(x.name))){voice.stopFence();controller.batch(local).then(results=>showResults(results));return}if(/^(请|帮我)?调节(?:一下)?音量[。！!]*$/.test(text.replace(/\\s/g,''))){voice.stopFence();notice('要调音乐还是助手的音量？可以说音乐音量调到百分之八十，或助手声音小一点。');return} """
assert old in s;s=s.replace(old,new)
s=s.replace("$('interrupt').onclick=()=>voice.interrupt();", "$('interrupt').onclick=()=>{keyGuide.clear();voice.interrupt()};")
s=s.replace("$('speak').onchange=()=>{nativeStop();", "$('speak').onchange=()=>{keyGuide.clear();nativeStop();")
anchor="window.addEventListener('workstation',e=>controller.onEvent(e.detail));"
addition="""const keyGuide=new KeyGuide({voice,enabled:()=>$('speak').checked,report:text=>entry(text),nativeSpeak:text=>new Promise(resolve=>{if(!window.speechSynthesis){resolve();return}const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.volume=controller.assistantVolume/100;u.onend=u.onerror=resolve;speechSynthesis.speak(u)})});
window.KeyGuide=keyGuide;
window.addEventListener('workstation',e=>{if(e.detail.type==='piano-on')keyGuide.press(e.detail.index,e.detail.midi);if(e.detail.type==='stop')keyGuide.clear()});
"""
assert anchor in s;s=s.replace(anchor,addition+anchor)
s=s.replace("window.addEventListener('pagehide',()=>{nativeStop();", "window.addEventListener('pagehide',()=>{keyGuide.clear();nativeStop();")
f.write_text(s,encoding='utf-8')
f=p/'static/voice-controls.mjs';s=f.read_text(encoding='utf-8-sig').replace('state.project=globalThis.ProjectStudio?.snapshot();','state.project=globalThis.ProjectStudio?.snapshot();state.keyGuide=globalThis.KeyGuide?.snapshot();')
# Accept the normal spoken percentage phrasing, including ASR punctuation.
s=s.replace("const raw=text.replace(/[。！？?!]/g,'').trim();", "const raw=text.replace(/[。！？?!]/g,'').replace(/百分之/g,'').trim();")
s=s.replace('(?:调到|调整到|设为|到|为)(\\d+)', '(?:调到|调整到|调成|调为|设为|到|为)(\\d+)')
f.write_text(s,encoding='utf-8')
f=p/'js/doubao-bootstrap.js';s=f.read_text(encoding='utf-8-sig').replace('../static/workstation-assistant.mjs','../static/workstation-assistant.mjs?v=key-guide-1');f.write_text(s,encoding='utf-8')
f=p/'index.html';s=f.read_text(encoding='utf-8-sig').replace('js/doubao-bootstrap.js"','js/doubao-bootstrap.js?v=key-guide-1"');f.write_text(s,encoding='utf-8')
