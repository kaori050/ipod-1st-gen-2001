import {Pod} from '../os/os';
export class Sound {
 ctx?:AudioContext; master?:GainNode; music?:GainNode; last=-1; sig=''; voices=new Set<OscillatorNode>();
 open(){try{if(!this.ctx){this.ctx=new AudioContext();this.master=this.ctx.createGain();this.master.gain.value=.5;this.master.connect(this.ctx.destination);this.music=this.ctx.createGain();this.music.connect(this.master)}if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})}catch{/* audio unsupported */}}
 tone(freq:number,dur:number,level:number,type:OscillatorType='sine',offset=0,end?:number,toMusic=false){
  const c=this.ctx;if(!c||!this.master)return;
  const t=c.currentTime+offset,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=freq;
  if(end)o.frequency.exponentialRampToValueAtTime(end,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+Math.min(.012,dur/4));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g);g.connect(toMusic?this.music!:this.master);
  if(toMusic){this.voices.add(o);o.onended=()=>this.voices.delete(o)}
  o.start(t);o.stop(t+dur+.01);
 }
 click(){this.tone(2360,.019,.19,'triangle',0,880);this.tone(310,.016,.075,'sine',0,135)}
 connect(incoming:boolean){[incoming?440:500,incoming?659:325].forEach((n,i)=>this.tone(n,.14,.08,'sine',i*.047))}
 boot(){this.tone(67,.6,.11,'triangle',0,215);this.tone(190,.41,.035,'sine',.17,260)}
 play(m:Pod){
  if(!this.ctx||!this.music)return;
  const sig=m.track+':'+m.playing; const speed=4.8+(m.track%5)*.24;
  const step=Math.floor(m.elapsed*speed);
  if(sig!==this.sig||Math.abs(this.last-step)>3){
   this.voices.forEach(o=>{try{o.stop()}catch{/* ended */}});this.voices.clear();this.last=-1;this.sig=sig;
  }
  this.music.gain.setTargetAtTime(m.volume,this.ctx.currentTime,.025);
  if(!m.playing||step===this.last)return;
  this.last=step;
  const chord=[0,5,3,7][Math.floor(step/16)%4],base=43+(m.track*5)%9+chord;
  const notes=[0,7,12,3,10,7,15,12];
  const hz=(n:number)=>440*Math.pow(2,(n-69)/12);
  if(step%2===0)this.tone(hz(base+12+notes[(step*3+m.track)%8]),.17,.23,m.track%3===0?'triangle':'sine',0,undefined,true);
  if(step%4===0){
   this.tone(hz(base),.32,.42,'triangle',0,undefined,true);
   this.tone(102,.13,.55,'sine',0,36,true);
  }
  if(step%4===2)this.tone(280,.045,.24,'triangle',0,118,true);
  if(step%8===0)[0,3,7].forEach((n,i)=>this.tone(hz(base+12+n),.44,.10,'sine',i*.01,undefined,true));
 }
}

