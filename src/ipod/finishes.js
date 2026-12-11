import * as T from 'three';

function roundOutline(w,h,r){
  const x=w/2,y=h/2,p=new T.Shape();
  p.moveTo(-x+r,-y);p.lineTo(x-r,-y);p.quadraticCurveTo(x,-y,x,-y+r);
  p.lineTo(x,y-r);p.quadraticCurveTo(x,y,x-r,y);p.lineTo(-x+r,y);
  p.quadraticCurveTo(-x,y,-x,y-r);p.lineTo(-x,-y+r);p.quadraticCurveTo(-x,-y,-x+r,-y);
  return p;
}
export function crystal(w,h){
  const shape=roundOutline(w-.025,h-.025,.145);
  shape.holes.push(roundOutline(w-.12,h-.12,.105));
  return new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.125,bevelSize:.009,bevelThickness:.012,bevelSegments:3}),
    new T.MeshPhysicalMaterial({color:0xf9fcff,roughness:.075,transmission:.94,ior:1.49,thickness:.15,clearcoat:1}));
}
export function engraving(){
  const c=document.createElement('canvas');c.width=768;c.height=1248;
  const g=c.getContext('2d');g.textAlign='center';g.fillStyle='#959997';
  g.save();g.translate(384,355);g.scale(.83,.83);
  g.beginPath();g.moveTo(0,-29);g.bezierCurveTo(-30,-45,-55,-26,-55,4);
  g.bezierCurveTo(-55,35,-32,72,-15,64);g.quadraticCurveTo(0,55,14,63);
  g.bezierCurveTo(31,72,48,42,55,23);g.bezierCurveTo(32,14,32,-8,51,-19);
  g.bezierCurveTo(35,-42,15,-38,0,-29);g.fill();
  g.beginPath();g.moveTo(0,-36);g.quadraticCurveTo(-1,-62,26,-67);g.quadraticCurveTo(26,-43,0,-36);g.fill();g.restore();
  function line(text,y,size){g.font=size+'px Arial, sans-serif';g.fillText(text,384,y);}
  line('iPod',504,77);g.strokeStyle=g.fillStyle;g.lineWidth=3;
  g.beginPath();g.roundRect(335,878,98,43,9);g.stroke();line('5GB',909,27);
  line('Designed by Apple in California',981,20);line('Model No. M8541',1011,17);line('Serial No. U2140SIMLG6',1041,17);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(1.79,3.19),new T.MeshStandardMaterial({
    map,metalness:.65,roughness:.5,alphaTest:.4,alphaToCoverage:true,bumpMap:map,bumpScale:-.002
  }));
}
export function keyedSocket(width,depth,height,mat){
  const s=new T.Shape(),x=width/2,y=depth/2;
  s.moveTo(-x,-y);s.lineTo(x-.065,-y);s.lineTo(x,-y+.055);
  s.lineTo(x,y-.055);s.lineTo(x-.065,y);s.lineTo(-x,y);s.closePath();
  const geo=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);return new T.Mesh(geo,mat);
}
