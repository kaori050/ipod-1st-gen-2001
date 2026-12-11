import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {crystal,engraving,keyedSocket} from './finishes.js';
import {makeStickers} from './stickers.js';
const W=2.15,H=3.55,D=.69;
const white=new T.MeshPhysicalMaterial({color:0xf4f3ec,roughness:.27,clearcoat:.9,clearcoatRoughness:.16});
const chrome=new T.MeshPhysicalMaterial({color:0xe9eced,metalness:1,roughness:.11,anisotropy:.38,anisotropyRotation:Math.PI/2});
const dark=new T.MeshStandardMaterial({color:0x252825,roughness:.64});
const mesh=(geometry,material)=>new T.Mesh(geometry,material);
const box=(x,y,z,r,mat)=>mesh(new RoundedBoxGeometry(x,y,z,4,r),mat);
function label(text,w,h,color='#666963'){
  const c=document.createElement('canvas');c.width=512;c.height=128;
  const g=c.getContext('2d');g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold 80px Arial';g.fillText(text,256,68,506);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
}
function disc(r,d,mat){
  const bevel=Math.min(.012,d/3);
  const profile=[[0,-d/2],[r-bevel,-d/2],[r,-d/2+bevel],[r,d/2-bevel],[r-bevel,d/2],[0,d/2]];
  const geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96);
  geometry.rotateX(Math.PI/2);
  return mesh(geometry,mat);
}
function segment(start){
  const shape=new T.Shape();shape.absarc(0,0,.865,start,start+Math.PI/2-.035,false);shape.absarc(0,0,.65,start+Math.PI/2-.035,start,true);shape.closePath();
  return mesh(new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,curveSegments:32}),white)
}
export function createHardware(os){
  const root=new T.Group(),body=new T.Group(),parts={};root.add(body);
  function put(o,x,y,z,name,parent=body){o.position.set(x,y,z);parent.add(o);if(name){o.name=name;parts[name]=o}return o}
  put(box(W,H,D-.13,.15,chrome),0,0,-.065);
  put(box(W-.025,H-.025,.024,.012,dark),0,0,.214);
  put(box(W-.09,H-.09,.17,.08,white),0,0,.28);
  put(crystal(W,H),0,0,.227);
  const texture=new T.CanvasTexture(os.screen);texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;texture.colorSpace=T.SRGBColorSpace;
  put(box(1.59,1.30,.05,.034,new T.MeshStandardMaterial({color:0x898c80})),0,.82,.368);
  const screenMat=new T.MeshBasicMaterial({map:texture});
  put(mesh(new T.PlaneGeometry(1.48,1.184),screenMat),0,.82,.396,'screen');
  const cy=-.775;
  put(disc(.875,.022,new T.MeshStandardMaterial({color:0x595b56})),0,cy,.368);
  const buttons=[['menu','menu',Math.PI/2],['prev','|◀◀',Math.PI],['play','▶Ⅱ',Math.PI*1.5],['next','▶▶|',0]];
  for(const [name,text,angle] of buttons){const o=put(segment(angle-Math.PI/4+.011),0,cy,.378,name);put(label(text,.46,.19,'#41433e'),Math.cos(angle)*.765,Math.sin(angle)*.765,.034,null,o)}
  const wheel=put(disc(.634,.052,new T.MeshStandardMaterial({color:0xd9d8d1,roughness:.48})),0,cy,.39,'wheel');
  const groove=new T.MeshStandardMaterial({color:0xc9c9c1,roughness:.48});
  for(const radius of [.311,.61]){
    put(mesh(new T.TorusGeometry(radius,.0028,6,96),groove),0,0,.026,null,wheel);
  }
  const mark=put(label('·',.025,.04,'#a6a69e'),0,.58,.028,null,wheel);mark.renderOrder=1;
  put(disc(.289,.02,dark),0,cy,.412);
  put(disc(.278,.06,white),0,cy,.412,'select');
  const fire=put(keyedSocket(.49,.245,.018,chrome),-.16,H/2,.006,'firewire');
  put(keyedSocket(.439,.196,.006,dark),0,.019,0,null,fire);
  const tongue=put(box(.29,.012,.06,.004,dark),-.012,.028,0,null,fire);
  const brass=new T.MeshStandardMaterial({color:0xbba676,metalness:.85,roughness:.3});
  for(const z of [-.031,.031])for(const x of [-.092,0,.092])
    put(box(.032,.009,.027,.003,brass),x,.008,z,null,tongue);
  const jack=put(mesh(new T.CylinderGeometry(.113,.11,.015,48),chrome),.72,H/2,0,'jack');
  put(mesh(new T.CylinderGeometry(.085,.085,.009,48),dark),0,.012,0,null,jack);
  const collar=mesh(new T.TorusGeometry(.081,.006,8,48),chrome);collar.rotation.x=Math.PI/2;
  put(collar,0,.018,0,null,jack);
  put(box(.44,.019,.17,.009,dark),-.73,H/2,.005);
  put(box(.145,.012,.104,.005,new T.MeshStandardMaterial({color:0xe48b3a})),-.81,H/2+.011,.005);
  const slider=put(box(.24,.065,.155,.026,white),-.80,H/2+.028,.005,'hold');
  for(const x of [-.051,0,.051])put(box(.009,.009,.088,.004,white),x,.034,0,null,slider);
  const etch=put(engraving(),0,0,-.347);etch.rotation.y=Math.PI;
  const stickers=makeStickers(root);
  const base={};function remember(){for(const [k,v] of Object.entries(parts))base[k]=v.position.clone()}remember();
  let pressed='',press=0,turn=0,spin=0;
  const plugs={};
  for(const [key,w,d] of [['firewire',.41,.2],['jack',.12,.12]]){
    const plug=box(w,.18,d,.019,chrome);
    const grip=box(w+.045,.22,d+.035,.035,white);grip.position.y=.17;plug.add(grip);
    const relief=mesh(new T.CylinderGeometry(.047,.063,.12,24),white);relief.position.y=.33;plug.add(relief);
    root.add(plug);plug.name=key;plug.visible=false;plugs[key]={plug,depth:0,target:0};
  }
  async function loadCustom(url){
    const response=await fetch(url,{method:'HEAD'});if(!response.ok)return;
    const gltf=await new GLTFLoader().loadAsync(url),model=gltf.scene;
    const names=Object.keys(parts),nodes=Object.fromEntries(names.map(k=>[k,model.getObjectByName(k)]));
    for(const [k,o] of Object.entries(nodes)){
      if(!o)continue;
      if(k==='screen')o.traverse(child=>{if(child.isMesh)child.material=screenMat});
      parts[k]=o;
    }
    // Keep procedural controls visible for casing-only models.
    for(const [k,o] of Object.entries(parts)){if(!nodes[k])root.attach(o)}
    body.visible=false;root.add(model);remember();
    model.traverse(o=>{if(o.isMesh)o.castShadow=true});
  }
  body.traverse(o=>{if(o.isMesh)o.castShadow=true});
  return {root,parts,texture,loadCustom,stickers,press(k){pressed=k;press=1},rotate(delta){turn+=delta},plug(k){plugs[k].target=1-plugs[k].target;return Boolean(plugs[k].target)},tick(dt){
    const damp=1-Math.exp(-dt*20);spin+=(turn-spin)*damp;parts.wheel.rotation.z=-spin;
    press*=Math.exp(-dt*15);
    for(const k of ['select','menu','next','prev','play'])parts[k].position.z=base[k].z-(k===pressed?press*.025:0);
    parts.hold.position.x+=((base.hold.x+(os.hold?.15:0))-parts.hold.position.x)*damp;
    for(const [k,p] of Object.entries(plugs)){
      p.depth+=(p.target-p.depth)*damp;p.plug.visible=p.depth>.005;
      if(p.plug.visible){root.worldToLocal(parts[k].getWorldPosition(p.plug.position));p.plug.position.y+=.04+.38*(1-p.depth);p.plug.scale.y=p.depth}
    }
  }};
}
