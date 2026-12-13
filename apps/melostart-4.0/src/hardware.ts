export const hardwareButtons = ["audition-open-hat","audition-closed-hat","audition-clap","audition-kick","manual","preset1","preset2","preset3","assistant","record","play"] as const;
export type HardwareButton = typeof hardwareButtons[number];
export interface HardwareHooks {piano:(index:number,pressed:boolean)=>unknown;matrix:(bits:string)=>unknown;chord:(index:number)=>unknown;status:(text:string)=>void;fault:()=>void;encoder?:(number:number,delta:number)=>void;button?:(control:HardwareButton,pressed:boolean)=>void;encoderSwitch?:(number:number,pressed:boolean)=>void;}
/** AllMCP melody-state is already ordered 1..14; only legacy D32 reverses columns. */
export class HardwareDecoder {
 melody:string|null=null;
 held=new Set<HardwareButton>();
 hooks:HardwareHooks;
 constructor(hooks:HardwareHooks){this.hooks=hooks;}
 reset(){this.held.clear();if(this.melody)for(let i=0;i<14;i++)if(this.melody[i]==='1')this.hooks.piano(i,false);this.melody=null;}
 receive(line:string){
  if(line.startsWith('D32,')&&/^[01]{32}$/.test(line.slice(4))){const bits=line.slice(4);this.hooks.matrix(Array.from({length:4},(_,r)=>bits.slice(r*8,r*8+8).split('').reverse().join('')).join(''));return;}
  let message:any;try{message=JSON.parse(line);}catch{return;}
  if(!message||typeof message!=='object')return;
  if(message.type==='melody-state'&&/^[01]{14}$/.test(message.bits)){
   const previous=this.melody;this.melody=message.bits;
   if(previous!==null)for(let i=0;i<14;i++)if(previous[i]!==message.bits[i])this.hooks.piano(i,message.bits[i]==='1');
  }else if(message.type==='matrix'&&/^[01]{32}$/.test(message.bits))this.hooks.matrix(message.bits);
  else if(message.type==='chord'&&Number.isInteger(message.number)&&message.number>=1&&message.number<=8&&message.pressed!==false)this.hooks.chord(message.number-1);
  else if(message.type==='encoder'&&Number.isInteger(message.number)&&message.number>=1&&message.number<=7&&Number.isInteger(message.delta)&&message.delta!==0&&Math.abs(message.delta)<=64)this.hooks.encoder?.(message.number,message.delta);
  else if(message.type==='encoder-switch'&&Number.isInteger(message.number)&&message.number>=1&&message.number<=7&&typeof message.pressed==='boolean')this.hooks.encoderSwitch?.(message.number,message.pressed);
  else if(message.type==='button'&&hardwareButtons.includes(message.control)&&typeof message.pressed==='boolean'){const control=message.control as HardwareButton;if(this.held.has(control)===message.pressed)return;if(message.pressed)this.held.add(control);else this.held.delete(control);this.hooks.button?.(control,message.pressed);}
  else if(message.type==='extra-fault'){this.reset();this.hooks.fault();this.hooks.status('MCP分支读取失败：'+message.board+'，琴键已释放，请检查接线。');}
 }
}
export class SerialController {
 port:any=null;reader:any=null;decoder:HardwareDecoder;epoch=0;
 constructor(hooks:HardwareHooks){this.decoder=new HardwareDecoder(hooks);}
 async connect(){
  const serial=(navigator as any).serial;if(!serial)throw Error('此浏览器不支持Web Serial，请在桌面Chrome或Edge打开同一地址。');
  if(this.port){await this.disconnect();return;}
  const port=await serial.requestPort();await port.open({baudRate:115200});this.port=port;const token=++this.epoch;
  this.decoder.hooks.status('整机ESP32已连接 · 115200 · 等待14琴键与矩阵数据');
  void this.read(port,token);
 }
 async read(port:any,token:number){
  const text=new TextDecoder();let buffer='';const reader=port.readable.getReader();this.reader=reader;
  try{while(token===this.epoch){const {value,done}=await reader.read();if(done)break;buffer+=text.decode(value,{stream:true});if(buffer.length>65536)throw Error('串口数据过长');let at;while((at=buffer.indexOf('\n'))>=0){this.decoder.receive(buffer.slice(0,at).trim());buffer=buffer.slice(at+1);}}}
  catch(e){this.decoder.hooks.status('串口异常：'+(e as Error).message);}
  finally{reader.releaseLock();try{await port.close();}catch{}if(token===this.epoch){this.port=null;this.reader=null;this.decoder.reset();this.decoder.hooks.fault();this.decoder.hooks.status('整机已断开；按连接硬件重新连接。');}}
 }
 async disconnect(){this.epoch++;await this.reader?.cancel();this.reader=null;this.decoder.reset();this.decoder.hooks.fault();this.port=null;this.decoder.hooks.status('硬件已断开，琴键已释放。');}
}
