export const MODES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],mixolydian:[0,2,4,5,7,9,10]};
export const MODE_NAMES={major:'大调',minor:'自然小调',dorian:'多利亚',mixolydian:'混合利底亚'};
export const NOTE_NAMES=['C','升C','D','降E','E','F','升F','G','降A','A','降B','B'];
export const QUALITIES={auto:null,major:[0,4,7],minor:[0,3,7],dim:[0,3,6],aug:[0,4,8],dom7:[0,4,7,10],maj7:[0,4,7,11],min7:[0,3,7,10]};
export const QUALITY_NAMES={auto:'调内三和弦',major:'大三',minor:'小三',dim:'减三',aug:'增三',dom7:'属七',maj7:'大七',min7:'小七'};
export function pitch(degree,tonic=0,mode='major',base=60){return base+tonic+MODES[mode][degree%7]+12*Math.floor(degree/7);}
export function chordNotes(slot,tonic=0,mode='major'){
 const degree=slot.degree??0,root=slot.root??pitch(degree,tonic,mode,48);
 let notes=slot.quality!=='auto'?QUALITIES[slot.quality].map(x=>root+x):[0,2,4].map(x=>pitch(degree+x,tonic,mode,48));
 for(let i=0;i<Math.min(slot.inversion??0,notes.length-1);i++)notes.push(notes.shift()+12);
 return notes;
}
export const makeDrums=()=>Array.from({length:4},()=>Array(16).fill(false));
export function newProject(){return {version:1,title:'我的四拍练习',bpm:88,tonic:0,mode:'major',drums:makeDrums(),melody:[],chords:[],slots:Array.from({length:8},(_,i)=>({degree:i%7,quality:'auto',inversion:0,pattern:'block',...(i===7?{root:58,quality:'major'}:{})}))};}
export function demoProject(){const p=newProject();p.title='初见四拍 · 原创教学示范';p.drums[3][0]=p.drums[3][8]=true;p.drums[2][4]=p.drums[2][12]=true;for(let i=0;i<16;i+=2)p.drums[1][i]=true;
 const degrees=[[0,2,4,2],[4,3,1,4],[5,4,2,0],[3,2,1,0]];
 degrees.forEach((a,bar)=>a.forEach((deg,i)=>p.melody.push({step:bar*16+i*4,duration:i===3?4:3,midi:pitch(deg)})));
 [0,4,5,3].forEach((slot,bar)=>p.chords.push({step:bar*16,duration:16,notes:chordNotes(p.slots[slot]),pattern:'block',slot}));return p;}
export function validateProject(p){
 if(!p||p.version!==1||!Number.isFinite(p.bpm)||p.bpm<40||p.bpm>180||!Number.isInteger(p.tonic)||p.tonic<0||p.tonic>11||!MODES[p.mode])return false;
 if(!Array.isArray(p.drums)||p.drums.length!==4||!p.drums.every(r=>Array.isArray(r)&&r.length===16&&r.every(x=>typeof x==='boolean')))return false;
 if(!Array.isArray(p.melody)||p.melody.length>512||!Array.isArray(p.chords)||p.chords.length>256)return false;
 const event=e=>Number.isInteger(e.step)&&e.step>=0&&e.step<64&&Number.isInteger(e.duration)&&e.duration>0&&e.duration<=64-e.step;
 if(!p.melody.every(e=>event(e)&&Number.isInteger(e.midi)&&e.midi>=24&&e.midi<=108))return false;
 if(!p.chords.every(e=>event(e)&&Array.isArray(e.notes)&&e.notes.length>=3&&e.notes.length<=4&&e.notes.every(n=>Number.isInteger(n)&&n>=12&&n<=108)&&(e.members===undefined||(Array.isArray(e.members)&&e.members.length===e.notes.length&&e.members.every(n=>Number.isInteger(n)&&n>=12&&n<=108)))&&['block','1535','13-35-35','up'].includes(e.pattern)))return false;
 return Array.isArray(p.slots)&&p.slots.length===8&&p.slots.every(s=>Number.isInteger(s.degree)&&s.degree>=0&&s.degree<7&&Object.hasOwn(QUALITIES,s.quality)&&Number.isInteger(s.inversion)&&s.inversion>=0&&s.inversion<=3&&['block','1535','13-35-35','up'].includes(s.pattern)&&(s.root===undefined||(Number.isInteger(s.root)&&s.root>=24&&s.root<=84)));
}
export function compareDrums(actual,target){const missing=[],extra=[];for(let r=0;r<4;r++)for(let i=0;i<16;i++){if(target[r][i]&&!actual[r][i])missing.push([r,i]);if(actual[r][i]&&!target[r][i])extra.push([r,i]);}return {missing,extra,ok:!missing.length&&!extra.length};}
export function midiBytes(p){
 const u16=n=>[(n>>8)&255,n&255],u32=n=>[(n>>24)&255,(n>>16)&255,(n>>8)&255,n&255];
 const vlq=n=>{let a=[n&127];while(n>>=7)a.unshift((n&127)|128);return a;};
 const ascii=s=>[...s].map(c=>c.charCodeAt(0));
 const track=events=>{events.sort((a,b)=>a.t-b.t||a.order-b.order);let prev=0,out=[];for(const e of events){out.push(...vlq(e.t-prev),...e.bytes);prev=e.t;}out.push(0,255,47,0);return [...ascii('MTrk'),...u32(out.length),...out];};
 const tempo=Math.round(60000000/p.bpm);const conductor=track([{t:0,order:0,bytes:[255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255]}]);
 const channels=[[],[],[]];const add=(c,step,dur,n,v=85)=>{channels[c].push({t:step*120,order:1,bytes:[0x90+(c===0?9:c-1),n,v]},{t:(step+dur)*120,order:0,bytes:[0x80+(c===0?9:c-1),n,0]});};
 for(let s=0;s<64;s++)p.drums.forEach((row,r)=>{if(row[s%16])add(0,s,1,[46,42,39,36][r]);});
 p.melody.forEach(e=>add(1,e.step,e.duration,e.midi));
 p.chords.forEach(e=>chordPattern(e).forEach(a=>add(2,a.step,a.duration,a.midi,65)));
 return new Uint8Array([...ascii('MThd'),...u32(6),...u16(1),...u16(4),...u16(480),...conductor,...channels.flatMap(track)]);
}
export function chordPattern(e){
 if(e.pattern==='block')return e.notes.map(midi=>({step:e.step,duration:e.duration,midi}));
 const groups=e.pattern==='1535'?[[0],[2],[1],[2]]:e.pattern==='13-35-35'?[[0],[1],[1,2],[1,2]]:e.notes.map((_,i)=>[i]);
 const ordered=e.members?e.members.map(n=>e.notes.find(x=>x%12===n%12)??n):e.notes;
 const result=[];for(let offset=0;offset<e.duration;offset+=4){const group=groups[Math.floor(offset/4)%groups.length];group.forEach(i=>result.push({step:e.step+offset,duration:Math.min(3,e.duration-offset),midi:ordered[i]}));}return result;
}
