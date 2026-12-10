import {useMemo} from 'react';
import {Environment,Lightformer} from '@react-three/drei';
import * as T from 'three';
function woodTexture(){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=768;
 const c=canvas.getContext('2d')!,w=canvas.width,h=canvas.height,im=c.createImageData(w,h);
 const rnd=(x:number,y:number)=>{let r=(Math.imul(x,1597334677)^Math.imul(y,3812015801))>>>0;r=(Math.imul(r^(r>>>16),2246822519))>>>0;return(r>>>8)/16777216};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const q=y+5*Math.sin(x*.009+y*.018)+3*Math.sin(x*.018+y*.016)+2*Math.cos(x*.032-y*.041);const grain=Math.sin(q*.67)*3+Math.sin(q*2.48)*4+Math.sin(q*.13)*5+Math.pow(rnd(Math.floor(x/36),Math.floor(q*1.4)),4)*9;
  const plank=Math.floor(y/192),j=plank===1?6:plank===2?-6:0;
  const seam=y%192<2?-28:0,texture=(rnd(x,y)-.5)*7,L=grain+j+texture+seam;
  const i=(y*w+x)*4;im.data[i]=92+L;im.data[i+1]=57+L*.79;im.data[i+2]=36+L*.58;im.data[i+3]=255;
 }
 c.putImageData(im,0,0);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2.1,1.35);tex.anisotropy=6;return tex;
}
export function Desk(){
 const floor=useMemo(woodTexture,[]);
 return <>
  <color attach="background" args={['#111415']}/>
  <fog attach="fog" args={['#151819',12.5,35]}/>
  <hemisphereLight args={['#c2d3e6','#292016',.42]}/>
  <spotLight position={[-3.9,7.6,1.8]} angle={.59} intensity={105} distance={20} decay={2} penumbra={.85} color="#ffe1ac" target-position={[.1,0,0]} castShadow shadow-mapSize={[1024,1024]} shadow-normalBias={.027} shadow-bias={-.00012}/>
  <directionalLight position={[5,3.8,-5]} color="#bddeff" intensity={1.30}/>
  <pointLight position={[-5,2,-3]} color="#cb723a" intensity={25} distance={11}/>
  <Environment resolution={192} frames={1}>
   <Lightformer position={[-5,7,5]} rotation={[.38,.35,.15]} intensity={3.1} scale={[7,7,1]} color="#fff4e0"/>
   <Lightformer position={[4,2,-5]} rotation={[0,2.4,.15]} intensity={3} scale={[4,10,1]} color="#c0d8f6"/>
   <Lightformer position={[0,9,3]} rotation={[Math.PI/2,0,0]} intensity={.44} scale={[16,8,1]} color="#e2edf9"/>
   <Lightformer position={[-5,-2,3]} rotation={[0,1.5,0]} intensity={.7} scale={[9,8,1]} color="#9b6542"/>
  </Environment>
  <mesh position={[0,-.013,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
   <planeGeometry args={[15.4,11.8]}/><meshStandardMaterial map={floor} roughness={.73} bumpMap={floor} bumpScale={.036} envMapIntensity={.29}/>
  </mesh>
  <mesh position={[0,-.23,0]} receiveShadow><boxGeometry args={[15.4,.42,11.8]}/><meshStandardMaterial color="#352117" roughness={.9}/></mesh>
  <mesh position={[0,-1.62,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[65,65]}/><meshStandardMaterial color="#212522" roughness={1}/></mesh>
  <mesh position={[0,4.0,-6.8]} receiveShadow><planeGeometry args={[30,14]}/><meshStandardMaterial color="#23292a" roughness={.94}/></mesh>
  <mesh position={[-9,4,0]} rotation={[0,Math.PI/2,0]} receiveShadow><planeGeometry args={[22,14]}/><meshStandardMaterial color="#262523" roughness={1}/></mesh>
  <group position={[-5.65,0,-3.45]}>
   <mesh position={[0,.065,0]} castShadow><cylinderGeometry args={[.68,.74,.13,40]}/><meshStandardMaterial color="#35322a" roughness={.47} metalness={.62}/></mesh>
   <mesh position={[0,1.03,0]}><cylinderGeometry args={[.052,.074,2.04,18]}/><meshStandardMaterial color="#514735" roughness={.35} metalness={.7}/></mesh>
   <mesh position={[0,2.17,0]}><cylinderGeometry args={[.25,.78,.70,48,1,true]}/><meshStandardMaterial color="#635747" roughness={.81} side={T.DoubleSide}/></mesh>
   <mesh position={[0,1.91,0]}><sphereGeometry args={[.15,20,12]}/><meshBasicMaterial color="#ffdfaa"/></mesh>
  </group>
 </>;
}
