import * as T from 'three';

export function makeStickers(root){
  const limit=10, layers=[];
  let index=-1;
  // Composite ink in upload order on one surface. Opaque texels replace
  // earlier layers before lighting; only the silhouette uses MSAA coverage.
  const canvas=document.createElement('canvas');
  canvas.width=896; canvas.height=1596;
  const g=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const ink=new T.Mesh(new T.PlaneGeometry(1.79,3.19),
    new T.MeshStandardMaterial({map,roughness:.88,alphaTest:.01,alphaToCoverage:true}));
  ink.rotation.y=Math.PI; ink.position.z=-.353; ink.visible=false;
  root.add(ink);
  function paint(){
    g.clearRect(0,0,canvas.width,canvas.height);
    for(const {image,x,y,size} of layers){
      const scale=size*Math.min(canvas.width/image.width,canvas.height/image.height);
      const w=image.width*scale,h=image.height*scale;
      g.drawImage(image,(canvas.width-w)*(1+x)/2,(canvas.height-h)*(1-y)/2,w,h);
    }
    ink.visible=layers.length>0;
    map.needsUpdate=true;
  }
  return {layers,limit,get index(){return index;},
    select(i){if(layers[i])index=i;},
    add(image,name){
      if(layers.length>=limit)return;
      const copy=document.createElement('canvas');
      const scale=Math.min(1,canvas.width/image.width,canvas.height/image.height);
      copy.width=Math.max(1,Math.round(image.width*scale));copy.height=Math.max(1,Math.round(image.height*scale));
      copy.getContext('2d').drawImage(image,0,0,copy.width,copy.height);
      index=layers.push({image:copy,name,x:0,y:0,size:.55})-1;paint();
    },
    place(x,y,size){if(layers[index]){Object.assign(layers[index],{x,y,size});paint();}},
    remove(){if(index<0)return;layers.splice(index,1);index=Math.min(index,layers.length-1);paint();}
  };
}
