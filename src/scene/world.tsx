import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree,type ThreeEvent} from '@react-three/fiber';
import * as T from 'three';
import {PodModel,type Input} from '../ipod/model';
import type {Pod} from '../os/os';
import type {Soundscape} from '../audio/audio';
import type {Haptics} from '../haptics/haptics';
import {dockBlend,readyToDock,snapRadiusPx,spring} from './physics';
import {Desk} from './desk';
const S=.40, PORT=new T.Vector3(-2.02,5.08,-.065);
const BASE=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,-.09,'XYZ'));
const HOME=new T.Vector3(-.84,.415,-.12), WIRE_HOME=new T.Vector3(1.43,.148,.42);
const WIRE_ROT=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,.81,'XYZ'));
const UP=new T.Vector3(0,1,0);
type E=ThreeEvent<PointerEvent>;
function capture(e:E){(e.target as unknown as Element).setPointerCapture(e.pointerId)}
function release(e:E){const t=e.target as unknown as Element;if(t.hasPointerCapture(e.pointerId))t.releasePointerCapture(e.pointerId)}
function softShadowTexture(){
 const size=128,c=document.createElement('canvas');c.width=size;c.height=size;
 const ct=c.getContext('2d')!,g=ct.createRadialGradient(size/2,size/2,3,size/2,size/2,size/2);
 g.addColorStop(0,'rgba(8,7,5,.9)');g.addColorStop(.31,'rgba(8,7,5,.82)');g.addColorStop(.68,'rgba(8,7,5,.28)');g.addColorStop(1,'rgba(8,7,5,0)');
 ct.fillStyle=g;ct.fillRect(0,0,size,size);return new T.CanvasTexture(c)
}
function Camera(){
 const {camera,size}=useThree();
 useEffect(()=>{
  if(!(camera instanceof T.PerspectiveCamera))return;
  const narrow=size.width/size.height<.94;
  camera.position.set(narrow?.85:2.55,narrow?7.3:6.25,narrow?8.60:8.75);
  camera.fov=narrow?44:32;camera.lookAt(narrow?.05:.07,.17,.12);camera.updateProjectionMatrix();
 },[camera,size.width,size.height]);return null;
}
export function World({pod,input,sound,haptics,onChange}:{pod:Pod;input:Input;sound:Soundscape;haptics:Haptics;onChange:()=>void}){
 const {camera,gl}=useThree();
 const body=useRef<T.Group>(null),shadow=useRef<T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>>(null),plug=useRef<T.Group>(null),pin=useRef<T.Mesh>(null);
 const pose=useRef({y:HOME.y,v:0,held:false,inertX:0,inertY:0,setdown:false});
 const picking=useRef<{id:number;x:number;y:number;t:number}|null>(null);
 const holding=useRef<{id:number;plane:T.Plane;point:T.Vector3;virtual:T.Vector3;dx:number;near:false|true}|null>(null);
 const port=new T.Vector3(),rot=new T.Quaternion();
 const tmp=useMemo(()=>({port:new T.Vector3(),rot:new T.Quaternion(),a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3(),xAxis:new T.Vector3(),yAxis:new T.Vector3(),q:new T.Quaternion(),ray:new T.Raycaster(),ndc:new T.Vector2(),plane:new T.Plane()}),[]);
 const connector=useMemo(()=>new T.BoxGeometry(.37,.26,.245),[]);
 const sh=useMemo(softShadowTexture,[]);
 const portPose=(pos:T.Vector3,q:T.Quaternion)=>{
  if(!body.current)return;
  body.current.updateWorldMatrix(true,false);body.current.localToWorld(pos.copy(PORT));body.current.getWorldQuaternion(q);
 };
 function perspective(ray:T.Ray,x:number,y:number){
  const r=gl.domElement.getBoundingClientRect();
  tmp.ndc.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);
  tmp.ray.setFromCamera(tmp.ndc,camera);ray.copy(tmp.ray.ray);
  return r;
 }
 const worldTurn=(dx:number,dy:number)=>{
  if(!body.current)return;
  tmp.xAxis.set(1,0,0).applyQuaternion(camera.quaternion);tmp.yAxis.set(0,1,0).applyQuaternion(camera.quaternion);
  body.current.quaternion.premultiply(tmp.q.setFromAxisAngle(tmp.yAxis,dx));
  body.current.quaternion.premultiply(tmp.q.setFromAxisAngle(tmp.xAxis,dy));
 };
 const rotateDown=(e:E)=>{
  if(!input.enabled||picking.current||holding.current||(e.button!==0&&e.pointerType==='mouse'))return;
  e.stopPropagation();capture(e);picking.current={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now()};
  const p=pose.current;p.held=true;p.setdown=false;p.inertX=p.inertY=0;sound.foley('lift',-.22);gl.domElement.style.cursor='grabbing';
 };
 const rotateMove=(e:E)=>{
  const p=picking.current;if(p?.id!==e.pointerId)return;
  e.stopPropagation();const dx=e.clientX-p.x,dy=e.clientY-p.y;
  const now=performance.now(),dt=Math.max(12,now-p.t),sens=e.pointerType==='touch'?.013:.011;
  worldTurn(dx*sens,dy*sens);
  pose.current.inertX=T.MathUtils.clamp(dx*sens*1000/dt,-6.8,6.8);
  pose.current.inertY=T.MathUtils.clamp(dy*sens*1000/dt,-6.8,6.8);
  p.x=e.clientX;p.y=e.clientY;p.t=now;
 };
 const rotateUp=(e:E)=>{
  const p=picking.current;if(p?.id!==e.pointerId)return;e.stopPropagation();
  if(performance.now()-p.t>130)pose.current.inertX=pose.current.inertY=0;
  picking.current=null;pose.current.held=false;pose.current.setdown=true;gl.domElement.style.cursor='grab';release(e);
 };
 const cableDown=(e:E)=>{
  if(!input.enabled||holding.current||picking.current||!plug.current||(e.pointerType==='mouse'&&e.button!==0))return;
  e.stopPropagation();capture(e);const position=plug.current.position.clone();
  const normal=camera.getWorldDirection(new T.Vector3()),plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,position);
  holding.current={id:e.pointerId,plane,point:position.clone(),virtual:position.clone(),dx:e.clientX,near:false};
  if(pod.charging){pod.charging=false;sound.foley('pull',.32);sound.charging(false);onChange()}
  else sound.foley('cableLift',.52);
  gl.domElement.style.cursor='grabbing';
 };
 const cableMove=(e:E)=>{
  const grab=holding.current;if(grab?.id!==e.pointerId)return;e.stopPropagation();
  const ray=new T.Ray(),rect=perspective(ray,e.clientX,e.clientY);
  if(!ray.intersectPlane(grab.plane,grab.point))return;
  portPose(tmp.port,tmp.rot);
  const px=tmp.a.copy(tmp.port).project(camera);
  const sx=rect.left+(px.x+1)*rect.width/2,sy=rect.top+(1-px.y)*rect.height/2;
  const dist=Math.hypot(sx-e.clientX,sy-e.clientY),radius=snapRadiusPx(rect.width);
  const targetPlane=tmp.plane.setFromNormalAndCoplanarPoint(grab.plane.normal,tmp.port);
  ray.intersectPlane(targetPlane,tmp.b);
  grab.virtual.copy(grab.point).lerp(tmp.b,dockBlend(dist,radius));
  grab.virtual.y=Math.max(.16,grab.virtual.y+.20*(1-dockBlend(dist,radius)));
  grab.near=readyToDock(dist,radius,grab.virtual.distanceTo(tmp.port));
 };
 const cableUp=(e:E)=>{
  const g=holding.current;if(g?.id!==e.pointerId)return;e.stopPropagation();
  if(g.near&&e.type!=='pointercancel'){
   pod.charging=true;haptics.play('cable');sound.foley('snap',-.04);sound.charging(true);onChange();
  }
  holding.current=null;gl.domElement.style.cursor='grab';release(e);
 };
 const toggle=()=>{
  if(!input.enabled)return;
  pod.locked=!pod.locked;haptics.play('hold');sound.foley('hold',-.1);onChange();
 };
 useFrame((_,d)=>{
  const b=body.current,c=plug.current,p=pose.current;if(!b||!c)return;
  const dt=Math.min(.036,d);const turnSpeed=Math.abs(p.inertX)+Math.abs(p.inertY);
  const upDot=tmp.c.set(0,0,1).applyQuaternion(b.quaternion).dot(UP);
  const hover=p.held?1.18+(.80*(1-Math.max(0,upDot))):HOME.y+(1-Math.max(0,upDot))*1.18;
  [p.y,p.v]=spring(p.y,p.v,hover,dt,p.held?43:32,p.held?10:9.6);
  b.position.y=Math.max(HOME.y,p.y);
  if(!p.held){
   if(turnSpeed>.02){worldTurn(p.inertX*dt,p.inertY*dt);p.inertX*=Math.exp(-dt*5.4);p.inertY*=Math.exp(-dt*5.4)}
   b.quaternion.slerp(BASE,1-Math.exp(-dt*(turnSpeed>.65?2.45:5.1)));
   if(p.setdown&&p.y<HOME.y+.045&&upDot>.995){p.setdown=false;sound.foley('land',-.24)}
  }
  if(shadow.current){const d=b.position.y-HOME.y;shadow.current.material.opacity=.55/(1+d*1.7);shadow.current.scale.set(1+.25*d,1+.25*d,1)}
  if(pod.charging){
   portPose(tmp.port,tmp.rot);
   c.position.lerp(tmp.port,1-Math.exp(-dt*14));
   c.quaternion.slerp(tmp.rot,1-Math.exp(-dt*18));
  } else if(holding.current){
   const g=holding.current;portPose(tmp.port,tmp.rot);
   c.position.lerp(g.virtual,1-Math.exp(-dt*18));
   c.quaternion.slerp(g.near?tmp.rot:WIRE_ROT,1-Math.exp(-dt*11));
  }else{
   c.position.lerp(WIRE_HOME,1-Math.exp(-dt*7));c.quaternion.slerp(WIRE_ROT,1-Math.exp(-dt*7));
  }
  if(pin.current)pin.current.visible=!pod.charging;
 });
 useEffect(()=>{const b=body.current,c=plug.current;if(b){b.quaternion.copy(BASE);b.position.copy(HOME);b.traverse(o=>{if(o instanceof T.Mesh&&!Array.isArray(o.material)&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})}if(c){c.position.copy(WIRE_HOME);c.quaternion.copy(WIRE_ROT)}},[]);
 return <>
  <Camera/><Desk/>
  <mesh ref={shadow} position={[HOME.x,.007,HOME.z]} rotation={[-Math.PI/2,0,0]} renderOrder={1}>
   <planeGeometry args={[4.2,5.7]}/><meshBasicMaterial map={sh} transparent opacity={.55} depthWrite={false} toneMapped={false}/>
  </mesh>
  <group ref={body} position={HOME.clone()} scale={S} onPointerDown={rotateDown} onPointerMove={rotateMove} onPointerUp={rotateUp} onPointerCancel={rotateUp}
   onPointerOver={()=>{if(input.enabled&&!picking.current&&!holding.current)gl.domElement.style.cursor='grab'}} onPointerOut={()=>{if(!picking.current&&!holding.current)gl.domElement.style.cursor=''}}>
   <PodModel m={pod} input={input} sound={sound} hold={toggle}/>
  </group>
  <group ref={plug} position={WIRE_HOME.clone()} onPointerDown={cableDown} onPointerMove={cableMove} onPointerUp={cableUp} onPointerCancel={cableUp}
   onPointerOver={()=>{if(input.enabled&&!picking.current&&!holding.current)gl.domElement.style.cursor='grab'}} onPointerOut={()=>{if(!holding.current)gl.domElement.style.cursor=''}}>
   <mesh ref={pin} position={[0,.027,0]} castShadow><boxGeometry args={[.28,.19,.172]}/><meshStandardMaterial color="#b4bbc3" metalness={.75} roughness={.28}/></mesh>
   <mesh geometry={connector} position={[0,.206,0]} castShadow><meshPhysicalMaterial color="#e3dfd8" roughness={.34} clearcoat={.38}/></mesh>
   <mesh position={[0,.349,0]} castShadow><cylinderGeometry args={[.065,.096,.117,18]}/><meshStandardMaterial color="#d4d0c9" roughness={.66}/></mesh>
   {[.316,.337,.359].map(y=><mesh key={y} position={[0,y,0]}><torusGeometry args={[.075,.012,8,20]}/><meshStandardMaterial color="#ded9d1" roughness={.58}/></mesh>)}
   <mesh position={[0,.17,0]}><boxGeometry args={[.48,.46,.39]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
  </group>
  <Cord plug={plug}/>
 </>;
}
const N=35,SEGS=8;
const CORD_SHAPE=[[1.63,.18,.72],[2.25,.052,1.04],[2.93,.035,.92],[3.56,.035,.02],[3.82,.036,-1.12],[4.56,.035,-1.83],[6.75,.035,-1.67]];
function Cord({plug}:{plug:React.RefObject<T.Group|null>}){
 const o=useMemo(()=>{
  const g=new T.BufferGeometry(),positions=new Float32Array((N+1)*SEGS*3),indices=[];
  g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  for(let i=0;i<N;i++)for(let j=0;j<SEGS;j++){const a=i*SEGS+j,b=i*SEGS+(j+1)%SEGS,c=a+SEGS,d=b+SEGS;indices.push(a,b,c,b,d,c)}
  g.setIndex(indices);g.boundingSphere=new T.Sphere(new T.Vector3(2,0,0),18);
  const controls=CORD_SHAPE.map(p=>new T.Vector3(...p));const guide=new T.CatmullRomCurve3(controls);
  const rest=guide.getPoints(8);const curls=rest.map(p=>p.clone());const route=new T.CatmullRomCurve3(curls);
  return {g,positions,rest,curls,route,endpoint:new T.Vector3(),lead:new T.Vector3(),p:new T.Vector3(),prev:new T.Vector3(),next:new T.Vector3(),u:new T.Vector3(),v:new T.Vector3(),target:new T.Vector3(),axis:new T.Vector3()}
 },[]);
 useFrame((_,dt)=>{
  const p=plug.current;if(!p)return;p.updateWorldMatrix(true,false);
  p.localToWorld(o.endpoint.set(0,.40,0));p.localToWorld(o.lead.set(0,.86,0));
  for(let i=0;i<o.curls.length;i++){
   const k=i===0?1:i===1?1.0:Math.pow(1-i/(o.curls.length-1),2.6);
   o.target.copy(o.rest[i]);if(i===0)o.target.copy(o.endpoint);else if(i===1)o.target.copy(o.lead).lerp(o.rest[i],.14);else o.target.lerp(o.endpoint,k*.81).setY(Math.max(.037,o.rest[i].y+(o.endpoint.y-.18)*k*.65));
   o.curls[i].lerp(o.target,1-Math.exp(-Math.min(.04,dt)*(i<2?24:9+i*.6)));
  }
  for(let i=0;i<=N;i++){
   const t=i/N;o.route.getPoint(t,o.p);o.route.getPoint(Math.max(0,(i-1)/N),o.prev);o.route.getPoint(Math.min(1,(i+1)/N),o.next);
   o.axis.copy(o.next).sub(o.prev).normalize();o.u.crossVectors(o.axis,UP).normalize();if(o.u.lengthSq()<.1)o.u.set(1,0,0);o.v.crossVectors(o.axis,o.u).normalize();
   for(let j=0;j<SEGS;j++){
    const a=2*Math.PI*j/SEGS,k=(i*SEGS+j)*3,r=.035;
    o.positions[k]=o.p.x+r*(o.u.x*Math.cos(a)+o.v.x*Math.sin(a));
    o.positions[k+1]=o.p.y+r*(o.u.y*Math.cos(a)+o.v.y*Math.sin(a));
    o.positions[k+2]=o.p.z+r*(o.u.z*Math.cos(a)+o.v.z*Math.sin(a));
   }
  }
  o.g.attributes.position.needsUpdate=true;o.g.computeVertexNormals();
 });
 return <mesh geometry={o.g} castShadow receiveShadow><meshStandardMaterial color="#e1dfdb" roughness={.59} side={T.DoubleSide}/></mesh>;
}
