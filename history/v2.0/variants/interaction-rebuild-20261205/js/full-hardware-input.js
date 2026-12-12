// Both controller firmwares feed the same public music settings.
(()=>{
 const values={
  tonic:Array.from({length:12},(_,index)=>index),
  meter:['2/4','3/4','4/4','5/4','6/4','6/8','9/8','12/8'],
  scale:Object.keys(window.ChordRules.modes),
 };
 function decode(msg){
  const positional=msg.type==='harmony-pot';
  if(!positional&&msg.type!=='setting')return null;
  const key=positional?msg.setting:msg.key;
  if(!Object.hasOwn(values,key))return null;
  const choices=values[key];
  if(positional){
   const percent=msg.position;
   if(!Number.isInteger(percent)||percent<0||percent>100)return null;
   return {key,value:choices[Math.round(percent*(choices.length-1)/100)],percent,positional};
  }
  if(!choices.includes(msg.value))return null;
  const percent=Number.isInteger(msg.raw)&&msg.raw>=0&&msg.raw<=4095?Math.round(msg.raw/4095*100):null;
  return {key,value:msg.value,percent,positional};
 }
 window.FullHardwareInput={decode};
})();
