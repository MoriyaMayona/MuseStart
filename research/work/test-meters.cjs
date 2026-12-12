const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync('accompaniment/index.html','utf8');const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);const els={};function el(id){return els[id]??={value:({mode:'大调',extension:'3',tonic:'0',customRoot:'0',customType:'大三和弦',customBass:'auto',bpm:'90',meter:'4/4'})[id]??'',add(){},append(){},setAttribute(){},classList:{toggle(){},remove(){},add(){}}}}const sb={document:{getElementById:el,createElement:()=>el('x'+Math.random()),querySelector:el,querySelectorAll:()=>[],addEventListener(){}},window:{addEventListener(){}},Option:function(){},setTimeout(){},console};vm.createContext(sb);vm.runInContext(js,sb);vm.runInContext(`
if(chords.length!==8)throw Error('8 chord pads');if(pianoMidi(7)-pianoMidi(0)!==12)throw Error('octaves');if(pianoMidi(13)-pianoMidi(6)!==12)throw Error('upper scale');let count=0;active=0;ctx={currentTime:0};let ev=[];sound=(n,t,d)=>ev.push({n,t,d});
for(const meter of ['2/4','3/4','5/4','6/4','6/8','9/8','12/8']){
 $('meter').value=meter;const m=meterConfig(),b=60/90,end=m.pulses*b;
 for(style=0;style<10;style++){ev=[];for(let s=0;s<m.pulses*2;s++)tick(s,s*b/2);if(!ev.length)throw Error('Silent '+meter+' style '+style);for(const e of ev)if(!Number.isFinite(e.n)||e.d<=0||e.t+e.d>end+1e-8)throw Error('Timing '+meter+' style '+style);count++;}
}
$('meter').value='4/4';for(style=0;style<10;style++){ev=[];for(let s=0;s<8;s++)tick(s,s/3);if(!ev.length)throw Error('4/4 regression');count++;}
console.log('PASS: '+count+' style/meter combinations; finite pitches, positive durations, adapted notes contained within bars; 4/4 patterns produce audio events.');
`,sb);

vm.runInContext(`
for(let k=0;k<lessons.length;k++){
 const l=lessons[k];$('lessonSelect').value=String(k);demoEvents=[];l.melody.forEach((n,i)=>demoEvents.push({beat:n[0],notes:[[n[2],n[1]]],melody:i}));l.chords.forEach(c=>demoEvents.push({beat:c.start,notes:c.notes}));demoEvents.sort((a,b)=>a.beat-b.beat);demoIndex=0;demoBeat=0;demoRunning=true;let notes=[];sound=(n,t,d)=>notes.push({n,t,d});for(let j=0;j<l.bars*8;j++)scheduleDemo(j/3);const expected=l.melody.length+l.chords.reduce((a,c)=>a+c.notes.length,0);if(notes.length!==expected)throw Error('MIDI note loss');if(notes.some(n=>n.t<0||n.d<=0))throw Error('MIDI timing');if(l.melody.some(n=>lessonKey(n[2])==='—'))throw Error('Unmapped melody');
}
demoRunning=false;active=-1;metroOn=true;$('meter').value='6/8';let clicks=[];metroClick=(t,a)=>clicks.push(a);ctx={currentTime:0};next=0;step=0;scheduler();ctx.currentTime=2/3;scheduler();if(clicks.length!==2||clicks[0]!==true||clicks[1]!==false)throw Error('Compound metronome');console.log('PASS: both MIDI demos preserve every melody/chord note; all melody keys mapped; standalone 6/8 metronome accent.');
`,sb);
