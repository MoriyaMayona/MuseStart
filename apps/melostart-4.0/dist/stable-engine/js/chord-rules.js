/* Adapted from original chord workbench. No independent transport. */
window.ChordRules=(()=>{const short=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const modes={'大调':[0,2,4,5,7,9,11],'自然小调':[0,2,3,5,7,8,10],'和声小调':[0,2,3,5,7,8,11],'多利亚':[0,2,3,5,7,9,10],'混合利底亚':[0,2,4,5,7,9,10],'利底亚':[0,2,4,6,7,9,11],'弗里几亚':[0,1,3,5,7,8,10],'洛克里亚':[0,1,3,5,6,8,10]};
const qualities={'大三和弦':[0,4,7],'小三和弦':[0,3,7],'减三和弦':[0,3,6],'增三和弦':[0,4,8],'属七和弦':[0,4,7,10],'大七和弦':[0,4,7,11],'小七和弦':[0,3,7,10],'半减七和弦':[0,3,6,10],'减七和弦':[0,3,6,9],'挂二和弦':[0,2,7],'挂四和弦':[0,5,7],'六和弦':[0,4,7,9]};
const suffix={'0,4,7':'','0,3,7':'m','0,3,6':'dim','0,4,8':'aug','0,4,7,10':'7','0,4,7,11':'maj7','0,3,7,10':'m7','0,3,6,10':'m7♭5','0,3,6,9':'dim7','0,2,7':'sus2','0,5,7':'sus4','0,4,7,9':'6','0,3,7,11':'m(maj7)','0,4,8,11':'augMaj7'};
function tick(s,t){if($('meter').value!=='4/4'){adaptedTick(s,t);return;}let c=chords[active],beat=60/+$('bpm').value,root=48+c.root+(c.octave||0),bass=36+c.bass+(c.octave||0),notes=c.intervals.map(n=>root+n);const note=(n,d=.65,v=.6)=>sound(n,t,d*beat,v),lh=(n=bass,d=.65)=>note(n,d,.7),rh=(d=.6)=>notes.forEach(n=>note(n,d));switch(style){case 0:if(s===0){lh(bass,3.88);note(bass+12,3.88,.7)}if(s%2===0)rh(.9);break;case 1:if(s===0){lh(bass,3.88);note(bass+12,3.88,.7)}(s%2===0?notes.slice(1):notes.slice(0,1)).forEach(n=>note(n,.45));break;case 2:if(s%2===0)lh(bass+[0,c.intervals[1],c.intervals[2],9][s/2],.9);if(s===0){rh(.70);notes.forEach(n=>sound(n,t+.75*beat,.20*beat,.6))}break;case 3:if(s%2===0)lh(bass,s===6?.70:.9);else rh(.22);if(s===6)sound(bass,t+.75*beat,.20*beat,.7);break;case 4:if(s===0){lh(bass,.9);note(bass+12,.9,.7)}if(s%2)rh(.45);break;case 5:if(s===0){if(!hipCarry){note(root-2,.23);note(bass+10,.23)}sound(root-1,t+.25*beat,.23*beat,.6);sound(bass+11,t+.25*beat,.23*beat,.7)}if(s===1){note(root,.45);note(bass+12,.45)}if([2,3,4,5,6].includes(s))rh(.45);if(s===2){lh(bass,1.95);note(bass+12,1.95,.7)}if(s===7){note(root-2,.73);note(bass+10,.73);hipCarry=true}break;case 6:if(s%2===0){const base=(s===0||s===4)?36+c.root+(c.octave||0):48+c.root+(c.octave||0);for(let j=0;j<3;j++)sound(base+c.intervals[j],t+j*beat/3,beat*.30,.5)}break;case 7:if([0,1,3,5].includes(s))lh(bass+(s===0?0:12),.45);if(s===2){rh(.70);notes.forEach(n=>sound(n,t+.75*beat,.45*beat,.6))}if(s===4)notes.forEach(n=>sound(n,t+.25*beat,.70*beat,.6));if(s===6)rh(.95);break;case 8:if(s%2===0)lh(bass+[0,2,c.intervals[1],c.intervals[2]][s/2],.9);if(s===1)rh(.45);if(s===4)rh(.9);break;case 9:if(s===0||s===4)lh(bass+(s===4?7:0),1.95);if(s===0||s===2)rh(.95);if(s===5)rh(.45);break}}

function meterConfig(){const [n,d]=$('meter').value.split('/').map(Number);return {n,d,compound:d===8&&n%3===0,pulses:d===8?(n%3===0?n/3:n/2):n}}
function adaptedTick(s,t){if(s%2)return;const m=meterConfig(),p=s/2,N=m.pulses,b=60/+$('bpm').value,c=chords[active],r=48+c.root+(c.octave||0),low=36+c.bass+(c.octave||0),sub=m.compound?1/3:1/2,off=m.compound?2/3:1/2,remain=N-p;
 const emit=(n,offset=0,duration=.8,v=.6)=>{duration=Math.min(duration,remain-offset);if(duration>0)sound(n,t+offset*b,duration*b,v)};
 const bass=(offset=0,interval=0,d=.85)=>emit(low+interval,offset,d,.7);
 const chord=(offset=0,d=.8)=>c.intervals.forEach(n=>emit(r+n,offset,d,p===0?.67:.6));
 switch(style){
 case 0:if(p===0){bass(0,0,N-.05);bass(0,12,N-.05)}chord(0,.9);break;
 case 1:if(p===0){bass(0,0,N-.05);bass(0,12,N-.05)}c.intervals.slice(1).forEach(n=>emit(r+n,0,sub*.9));if(m.compound)emit(r,sub,sub*.9);emit(r,off,sub*.9);break;
 case 2:bass(0,[0,c.intervals[1],c.intervals[2],9][p%4]);if(p===0){chord(0,.7);chord(.75,.2)}break;
 case 3:bass(0,0,p===N-1?.7:.9);chord(off,sub*.8);if(p===N-1)bass(.75,0,.2);break;
 case 4:if(p===0){bass(0,0,.9);bass(0,12,.9)}chord(off,sub*.9);break;
 case 5:if(p===0){for(const [o,n,d] of [[0,-2,.23],[.25,-1,.23],[.5,0,.45]]){emit(r+n,o,d);emit(low+12+n,o,d,.7)}}else{if(p===1){bass(0,0,N-1.1);bass(0,12,N-1.1)}chord(0,sub*.9);if(p===N-1){emit(r-2,off,sub*.9);emit(low+10,off,sub*.9,.7)}else chord(off,sub*.9)}break;
 case 6:for(let j=0;j<3;j++)emit((p%2===0?low:r)+c.intervals[j],j/3,.3,.5);break;
 case 7:if(p===0){bass(0,0,sub*.9);bass(off,12,sub*.9)}else{if(p<N-1)bass(off,12,sub*.9);if(p===1){chord(0,.7);chord(.75,Math.min(.5,remain-.75))}else if(p===N-1)chord(0,.9);else chord(.25,.7)}break;
 case 8:bass(0,[0,2,c.intervals[1],c.intervals[2]][p%4]);if(p===0)chord(off,sub*.9);else if(p%2===0||N===2)chord(0,.9);break;
 case 9:{const split=Math.ceil(N/2);if(p===0)bass(0,0,split-.05);if(p===split)bass(0,7,N-split-.05);if(p===0)chord(0,.9);else if(p===N-1)chord(off,sub*.9);else if(p%2)chord(0,.9);break;}
 }
}

let host, chords, active=0,style=0,hipCarry=false;
const $=id=>({value:id==='bpm'?host.bpm:host.meter});
function sound(...args){host.sound(...args)}
const offsets={'大调':0,'自然小调':3,'和声小调':3,'多利亚':10,'混合利底亚':5,'利底亚':7,'弗里几亚':8,'洛克里亚':1};
function noteNames(s){const scale=modes[s.scale],tonic=s.tonic,rel=(tonic+offsets[s.scale])%12,flats=[1,3,5,8,10].includes(rel);const names=flats?['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B']:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];const letters='CDEFGAB',natural=[0,2,4,5,7,9,11],start=letters.indexOf(names[tonic][0]);scale.forEach((n,i)=>{const letter=(start+i)%7,pc=(tonic+n)%12,d=(pc-natural[letter]+18)%12-6;names[pc]=letters[letter]+(d>0?'♯'.repeat(d):'♭'.repeat(-d))});return names}
function make(root,intervals,bass=root,names=short){return {root,intervals:[...intervals],bass,name:names[root]+(suffix[intervals.join(',')]??'('+intervals.join('·')+')')+(bass!==root?'/'+names[bass]:'')}}
function harmony(s,degree){const names=noteNames(s);if(degree===7){const root=s.customRoot??0,ints=s.style==='funk'?[0,4,7,10]:qualities[s.customType||'大三和弦'];const inversion=Math.min(s.customInversion||0,ints.length-1);const bass=s.customBass==null||s.customBass==='auto'?(root+ints[inversion])%12:+s.customBass;return {...make(root,ints,bass,names),inversion}}
 const scale=modes[s.scale],root=(s.tonic+scale[degree])%12;let ints=Array.from({length:s.extension},(_,j)=>{const k=degree+j*2;return scale[k%7]+12*Math.floor(k/7)-scale[degree]});if(s.style==='funk')ints=[0,4,7,10];return make(root,ints,root,names)}
function signature(s){const relative=(s.tonic+offsets[s.scale])%12,table={0:[0,''],1:[-5,'B♭ E♭ A♭ D♭ G♭'],2:[2,'F♯ C♯'],3:[-3,'B♭ E♭ A♭'],4:[4,'F♯ C♯ G♯ D♯'],5:[-1,'B♭'],6:[6,'F♯ C♯ G♯ D♯ A♯ E♯'],7:[1,'F♯'],8:[-4,'B♭ E♭ A♭ D♭'],9:[3,'F♯ C♯ G♯'],10:[-2,'B♭ E♭'],11:[5,'F♯ C♯ G♯ D♯ A♯']},[n,acc]=table[relative];return noteNames(s)[s.tonic]+' '+s.scale+' ｜ 调号：'+(n===0?'无升降号':Math.abs(n)+' 个'+(n>0?'升号':'降号')+'（'+acc+'）')+(s.scale==='和声小调'?'；第七级另加临时升号':'')}
function pianoMidi(s,index){return 48+s.tonic+modes[s.scale][index%7]+12*Math.floor(index/7)}
return {modes,qualities,harmony,noteNames,signature,pianoMidi,make,emit(s,c,halfBeat,time,sound){host={bpm:s.bpm,meter:s.meter,sound};chords=[c];style=DM.grooves.STYLES.findIndex(x=>x.id===s.style);tick(halfBeat,time)},reset(){hipCarry=false}};
})();