export type Foley='wheel'|'ringDown'|'ringUp'|'selectDown'|'selectUp'|'hold'|'lift'|'land'|'cableLift'|'snap'|'pull'|'seek';
export class Soundscape extends Sound {
 room?:GainNode; private buffer?:AudioBuffer; private filterOut?:DynamicsCompressorNode;
 pond?:GainNode; private wind?:AudioBufferSourceNode; private power?:{osc:OscillatorNode;bus:GainNode};
 unlock(){
  this.open();
  const c=this.ctx;if(!c||!this.master||this.room)return;
  this.filterOut=c.createDynamicsCompressor();this.filterOut.threshold.value=-17;this.filterOut.ratio.value=3;
  this.master.disconnect();this.master.connect(this.filterOut);this.filterOut.connect(c.destination);
  this.room=c.createGain();this.room.gain.value=.42;this.room.connect(this.master);
  this.buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
  const a=this.buffer.getChannelData(0);let r=12405;
  for(let i=0;i<a.length;i++){r=(Math.imul(r,1664525)+1013904223)|0;a[i]=r/2147483648}
  const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=147;low.Q.value=.49;
  this.pond=c.createGain();this.pond.gain.value=.043;
  this.wind=c.createBufferSource();this.wind.buffer=this.buffer;this.wind.loop=true;this.wind.connect(low).connect(this.pond).connect(this.room);this.wind.start();
 }
 private noise(t:number,d:number,f:number,q:number,amp:number,pan:number,type:BiquadFilterType='bandpass'){
  const c=this.ctx;if(!c||!this.room||!this.buffer)return;
  const n=c.createBufferSource(),filter=c.createBiquadFilter(),shape=c.createGain(),p=c.createStereoPanner();
  n.buffer=this.buffer;filter.type=type;filter.frequency.value=f;filter.Q.value=q;
  const a=Math.max(t,c.currentTime+.002);shape.gain.setValueAtTime(.0001,a);shape.gain.exponentialRampToValueAtTime(amp,a+Math.min(d/4,.009));shape.gain.exponentialRampToValueAtTime(.0001,a+d);
  p.pan.value=Math.max(-.8,Math.min(.8,pan));
  n.connect(filter).connect(shape).connect(p).connect(this.room);n.start(a,Math.random());n.stop(a+d+.01);
 }
 foley(cue:Foley,pan=0,offset=0){
  if(!this.ctx)return;
  const t=this.ctx.currentTime+offset+.003;
  const hit=(d:number,f:number,q:number,a:number,delay=0,type:BiquadFilterType='bandpass')=>this.noise(t+delay,d,f,q,a,pan,type);
  const ping=(f:number,d:number,a:number,end?:number,delay=0)=>this.tone(f,d,a,'triangle',offset+delay,end);
  switch(cue){
   case 'wheel':hit(.021,4400,1.8,.24);ping(2550,.018,.105,1130);break;
   case 'ringDown':hit(.040,1150,.9,.42);ping(426,.037,.13,237);break;
   case 'ringUp':hit(.028,1770,1.6,.31);break;
   case 'selectDown':hit(.025,2950,2.1,.42);ping(825,.044,.18,380);break;
   case 'selectUp':hit(.023,3750,1.8,.28);ping(1260,.018,.08,930);break;
   case 'hold':hit(.059,1550,1.2,.35);hit(.024,5000,2,.44,.037);ping(760,.04,.11,430,.036);break;
   case 'lift':hit(.14,470,.67,.40);hit(.067,1500,.7,.21,.03);break;
   case 'land':hit(.21,172,.74,.56);hit(.126,900,.64,.20,.02);ping(114,.15,.13,64);break;
   case 'cableLift':hit(.17,710,.7,.27);hit(.048,2600,1.2,.18,.047);break;
   case 'snap':hit(.074,1210,1.4,.48);hit(.026,5300,2,.51,.025);ping(659,.22,.11,668,.065);ping(988,.28,.072,991,.127);break;
   case 'pull':hit(.077,1700,1,.29);ping(410,.13,.06,301);break;
   case 'seek':hit(.042,1900,2.5,.17);hit(.027,2800,1.4,.105,.041);break;
  }
 }
 charging(on:boolean){
  const c=this.ctx;if(!c||!this.room)return;
  if(on&&!this.power){
   const osc=c.createOscillator(),bus=c.createGain();osc.type='sine';osc.frequency.value=83;bus.gain.value=.0001;
   osc.connect(bus).connect(this.room);osc.start();bus.gain.setTargetAtTime(.028,c.currentTime,.25);this.power={osc,bus};
  }else if(!on&&this.power){
   this.power.bus.gain.setTargetAtTime(.0001,c.currentTime,.13);this.power.osc.stop(c.currentTime+.6);this.power=undefined;
  }
 }
}
