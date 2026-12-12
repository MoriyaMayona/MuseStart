export const pianoCodes=['Tab','KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP','BracketLeft','BracketRight','Backslash'];
export const chordCodes=['KeyZ','KeyX','KeyC','KeyV','KeyB','KeyN','KeyM','Comma'];
export function keyboardMapping(code:string):{kind:'piano'|'chord';index:number}|null{
 const piano=pianoCodes.indexOf(code);if(piano>=0)return {kind:'piano',index:piano};
 const chord=chordCodes.indexOf(code);return chord>=0?{kind:'chord',index:chord}:null;
}
