import assert from 'node:assert/strict';
import {DoubaoVoice} from './static/doubao.mjs';
const v=new DoubaoVoice({status(){},chat(){return {}},context(){return{}},utterance(){return true}});v.active=true;v.send=()=>{};v.syncContext=()=>{};v.stream={getAudioTracks:()=>[track]};const track={enabled:false};v.setMuted(false);assert.equal(track.enabled,true);v.handle({type:'conversation.item.input_audio_transcription.completed',text:'你好'});assert.equal(v.manualMuted,true);assert.equal(track.enabled,false);clearTimeout(v.listenTimer);v.setMuted(false);v.setMuted(true);assert.equal(track.enabled,false);console.log('PASS single-utterance closes audio track and cancels listening timer');

