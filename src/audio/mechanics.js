import {pulse} from '../haptics/feedback.js';

// Fundamental (Hz), decay (seconds), level, noise mix and latch rebound delay.
const voices={
  wheel:[460,.032,.075,.27,0], button:[320,.058,.13,.31,.013],
  select:[230,.070,.15,.22,.018], toggle:[375,.078,.115,.38,.032],
  lift:[185,.083,.086,.65,0], land:[108,.145,.17,.34,.019],
  plug:[255,.115,.135,.48,.045], unplug:[290,.086,.105,.52,.025],
  jack:[410,.056,.09,.28,.017]
};
let ctx,output,lastWheel=-1;
const samples=new Map();
export function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  if(!ctx){
    ctx=new Audio();output=ctx.createDynamicsCompressor();
    output.threshold.value=-16;output.ratio.value=3;output.connect(ctx.destination);
  }
  ctx.resume().catch(()=>{});
}
function sample(kind,variant){
  const key=kind+variant;
  if(samples.has(key))return samples.get(key);
  const [base,duration,level,noise,rebound]=voices[kind];
  const rate=ctx.sampleRate,pitch=base*(.955+variant*.023);
  const buffer=ctx.createBuffer(1,Math.ceil(duration*rate),rate),data=buffer.getChannelData(0);
  const envelope=t=>t<=0?0:(1-Math.exp(-t/.0018))*Math.exp(-7*t/duration);
  let grain=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate,phase=2*Math.PI*pitch*t;
    grain+=.12*((2*Math.random()-1)-grain);
    const body=.65*Math.sin(phase)+.19*Math.sin(phase*1.63);
    const tail=rebound ? .31*Math.sin(phase*.83)*envelope(t-rebound) : 0;
    data[i]=level*((body*(1-noise)+grain*3*noise)*envelope(t)+tail)*Math.min(1,(duration-t)/.004);
  }
  samples.set(key,buffer);return buffer;
}
export function touch(kind){
  if(!ctx||ctx.state!=='running'){pulse(kind);return;}
  if(kind==='wheel'){
    if(ctx.currentTime-lastWheel<.038)return;
    lastWheel=ctx.currentTime;
  }
  pulse(kind);
  const hit=ctx.createBufferSource();
  hit.buffer=sample(kind,Math.floor(Math.random()*5));
  hit.playbackRate.value=.98+Math.random()*.04;
  hit.connect(output);hit.start();hit.onended=()=>hit.disconnect();
}
