import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createHardware} from '../ipod/model.js';
import {touch} from '../audio/mechanics.js';
export function createStudio(el,os,notice){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));el.append(renderer.domElement);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;scene.environmentIntensity=.68;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
  const camera=new T.PerspectiveCamera(33,1,.1,80);camera.position.set(0,2.4,8.2);camera.lookAt(0,1.88,0);
  scene.add(new T.HemisphereLight(0xffffff,0x57534d,.85));
  const light=new T.DirectionalLight(0xfff4e3,1.65);light.position.set(-3,7,5);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.015;light.shadow.radius=4;scene.add(light);
  const floor=new T.Mesh(new T.PlaneGeometry(100,100),new T.ShadowMaterial({opacity:.24}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
  const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,63);gradient.addColorStop(0,'rgba(40,42,38,.44)');gradient.addColorStop(1,'rgba(40,42,38,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const contact=new T.Mesh(new T.PlaneGeometry(3.35,1.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.y=.008;scene.add(contact);
  const device=createHardware(os),root=device.root;scene.add(root);root.rotation.set(-.10,-.23,-.025);
  device.loadCustom('./models/ipod.glb').catch(()=>notice('Custom model could not load. Showing the procedural iPod.'));
  const ray=new T.Raycaster(),uv=new T.Vector2(),plane=new T.Plane(),hitPoint=new T.Vector3(),normal=new T.Vector3(),wheelCenter=new T.Vector3();
  const cast=e=>{const r=el.getBoundingClientRect();uv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(uv,camera)};
  function hit(e){cast(e);const hits=ray.intersectObject(root,true);for(const h of hits){let o=h.object,visible=true,key='';while(o&&o!==root){if(!o.visible)visible=false;if(o.name in device.parts)key=o.name;o=o.parent}if(visible)return key||'body'}return ''}
  function angle(e){cast(e);device.parts.wheel.getWorldPosition(wheelCenter);device.parts.wheel.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,wheelCenter);if(!ray.ray.intersectPlane(plane,hitPoint))return 0;// Measure against the casing so the wheel's own spin cannot move the reference angle.
    root.worldToLocal(hitPoint);root.worldToLocal(wheelCenter);hitPoint.sub(wheelCenter);
    return Math.atan2(hitPoint.y,hitPoint.x)}
  let mode='',pointer=null,x=0,y=0,lastAngle=0,remainder=0,vx=0,vy=0,lift=0,lv=0,land=false,active=true,last=performance.now(),screenTime=0;
  function step(n){if(os.hold)return;device.rotate(n*.19);touch('wheel');os.action('wheel',n)}
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{
    if(pointer!==null)return;mode=hit(e);if(!mode)return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);x=e.clientX;y=e.clientY;vx=vy=0;
    if(mode==='body'||mode==='screen'){mode='body';touch('lift');land=true}
    else if(mode==='wheel'){lastAngle=angle(e);remainder=0}
    else if(['firewire','jack'].includes(mode)){const inserted=device.plug(mode);touch(mode==='jack'?'jack':inserted?'plug':'unplug')}
    else{touch(mode==='hold'?'toggle':mode==='select'?'select':'button');device.press(mode);os.action(mode)}
  };
  canvas.onpointermove=e=>{
    if(pointer===null){canvas.style.cursor=hit(e)?'grab':'default';return}if(e.pointerId!==pointer)return;
    const dx=e.clientX-x,dy=e.clientY-y;x=e.clientX;y=e.clientY;
    if(mode==='body'){vx=T.MathUtils.clamp(dy*.30,-5,5);vy=T.MathUtils.clamp(dx*.30,-5,5);root.rotateOnWorldAxis(axisX,dy*.012);root.rotateOnWorldAxis(axisY,dx*.012)}
    else if(mode==='wheel'&&!os.hold){const a=angle(e),d=Math.atan2(Math.sin(lastAngle-a),Math.cos(lastAngle-a));lastAngle=a;remainder+=d;device.rotate(d);const n=Math.trunc(remainder/.19);if(n){remainder-=n*.19;touch('wheel');os.action('wheel',n)}}
  };
  const end=()=>{mode='';pointer=null};canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;
  canvas.addEventListener('wheel',e=>{if(hit(e)==='wheel'||hit(e)==='select'){e.preventDefault();step(Math.sign(e.deltaY))}},{passive:false});
  const axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0);
  const bounds=new T.Vector3();function resize(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=Math.max(8.2,5.25/camera.aspect);camera.updateProjectionMatrix();camera.lookAt(0,1.88,0)}
  new ResizeObserver(resize).observe(el);resize();
  function frame(now){
    if(!active)return;const dt=Math.min(.04,(now-last)/1000);last=now;
    if(mode!=='body'){root.rotateOnWorldAxis(axisX,vx*dt);root.rotateOnWorldAxis(axisY,vy*dt);vx*=Math.exp(-6*dt);vy*=Math.exp(-6*dt)}
    lv+=((mode==='body'?.47:0)-lift)*145*dt;lv*=Math.exp(-16*dt);lift=Math.max(0,lift+lv*dt);
    if(land&&mode!=='body'&&lift<.015){touch('land');land=false}
    const m=root.matrix.makeRotationFromQuaternion(root.quaternion).elements;bounds.set(Math.abs(m[1]),Math.abs(m[5]),Math.abs(m[9]));
    root.position.y=bounds.dot(new T.Vector3(1.075,1.775,.345))+lift;
    contact.material.opacity=.8-lift*.7;contact.scale.setScalar(1+lift*.5);
    device.tick(dt);
    if(now-screenTime>32){os.draw(now);device.texture.needsUpdate=true;screenTime=now}
    renderer.render(scene,camera);requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {stickers:device.stickers,rear(){end();vx=vy=0;root.rotation.set(-.04,Math.PI,0)},pause(){active=false;end()},resume(){if(active)return;active=true;resize();last=performance.now();requestAnimationFrame(frame)}};
}
