import {pulse} from '../haptics/feedback.js';
let ctx;
export function unlock() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (AudioContext) { ctx ||= new AudioContext(); ctx.resume().catch(()=>{}); }
}
export function touch(kind) {
  pulse(kind);
  if (!ctx || ctx.state !== 'running') return;
  const [freq,time,level] = {wheel:[2100,.019,.09],button:[850,.043,.15],toggle:[1450,.055,.13],lift:[240,.05,.06],land:[115,.12,.17]}[kind];
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*time),ctx.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++){
    const t=i/ctx.sampleRate;
    data[i]=level*Math.exp(-6*t/time)*(Math.sin(2*Math.PI*freq*t)+.7*(Math.random()*2-1));
  }
  const hit=ctx.createBufferSource();hit.buffer=buffer;hit.connect(ctx.destination);hit.start();hit.onended=()=>hit.disconnect();
}
