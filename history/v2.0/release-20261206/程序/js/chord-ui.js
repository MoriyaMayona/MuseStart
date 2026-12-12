/* All chord controls call the workstation's validated shared command path. */
(()=>{'use strict';
const W=Workstation,R=ChordRules,D=ChordData,$=id=>document.getElementById(id),notes=['C','C♯ / D♭','D','D♯ / E♭','E','F','F♯ / G♭','G','G♯ / A♭','A','A♯ / B♭','B'];
let pianoKey='',scoreKey='',chordPadKey='',highlight=-1,highlightUntil=0;
const command=(a,v)=>Promise.resolve(W.operate(a,v)).catch(e=>{$('playStatus').textContent=e.message});
function option(id,label,value){$(id).add(new Option(label,value))}
DM.grooves.STYLES.forEach(x=>option('liveChordStyle',x.name,x.id));LegacyPatterns.names.forEach((x,i)=>option('chordPattern',x,i-1));$('liveChordStyle').onchange=e=>command('style',e.target.value);$('chordPattern').onchange=e=>command('chordPattern',+e.target.value);
notes.forEach((n,i)=>{option('customRoot',n,i);option('customBass',n,i)});
Object.keys(R.qualities).forEach(n=>option('customType',n,n));D.lessons.forEach((l,i)=>option('lessonSelect',l.title.replace('_',' · '),i));
for(const id of ['customRoot','customType','customBass','customInversion','lessonSelect'])$(id).onchange=e=>command(id==='lessonSelect'?'lesson':id,['customRoot','customInversion','lessonSelect'].includes(id)?+e.target.value:id==='customBass'&&e.target.value!=='auto'?+e.target.value:e.target.value);
$('metroToggle').onclick=()=>command('metro',!W.getState().selected.metro);$('metroVolume').oninput=e=>command('metroVolume',+e.target.value);
for(const id of ['lessonSetup','lessonDemo','lessonStop'])$(id).onclick=()=>command(id);
for(const id of ['demoMelody','demoChords'])$(id).onchange=e=>command(id,e.target.checked);
const pads=Array.from({length:8},(_,i)=>{const b=document.createElement('button');b.type='button';b.dataset.chord=i;b.onclick=()=>command('chord',i);$('chords').append(b);return b});
function render(){$('liveChordStyle').value=W.getState().selected.style;$('chordPattern').value=W.getState().selected.chordPattern;const state=W.getState(),s=state.selected,p=state.playback,names=R.noteNames(s),c=R.harmony(s,s.chord);
 const audible=p&&['chords','ensemble'].includes(p.part)?p.actual:s;
 const heard=R.harmony(audible,audible.chord),heardNames=R.noteNames(audible);
 const wait=audible!==s&&(heard.name!==c.name||heard.bass!==c.bass);
 const nextPadKey=JSON.stringify([s.style,s.tonic,s.scale,s.extension,s.customRoot,s.customType,s.customBass,s.customInversion]);
 pads.forEach((b,i)=>{if(nextPadKey!==chordPadKey){const chord=R.harmony(s,i);const strong=document.createElement('strong');strong.textContent=(i===7?'自定义':String(i+1))+' · '+chord.name;const small=document.createElement('small');small.textContent=chord.intervals.map(v=>names[(chord.root+v)%12]).join(' · ');b.replaceChildren(strong,small);b.title='快捷键 '+['Z','X','C','V','B','N','M',','][i]}b.setAttribute('aria-pressed',String(i===s.chord));b.classList.toggle('pending',!!wait&&i===s.chord)});
 chordPadKey=nextPadKey;
 $('currentChord').textContent=p?.part==='midi'&&state.demoChord?state.demoChord.name:heard.name;
 $('chordNotes').textContent=p?.part==='midi'&&state.demoChord?'MIDI 和弦音：'+state.demoChord.notes.map(m=>names[m%12]+(Math.floor(m/12)-1)).join(' · '):'和弦音：'+heard.intervals.map(v=>heardNames[(heard.root+v)%12]).join(' · ')+' ｜ 低音：'+heardNames[heard.bass];
 $('keySignature').textContent=R.signature(s);const waiting=wait?'已选中 '+c.name+' · 等待下一小节切换':'';if($('chordPending').textContent!==waiting)$('chordPending').textContent=waiting;
 for(const key of ['customRoot','customType','customBass'])$(key).value=s[key];$('customType').disabled=s.style==='funk';$('customInversion').disabled=s.customBass!=='auto';const count=s.style==='funk'?4:R.qualities[s.customType].length;
 if($('customInversion').options.length!==count){$('customInversion').replaceChildren();Array.from({length:count},(_,i)=>option('customInversion',i===0?'原位':i+' 转位',i))}$('customInversion').value=s.customInversion;
 const m=p?W.debug.meter(p.actual,p.part):s.meter,[n,d]=m.split('/').map(Number),pulses=d===8?n/3:n;
 if($('beats').children.length!==pulses){$('beats').replaceChildren(...Array.from({length:pulses},(_,i)=>{const light=document.createElement('span');light.textContent=i+1;return light}))}Array.from($('beats').children).forEach((l,i)=>l.classList.toggle('active',!!p&&state.beat===i));
 $('tempoUnit').textContent=(s.meter.endsWith('/8')?'复合拍：附点四分音符 = '+s.bpm+'，每组三个八分音符为一大拍。':'四分音符 = '+s.bpm+'，每个四分音符为一拍。')+' 首拍较高音。';
 $('adaptationNote').textContent=s.meter==='4/4'?'4/4 使用原风格音型。':'按原版规则将风格改编为 '+s.meter+'；低音与和弦按小节重排，复合拍保留三分组。';
 $('styleDescription').textContent=D.styles[W.catalog().styles.findIndex(x=>x.id===s.style)]?.[1]??'';
 $('compatibility').textContent='';
 $('metroToggle').setAttribute('aria-pressed',String(s.metro));$('metroToggle').textContent=s.metro?'关闭节拍器':'开启节拍器';$('metroVolume').value=s.metroVolume;$('metroVolumeValue').textContent=s.metroVolume+'%';
 const pk=s.tonic+'/'+s.scale;if(pk!==pianoKey){pianoKey=pk;$('piano').replaceChildren(...Array.from({length:14},(_,i)=>{const midi=R.pianoMidi(s,i),b=document.createElement('button');b.type='button';b.dataset.index=i;b.textContent=names[midi%12]+(Math.floor(midi/12)-1);const small=document.createElement('small');small.textContent=(i%7+1)+' · '+D.pianoLabels[i];b.append(small);b.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}W.hold(i,'p'+e.pointerId)};const up=e=>W.release(i,'p'+e.pointerId);b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up;b.onclick=async e=>{if(e.detail!==0)return;const owner=Symbol('piano-button');await W.hold(i,owner);setTimeout(()=>W.release(i,owner),180)};return b}))}
 Array.from($('piano').children).forEach((b,i)=>{b.classList.toggle('pressed',state.held.includes(i));b.classList.toggle('demo-key',p?.part==='midi'&&s.demoMelody&&R.pianoMidi(s,i)===highlight&&(W.debug.context?.currentTime??0)<highlightUntil);b.setAttribute('aria-pressed',String(state.held.includes(i)))});
 $('lessonSelect').value=s.lesson;$('demoMelody').checked=s.demoMelody;$('demoChords').checked=s.demoChords;
 const l=D.lessons[s.lesson];$('lessonSummary').textContent=l.title.replace('_',' · ')+' ｜ C 大调 · 4/4 · '+l.bpm+' BPM · '+l.bars+' 小节';
 if(scoreKey!==String(s.lesson)){scoreKey=String(s.lesson);$('lessonBars').replaceChildren(...Array.from({length:l.bars},(_,bar)=>{const card=document.createElement('article');card.dataset.bar=bar;const title=document.createElement('strong');title.textContent='第 '+(bar+1)+' 小节 · '+l.chords.filter(c=>c.start>=bar*4&&c.start<(bar+1)*4).map(c=>(c.start%4+1)+'拍 '+c.name+' ['+({C:'Z',F:'V',G7:','}[c.name]??'')+']').join(' → ');card.append(title);l.melody.forEach(([at,d,midi],index)=>{if(at<bar*4||at>=(bar+1)*4)return;const span=document.createElement('span');span.dataset.note=index;const degree=[0,2,4,5,7,9,11].indexOf(midi%12),key=degree+7*(Math.floor(midi/12)-4);span.textContent=(degree+1)+(midi>=72?'̇':'')+' '+(D.pianoLabels[key]??'')+' · '+Math.round(d*2)/2+'拍';card.append(span)});return card}))}
 const isMidi=p?.part==='midi';$('lessonProgress').value=isMidi?state.demoBeat/(l.bars*4)*100:state.demoBeat>=l.bars*4?100:0;
 $('lessonNow').textContent=isMidi?'正在示范 · 第 '+(Math.floor(state.demoBeat/4)+1)+' / '+l.bars+' 小节 · '+(state.demoChord?.name??''):state.demoBeat>=l.bars*4?'示范已完成':'示范未播放';
 Array.from($('lessonBars').children).forEach((card,i)=>card.classList.toggle('active',isMidi&&i===Math.floor(state.demoBeat/4)));
 $('lessonBars').querySelectorAll('[data-note]').forEach(el=>el.classList.toggle('active',isMidi&&+el.dataset.note===highlightIndex));
}
let highlightIndex=-1;
window.ChordUI={render};window.addEventListener('workstation',e=>{if(e.detail.type==='midi-highlight'){highlight=e.detail.midi;highlightUntil=e.detail.until;highlightIndex=e.detail.index;render()}if(e.detail.type==='error')$('playStatus').textContent=e.detail.message});
function editing(e){return e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable="true"]')}
window.addEventListener('keydown',e=>{if(editing(e)||e.repeat)return;const i=D.pianoCodes.indexOf(e.code),c=D.chordCodes.indexOf(e.code);if(e.code==='Space'){if(e.target.closest?.('button,a,summary,[role="button"]'))return;e.preventDefault();command('stop')}else if(i>=0){e.preventDefault();W.hold(i,'k'+e.code)}else if(c>=0){e.preventDefault();command('chord',c)}});
window.addEventListener('keyup',e=>{const i=D.pianoCodes.indexOf(e.code);if(i>=0)W.release(i,'k'+e.code)});
render();
})();
