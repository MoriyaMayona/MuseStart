export type Mode='onboarding'|'performanceLesson'|'theoryLesson'|'multitrack'|'free'|'personalCoach';
export type Transport='stopped'|'playing'|'paused'|'countIn'|'recording'|'finalizing';
export interface State {mode:Mode;transport:Transport;holding:boolean;generation:number;pending:null|{mode:Mode;chapter:string|null};}
export type Action={type:'R'|'P'|'assistantDown'|'assistantUp'|'finalized'|'naturalEnd'|'disconnect'|'performed'}|{type:'propose';mode:Mode;chapter:string|null};
export interface Transition {state:State;effect:string;}
export function initialState():State{return {mode:'free',transport:'stopped',holding:false,generation:0,pending:null};}
export function transition(current:State,action:Action,prepared=false):Transition{
  const state=structuredClone(current);let effect='none';
  if(action.type==='assistantDown'){
    if(state.holding)return {state,effect};
    state.holding=true;state.generation++;state.pending=null;
    effect=state.transport==='recording'?'sealDraftThenCapture':'capture';
    state.transport=state.transport==='recording'?'finalizing':state.transport==='playing'?'paused':state.transport==='countIn'?'stopped':state.transport;
  }else if(action.type==='assistantUp'){
    if(state.holding){state.holding=false;effect='closeCaptureThenSubmit';}
  }else if(action.type==='disconnect'){
    effect=state.transport==='recording'?'sealDraft':'silence';state.holding=false;state.generation++;state.pending=null;state.transport=effect==='sealDraft'?'finalizing':'stopped';
  }else if(action.type==='propose'){
    if(state.transport!=='stopped')effect='waitForSafeNavigation';
    else{state.pending={mode:action.mode,chapter:action.chapter};effect='announceNavigation';}
  }else if(action.type==='performed')state.pending=null;
  else if(action.type==='finalized'){if(state.transport==='finalizing')state.transport='stopped';}
  else if(action.type==='naturalEnd'){
    if(state.transport==='recording'){state.transport='finalizing';effect='sealAndAdopt';}
    else if(state.transport==='playing')state.transport='stopped';
  }else if(action.type==='R'){
    if(state.holding)effect='releaseAssistantFirst';
    else if(state.transport==='finalizing')effect='waitForSave';
    else if(state.transport==='recording'){state.transport='finalizing';effect='sealAndAdopt';}
    else if(state.transport==='countIn'){state.transport='stopped';effect='cancelCountIn';}
    else{state.pending=null;state.transport='stopped';if(prepared){state.transport='countIn';effect='startCountIn';}else effect='prepareRecording';}
  }else if(action.type==='P'){
    if(state.holding)effect='releaseAssistantFirst';
    else if(state.transport==='recording'||state.transport==='countIn'||state.transport==='finalizing')effect='recordingOwnsTransport';
    else if(state.pending&&state.transport==='stopped'){state.mode=state.pending.mode;state.pending=null;state.generation++;effect='enterLesson';}
    else if(state.transport==='playing'){state.transport='paused';effect='pause';}
    else{state.transport='playing';effect='play';}
  }
  return {state,effect};
}
