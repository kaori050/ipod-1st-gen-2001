import React,{Component,useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas} from '@react-three/fiber';
import * as T from 'three';
import {Pod,tracks,type Button} from './os/os';
import {Soundscape} from './audio/audio';
import {Haptics} from './haptics/haptics';
import type {Input} from './ipod/model';
import {World} from './scene/world';
import {Compat} from './scene/compat';
import './style.css';
class SceneBoundary extends Component<{fallback:React.ReactNode;children:React.ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?this.props.fallback:this.props.children}
}
function App(){
 const [pod]=useState(()=>new Pod()),[sound]=useState(()=>new Soundscape()),[haptics]=useState(()=>new Haptics());
 const [started,start]=useState(false),[revision,setRev]=useState(0);
 const [webgl]=useState(()=>{try{const ctx=document.createElement('canvas').getContext('webgl2');if(!ctx)return false;ctx.getExtension('WEBGL_lose_context')?.loseContext();return true}catch{return false}});
 const timers=useRef<ReturnType<typeof setTimeout>[]>([]),fired=useRef(false),stage=useRef<HTMLElement>(null);
 const change=()=>setRev(r=>r+1);
 const [input]=useState<Input>(()=>{
  const keys=new Set<Button>();
  const clear=()=>{timers.current.forEach(clearTimeout);timers.current=[]};
  function combo(){
   clear();if(pod.locked||!keys.has('menu')||!keys.has('select'))return;
   const diag=keys.has('prev');
   timers.current.push(setTimeout(()=>{
    if(!keys.has('menu')||!keys.has('select')||(diag&&!keys.has('prev')))return;
    fired.current=true;if(diag){pod.push('Diagnostics');sound.foley('seek')}else{pod.stack=[{id:'iPod',index:0}];pod.playing=false;pod.elapsed=0;pod.boot=2.1;sound.boot()}change();
   },diag?350:3000));
  }
  const i:Input={held:keys,angle:0,enabled:false,
   down(b){if(!i.enabled||keys.has(b)||pod.locked)return;keys.add(b);combo();if(pod.clicker)sound.foley(b==='select'?'selectDown':'ringDown',-.22);haptics.play(b==='select'?'select':'ring');change()},
   up(b){if(!keys.has(b))return;const chord=keys.has('menu')&&keys.has('select');keys.delete(b);
    if(!fired.current&&!chord){const p=pod.page.id;if(pod.clicker)sound.foley(b==='select'?'selectUp':'ringUp',-.22);pod.press(b);if(p!=='Now Playing'&&pod.page.id==='Now Playing')sound.foley('seek',-.13,.035)}
    else if(chord)fired.current=true;
    if(!keys.size)fired.current=false;combo();change();
   },
   move(n){if(!i.enabled||pod.locked||pod.boot)return;i.angle-=n*.204;const k=Math.min(12,Math.abs(n));
    for(let j=0;j<k;j++){pod.move(Math.sign(n));if(pod.clicker)sound.foley('wheel',-.25,j*.024)}
    if(k===1)haptics.play('wheel');
    else if(k>1){haptics.play('wheel');for(let j=1;j<k;j++)setTimeout(()=>haptics.play('wheel'),j*24)}
    change();
   }
  };return i;
 });
 useEffect(()=>{
  const keys:Record<string,Button>={Escape:'menu',Backspace:'menu',m:'menu',Enter:'select',' ':'play',ArrowLeft:'prev',ArrowRight:'next'};
  function down(e:KeyboardEvent){
   if(!input.enabled||e.altKey||e.ctrlKey||e.metaKey||((e.key===' '||e.key==='Enter')&&e.target instanceof HTMLButtonElement))return;
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();input.move(e.key==='ArrowDown'?1:-1);return}
   const b=keys[e.key];if(b){e.preventDefault();if(!e.repeat)input.down(b)}
  }
  function up(e:KeyboardEvent){const b=keys[e.key];if(b&&input.held.has(b)){e.preventDefault();input.up(b)}}
  const blur=()=>{timers.current.forEach(clearTimeout);input.held.clear();fired.current=false};
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
  return()=>{blur();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)};
 },[input]);
 const enter=()=>{sound.unlock();haptics.unlock();input.enabled=true;sound.boot();start(true);requestAnimationFrame(()=>stage.current?.focus())};
 const compat=<Compat pod={pod} input={input} sound={sound} haptics={haptics} onChange={change}/>;
 return <main className="space" ref={stage} tabIndex={-1} aria-label="Tactile iPod and FireWire experience">
  <div className="render" inert={!started}>
   {webgl?<SceneBoundary fallback={compat}><Canvas dpr={[1,1.55]} shadows camera={{near:.08,far:48,fov:32,position:[2.55,6.25,8.75]}} gl={{alpha:false,antialias:true,powerPreference:'high-performance',toneMapping:T.ACESFilmicToneMapping,toneMappingExposure:1.04}} fallback={compat}>
    <World pod={pod} input={input} sound={sound} haptics={haptics} onChange={change}/>
   </Canvas></SceneBoundary>:compat}
  </div>
  <div className="vignette" aria-hidden="true"/>
  {!started&&<div className="entry"><button type="button" onClick={enter}>Start</button></div>}
  {started&&<p className="sr-only" aria-live="polite" data-revision={revision}>Screen: {pod.title}. {pod.playing?tracks[pod.track][1]:pod.entries()[pod.page.index]?.label}. {pod.charging?'Charging.':''} {pod.locked?'Hold is on.':''}</p>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
