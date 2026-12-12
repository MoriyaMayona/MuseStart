declare module '*?raw' { const content:string;export default content; }
declare module '*.mjs' { export const PushToTalk:any; export function spokenMusic(text:string):string; export function spokenMeter(text:string):string; export function pcmBase64(frame:Int16Array):string; }
interface Window {
  DM:any; ChordRules:any; LegacyPatterns:any; MeterGroove:any; SampleBank:any; ChordData:any;
  MeloStart:any;
}

