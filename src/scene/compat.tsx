import {useEffect,useRef,useState} from 'react';
import {drawLCD} from '../os/lcd';
import type {Pod,Button} from '../os/os';
import type {Input} from '../ipod/model';
import type {Soundscape} from '../audio/audio';
import type {Haptics} from '../haptics/haptics';
export function Compat({pod,input,sound,haptics,onChange}:{pod:Pod;input:Input;sound:Soundscape;haptics:Haptics;onChange:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null),wheel=useRef<HTMLDivElement>(null),port=useRef<HTMLButtonElement>(null),cable=useRef<HTMLButtonElement>(null),desk=useRef<HTMLDivElement>(null);
 const [spin,setSpin]=useState<[number,number]>([-35,-16]),[lift,setLift]=useState(false);
 const [loose,setLoose]=useState<{x:number;y:number}|null>(null),[candidate,setCandidate]=useState(false);
 const grab=useRef<{id:number;x:number;y:number;a:number;b:number}|null>(null),turn=useRef<{id:number;a:number;carry:number}|null>(null),connect=useRef<number|null>(null);
 useEffect(()=>{
  let frame=0,last=performance.now();const ctx=ref.current?.getContext('2d');
  const tick=(t:number)=>{const dt=Math.min(.042,(t-last)/1000);last=t;pod.tick(dt);sound.play(pod);if(ctx)drawLCD(ctx,pod);frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[pod,sound]);
 useEffect(()=>{
  const el=wheel.current;let carry=0,stamp=0;
  const onWheel=(e:WheelEvent)=>{if(!input.enabled)return;e.preventDefault();const now=performance.now();if(now-stamp>180)carry=0;stamp=now;carry+=e.deltaY*(e.deltaMode===1?22:1);const n=Math.trunc(carry/26);if(n){input.move(n);carry-=n*26}};
  el?.addEventListener('wheel',onWheel,{passive:false});return()=>el?.removeEventListener('wheel',onWheel);
 },[input]);
 function angle(e:React.PointerEvent){const r=wheel.current!.getBoundingClientRect();return Math.atan2(e.clientY-r.y-r.height/2,e.clientX-r.x-r.width/2)}
 function center(el:HTMLElement){const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}}
 function pos(e:React.PointerEvent){const r=desk.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
 function portPos(){const c=center(port.current!);const r=desk.current!.getBoundingClientRect();return{x:c.x-r.x,y:c.y-r.y}}
 function setCharge(active:boolean){
  if(pod.charging===active)return;pod.charging=active;sound.foley(active?'snap':'pull',.35);sound.charging(active);
  if(active)haptics.play('cable');onChange();
 }
 const dock=pod.charging&&port.current?portPos():null;
 const end=(e:React.PointerEvent)=>{if(grab.current?.id!==e.pointerId)return;grab.current=null;setLift(false);setSpin([-35,-16]);sound.foley('land',-.24,.27)};
 return <div className="compat" ref={desk} aria-label="Interactive iPod and FireWire on a wooden desk">
  <div className={'prop '+(lift?'lifted':'')} style={{transform:'translate(-50%, -50%) translateY('+(lift?-58:0)+'px) rotateX('+spin[0]+'deg) rotateY('+spin[1]+'deg) rotateZ(-8deg)'}}
   onPointerDown={e=>{if(!input.enabled||(e.target as HTMLElement).closest('button,.compat-dial'))return;e.currentTarget.setPointerCapture(e.pointerId);grab.current={id:e.pointerId,x:e.clientX,y:e.clientY,a:spin[0],b:spin[1]};setLift(true);sound.foley('lift',-.25)}}
   onPointerMove={e=>{const g=grab.current;if(g?.id===e.pointerId)setSpin([g.a+(g.y-e.clientY)*.63,g.b+(e.clientX-g.x)*.69])}}
   onPointerUp={end} onPointerCancel={end}>
   <div className="prop-front"><div className="inset"><canvas ref={ref} width={160} height={128} aria-label="Monochrome iPod display"/></div>
    <div className="wheel" ref={wheel}>
     <div className="compat-dial" aria-label="Scroll wheel" style={{transform:'rotate('+(-input.angle)+'rad)'}}
      onPointerDown={e=>{if(!input.enabled)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);turn.current={id:e.pointerId,a:angle(e),carry:0}}}
      onPointerMove={e=>{const d=turn.current;if(d?.id!==e.pointerId)return;e.stopPropagation();let a=angle(e),n=a-d.a;if(n>Math.PI)n-=2*Math.PI;if(n< -Math.PI)n+=2*Math.PI;d.a=a;d.carry+=n;const ticks=Math.trunc(d.carry/.205);if(ticks){d.carry-=ticks*.205;input.move(ticks)}}}
      onPointerUp={e=>{e.stopPropagation();turn.current=null}} onPointerCancel={()=>{turn.current=null}}/>
     {([['menu','menu','Menu'],['prev','│◂◂','Previous track'],['select','','Select'],['next','▸▸│','Next track'],['play','▸ıı','Play or pause']] as [Button,string,string][]).map(([b,text,label])=><button type="button" className={'key '+b} key={b} aria-label={label}
      onPointerDown={e=>{if(!input.enabled)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);input.down(b)}}
      onPointerUp={e=>{e.stopPropagation();input.up(b)}} onPointerCancel={()=>input.up(b)} onClick={e=>{if(e.detail===0){input.down(b);input.up(b)}}}>{text}</button>)}
    </div>
   </div>
   <div className="prop-back" aria-hidden="true"><div className="wordmark"><svg width="48" height="48" viewBox="0 0 70 75" aria-hidden="true"><path fill="currentColor" d="M61 25C55 17 45 19 37 22 31 24 29 25 24 22 12 17 1 25 1 39 1 55 12 72 21 72 26 72 29 68 35 68 41 68 45 72 49 71 56 70 62 60 65 52 52 47 51 33 61 25ZM35 19C34 9 42 2 52 1 52 9 45 18 35 19Z"/></svg><strong>iPod</strong></div><div className="engraving">5GB<br/>Designed by Apple in California<br/>Model M8541</div></div>
   <div className="prop-top">
    <button className={'port '+(candidate?'ready':'')} aria-label="FireWire port" ref={port} type="button" onClick={()=>{if(input.enabled&&pod.charging)setCharge(false)}}><i/></button>
    <i className="jack" aria-label="Headphone jack"/>
    <button className={'switch '+(pod.locked?'locked':'')} aria-label="Hold switch" aria-pressed={pod.locked} onClick={()=>{if(input.enabled){pod.locked=!pod.locked;sound.foley('hold');haptics.play('hold');onChange()}}}><i/></button>
   </div><div className="prop-bottom"/><div className="prop-side left"/><div className="prop-side right"/>
  </div>
  <div className="cable-pose" style={dock||loose?{left:(dock??loose)!.x,top:(dock??loose)!.y}:undefined}>
   <svg className="cord2d" viewBox="0 0 340 145" aria-hidden="true"><path d="M5 22C70 25 67 148 147 114S220 51 306 88 340 125 354 133" fill="none" stroke="#1b1513" strokeWidth="10"/><path d="M5 19C70 22 67 145 147 111S220 48 306 85 340 122 354 130" fill="none" stroke="#bdbcaf" strokeWidth="6"/><path d="M5 17C70 20 67 143 147 109S220 46 306 83 340 120 354 128" fill="none" stroke="#ede7d7" strokeWidth="2"/></svg>
   <button ref={cable} className={'plug2d '+(pod.charging?'engaged':'')} aria-label="FireWire cable: drag to the port" type="button"
    onPointerDown={e=>{if(!input.enabled)return;e.currentTarget.setPointerCapture(e.pointerId);connect.current=e.pointerId;if(pod.charging)setCharge(false);else sound.foley('cableLift',.5);setLoose(pos(e))}}
    onPointerMove={e=>{if(connect.current!==e.pointerId)return;const p=pos(e),d=portPos();const near=Math.hypot(p.x-d.x,p.y-d.y)<37;setCandidate(near);setLoose(near?d:p)}}
    onPointerUp={e=>{if(connect.current!==e.pointerId)return;const p=pos(e),d=portPos();if(Math.hypot(p.x-d.x,p.y-d.y)<37)setCharge(true);connect.current=null;setCandidate(false);setLoose(null)}}
    onPointerCancel={()=>{connect.current=null;setLoose(null);setCandidate(false)}}><i/></button>
  </div>
 </div>;
}
