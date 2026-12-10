import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree,type ThreeEvent} from '@react-three/fiber';
import * as T from 'three';
import type {Button,Pod} from '../os/os';
import {applePath,drawLCD} from '../os/lcd';
import type {Sound} from '../audio/audio';
export type Input={down:(b:Button)=>void;up:(b:Button)=>void;move:(n:number)=>void;angle:number;held:Set<Button>;enabled:boolean};
const OD={w:6.18,h:10.2,d:1.99};const WHEEL=-1.85;
const white='#edeef0', grey='#e5e6e5',steel='#c7c9ce';
function rounded(w:number,h:number,r:number){
 const s=new T.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);
 s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function extr(w:number,h:number,r:number,deep:number,b=.05){
 return new T.ExtrudeGeometry(rounded(w-2*b,h-2*b,Math.max(.02,r-b)),{depth:deep-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:12,steps:1}).translate(0,0,b-deep/2);
}
function pie(r0:number,r1:number,ang:number){
 const s=new T.Shape(),a=ang-.374,b=ang+.374;
 s.moveTo(r1*Math.cos(a),r1*Math.sin(a));s.absarc(0,0,r1,a,b,false);s.lineTo(r0*Math.cos(b),r0*Math.sin(b));s.absarc(0,0,r0,b,a,true);s.closePath();
 return new T.ExtrudeGeometry(s,{depth:.07,steps:1,curveSegments:24,bevelEnabled:true,bevelThickness:.018,bevelSize:.017,bevelSegments:3});
}
function tex(w:number,h:number,fn:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;fn(canvas.getContext('2d')!);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function print(c:CanvasRenderingContext2D,t:string,x:number,y:number,n:number,col:string){c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.font='500 '+n+'px Arial, sans-serif';c.fillText(t,x,y)}
export function PodModel({m,input,sound,hold}:{m:Pod;input:Input;sound:Sound;hold:()=>void}){
 const {camera,gl}=useThree();
 const dial=useRef<T.Group>(null),holdRef=useRef<T.Group>(null),wheelAnchor=useRef<T.Group>(null);
 const scroll=useRef<{id:number;a:number;carry:number}|null>(null),wheelStamp=useRef({t:0,carry:0});
 const screen=useMemo(()=>{
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=128;
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;
  return {c:canvas.getContext('2d')!,tex};
 },[]);
 const art=useMemo(()=>({
  back:tex(650,1024,c=>{
   c.save();c.translate(251,218);c.scale(2.25,2.25);applePath(c);c.fillStyle='rgba(57,65,75,.65)';c.fill();c.restore();
   print(c,'iPod',325,433,69,'rgba(49,56,66,.66)');print(c,'5GB',325,762,42,'rgba(51,58,66,.68)');
   print(c,'Designed by Apple in California',325,820,20,'rgba(42,49,60,.66)');
   print(c,'Model No. M8541   •   5V–30V',325,852,18,'rgba(42,49,60,.63)');
   print(c,'EXHIBIT-001   •   Assembled in Taiwan',325,882,16,'rgba(42,49,60,.62)');
   print(c,'FCC    CE    Ⓡ',325,918,21,'rgba(42,49,60,.60)');
  }),
  wheel:tex(512,512,c=>{
   const g=c.createRadialGradient(246,236,96,256,256,257);g.addColorStop(0,'#e2e4e6');g.addColorStop(.82,'#e9ebed');g.addColorStop(.97,'#c7cbd0');g.addColorStop(1,'#aab0b9');
   c.fillStyle=g;c.fillRect(0,0,512,512);
   let seed=127;for(let i=0;i<19000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%512;const y=(seed>>>9)%512;c.fillStyle=i%2?'rgba(75,87,100,.045)':'rgba(255,255,255,.085)';c.fillRect(x,y,1,1)}
  }),
  icons:(['menu','prev','next','play'] as Button[]).map(b=>tex(256,96,c=>{
   const col='#525b65';c.lineJoin='round';c.lineCap='round';c.fillStyle=col;
   const tr=(x:number,y:number,s:number,d:number)=>{c.beginPath();c.moveTo(x,y-s);c.lineTo(x+d*s*1.35,y);c.lineTo(x,y+s);c.fill()};
   if(b==='menu')print(c,'menu',128,45,46,col);
   if(b==='prev'){c.fillRect(75,30,6,36);tr(107,48,18,-1);tr(134,48,18,-1)}
   if(b==='next'){tr(112,48,18,1);tr(139,48,18,1);c.fillRect(167,30,6,36)}
   if(b==='play'){tr(95,48,20,1);c.fillRect(132,28,7,40);c.fillRect(149,28,7,40)}
  }))
 }),[]);
 const geometry=useMemo(()=>({core:extr(OD.w,OD.h,.49,1.52,.23),front:extr(6.10,10.12,.46,.31,.095),
 clear:extr(6.17,10.19,.47,.245,.097),window:extr(5.10,3.8,.22,.115,.047),
 lcd:extr(4.32,3.456,.09,.028,.012),
 keys:[Math.PI/2,Math.PI,0,-Math.PI/2].map(a=>pie(1.635,2.45,a)),usb:extr(1.12,.77,.1,.11,.047)
 }),[]);
 const elapsed=useRef(1);const labelId=useRef('');
 useFrame((_,delta)=>{
  const dt=Math.min(.045,delta);m.tick(dt);sound.play(m);
  elapsed.current+=delta;const id=m.page.id+':'+m.page.index+':'+m.playing+':'+m.locked+':'+m.charging;
  if(elapsed.current>.036||id!==labelId.current){drawLCD(screen.c,m);screen.tex.needsUpdate=true;elapsed.current=0;labelId.current=id}
  if(dial.current)dial.current.rotation.z=T.MathUtils.damp(dial.current.rotation.z,input.angle,17,delta);
  if(holdRef.current)holdRef.current.position.x=T.MathUtils.damp(holdRef.current.position.x,m.locked?2.16:1.83,13,delta);
 });
 useEffect(()=>{const el=gl.domElement;const onWheel=(e:WheelEvent)=>{if(el.dataset.dial!=='on')return;e.preventDefault();
  const t=performance.now(),w=wheelStamp.current;
  if(t-w.t>180)w.carry=0;w.t=t;
  w.carry+=(e.deltaMode===1?e.deltaY*20:e.deltaY);
  const steps=Math.max(-7,Math.min(7,Math.trunc(w.carry/27)));
  if(steps){w.carry-=steps*27;input.move(steps)}
 };el.addEventListener('wheel',onWheel,{passive:false});return()=>{el.removeEventListener('wheel',onWheel);delete el.dataset.dial}},[gl,input]);
 const centerClient=()=>{
  const v=(wheelAnchor.current?.getWorldPosition(new T.Vector3()) ?? new T.Vector3()).project(camera),a=gl.domElement.getBoundingClientRect();
  return {x:a.left+(v.x+1)*a.width/2,y:a.top+(1-v.y)*a.height/2};
 };
 const angle=(e:PointerEvent)=>{const a=centerClient();return Math.atan2(e.clientY-a.y,e.clientX-a.x)};
 function drag(e:ThreeEvent<PointerEvent>){
  if(!input.enabled || (e.button!==0&&e.pointerType==='mouse'))return;
  e.stopPropagation();(e.target as unknown as Element).setPointerCapture(e.pointerId);
  scroll.current={id:e.pointerId,a:angle(e.nativeEvent),carry:0};
 }
 function move(e:ThreeEvent<PointerEvent>){
  if(scroll.current?.id!==e.pointerId)return;
  e.stopPropagation();const d=scroll.current,next=angle(e.nativeEvent);let change=next-d.a;
  if(change>Math.PI)change-=2*Math.PI;if(change< -Math.PI)change+=2*Math.PI;
  d.a=next;d.carry+=change;
  const count=Math.trunc(d.carry/.205);if(count){d.carry-=count*.205;input.move(count)}
 }
 function end(e:ThreeEvent<PointerEvent>){
  if(scroll.current?.id!==e.pointerId)return;
  e.stopPropagation();scroll.current=null;const t=e.target as unknown as Element;if(t.hasPointerCapture(e.pointerId))t.releasePointerCapture(e.pointerId);
 }
 return <group>
  <mesh geometry={geometry.core} position={[0,0,-.235]}><meshPhysicalMaterial color={steel} metalness={.99} roughness={.133} clearcoat={.95} clearcoatRoughness={.16} envMapIntensity={1.04}/></mesh>
  <mesh geometry={geometry.front} position={[0,0,.68]}><meshPhysicalMaterial color="#eeeff0" roughness={.23} clearcoat={.58}/></mesh>
  <mesh geometry={geometry.clear} position={[0,0,.875]}><meshPhysicalMaterial color="#fafbfc" roughness={.16} transmission={.73} thickness={.24} ior={1.49} clearcoat={.8} envMapIntensity={.6}/></mesh>
  <mesh position={[0,0,-.998]} rotation={[0,Math.PI,0]}><planeGeometry args={[5.85,9.72]}/><meshBasicMaterial map={art.back} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} opacity={.78} toneMapped={false}/></mesh>
  <group position={[0,2.45,0]}>
   <mesh geometry={geometry.window} position={[0,0,1.005]}><meshPhysicalMaterial color="#c0c6c7" metalness={.28} roughness={.26} clearcoat={.4}/></mesh>
   <mesh geometry={geometry.lcd} position={[0,0,1.067]}><meshBasicMaterial color="#717b72"/></mesh>
   <mesh position={[0,0,1.085]}><planeGeometry args={[4.27,3.416]}/><meshBasicMaterial map={screen.tex} toneMapped={false}/></mesh>
   <mesh position={[0,0,1.095]}><planeGeometry args={[4.29,3.43]}/><meshPhysicalMaterial color="#eff7ff" transparent depthWrite={false} opacity={.095} roughness={.16} metalness={.78} envMapIntensity={.40}/></mesh>
  </group>
  <group position={[0,WHEEL,0]}><group ref={wheelAnchor} position={[0,0,1.13]}/>
   <Disc radius={2.506} depth={.064} z={.999} color="#626970" rough={.52}/>
   <Disc radius={2.472} depth={.067} z={1.012} color="#c1c6cb" rough={.49}/>
   {(['menu','prev','next','play'] as Button[]).map((b,i)=><Key key={b} b={b} input={input} geometry={geometry.keys[i]} icon={art.icons[i]} xy={([[0,2.04],[-2.045,0],[2.045,0],[0,-2.045]] as [number,number][])[i]}/>)}
   <Disc radius={1.638} depth={.09} z={1.034} color="#767d86" rough={.45}/>
   <group ref={dial}>
    <Disc radius={1.605} depth={.116} z={1.066} color="#bfc4cb" rough={.38}/>
    <mesh position={[0,0,1.126]}><circleGeometry args={[1.573,96]}/><meshStandardMaterial map={art.wheel} roughness={.54} color="#dce0e5"/></mesh>
    <mesh position={[.013,1.44,1.129]}><circleGeometry args={[.023,12]}/><meshBasicMaterial color="#aab2be" transparent opacity={.62}/></mesh>
   </group>
   <mesh position={[0,0,1.144]} onPointerOver={()=>{gl.domElement.dataset.dial='on';gl.domElement.style.cursor='grab'}} onPointerOut={()=>{delete gl.domElement.dataset.dial;gl.domElement.style.cursor=''}} onPointerDown={drag} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
    <ringGeometry args={[.725,1.61,64]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/>
   </mesh>
   <Disc radius={.742} depth={.095} z={1.071} color="#a6adb5" rough={.47}/>
   <Key b="select" input={input} xy={[0,0]}/>
  </group>
  <group position={[-2.02,5.059,-.065]} rotation={[-Math.PI/2,0,0]}>
   <mesh geometry={geometry.usb}><meshStandardMaterial color="#70767c" metalness={.82} roughness={.24}/></mesh>
   <mesh geometry={geometry.usb} scale={[.82,.76,.53]} position={[0,0,.045]}><meshStandardMaterial color="#1e242a" roughness={.73}/></mesh>
   <mesh position={[.15,0,.086]}><boxGeometry args={[.37,.11,.02]}/><meshStandardMaterial color="#737777" metalness={.67}/></mesh>
   {Array.from({length:6},(_,i)=><mesh key={i} position={[-.23+(i%3)*.125,i<3?-.17:.17,.09]}><boxGeometry args={[.054,.058,.031]}/><meshStandardMaterial color="#d2af71" metalness={.8} roughness={.32}/></mesh>)}
  </group>
  <group position={[0,5.061,-.12]} rotation={[-Math.PI/2,0,0]}>
   <mesh><ringGeometry args={[.223,.342,48]}/><meshPhysicalMaterial color="#b9c1cb" metalness={.95} roughness={.21} side={T.DoubleSide}/></mesh>
   <mesh position={[0,0,.008]}><circleGeometry args={[.225,48]}/><meshStandardMaterial color="#141b24" roughness={.82} side={T.DoubleSide}/></mesh>
   <mesh position={[0,0,.016]}><ringGeometry args={[.171,.203,48]}/><meshStandardMaterial color="#5c6872" metalness={.8} side={T.DoubleSide}/></mesh>
  </group>
  <mesh position={[1.955,5.067,-.12]}><boxGeometry args={[1.05,.10,.46]}/><meshStandardMaterial color="#333a42" metalness={.65} roughness={.4}/></mesh>
  <mesh position={[1.63,5.123,-.12]}><boxGeometry args={[.36,.018,.31]}/><meshStandardMaterial color="#ff6c14" roughness={.38}/></mesh>
  <group ref={holdRef} position={[1.83,5.145,-.12]} onPointerDown={e=>{e.stopPropagation();(e.target as unknown as Element).setPointerCapture(e.pointerId)}} onPointerUp={e=>{e.stopPropagation();const t=e.target as unknown as Element;if(t.hasPointerCapture(e.pointerId))t.releasePointerCapture(e.pointerId);hold()}}>
   <mesh><boxGeometry args={[.64,.13,.36]}/><meshPhysicalMaterial color={grey} roughness={.22} clearcoat={.48}/></mesh>
   {[-.18,-.09,0,.09,.18].map(x=><mesh key={x} position={[x,.068,0]}><boxGeometry args={[.028,.018,.27]}/><meshStandardMaterial color="#a6adb5" roughness={.51}/></mesh>)}
  </group>
 </group>
}
function Disc({radius,depth,z,color,rough}:{radius:number;depth:number;z:number;color:string;rough:number}){
 return <mesh position={[0,0,z]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[radius,radius,depth,96]}/><meshPhysicalMaterial color={color} roughness={rough} clearcoat={.22}/></mesh>;
}
function Key({b,xy,input,geometry,icon}:{b:Button;xy:[number,number];input:Input;geometry?:T.BufferGeometry;icon?:T.Texture}){
 const ref=useRef<T.Group>(null);
 useFrame((_,d)=>{if(ref.current)ref.current.position.z=T.MathUtils.damp(ref.current.position.z,input.held.has(b)?-.093:0,26,d)});
 const press=(e:ThreeEvent<PointerEvent>)=>{if(!input.enabled || (e.button!==0&&e.pointerType==='mouse'))return;e.stopPropagation();(e.target as unknown as Element).setPointerCapture(e.pointerId);input.down(b)};
 const up=(e:ThreeEvent<PointerEvent>)=>{e.stopPropagation();input.up(b);const t=e.target as unknown as Element;if(t.hasPointerCapture(e.pointerId))t.releasePointerCapture(e.pointerId)};
 return <group ref={ref} onPointerDown={press} onPointerUp={up} onPointerCancel={up}>
  {geometry?<mesh geometry={geometry} position={[0,0,1.02]}><meshPhysicalMaterial color={white} roughness={.29} clearcoat={.48}/></mesh>:<Disc radius={.698} depth={.076} z={1.083} color="#e4e7e9" rough={.33}/>}
  {icon&&<mesh position={[xy[0],xy[1],1.096]} raycast={()=>null}><planeGeometry args={[1.12,.42]}/><meshBasicMaterial map={icon} transparent depthWrite={false} toneMapped={false}/></mesh>}
 </group>;
}
