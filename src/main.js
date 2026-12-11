import {createPlayer,parseTrack} from './audio/player.js';
import {unlock} from './audio/mechanics.js';
import {createOS} from './os/system.js';
const $=id=>document.getElementById(id);
const player=createPlayer($('provider'),notice,()=>os.next(1,true)),os=createOS(player);
let studio,starting=false,decoding=false;
function notice(message){$('hint').textContent=message}
const photo=$('photo');
photo.onerror=()=>{photo.hidden=true;$('photoFallback').hidden=false};
for(const tab of document.querySelectorAll('.tab'))tab.onclick=()=>{
  for(const other of document.querySelectorAll('.tab')){
    const selected=other===tab;other.classList.toggle('active',selected);other.setAttribute('aria-pressed',selected);$(other.dataset.tab).hidden=!selected;
  }
  if(tab.dataset.tab==='reference'&&!photo.src)photo.src='./images/ipod-front.jpg';
};
$('start').onclick=async()=>{
  if(starting)return;starting=true;unlock();$('archive').hidden=true;$('studio').hidden=false;
  try{
    if(studio)studio.resume();else{const {createStudio}=await import('./scene/studio.js');studio=createStudio($('viewport'),os,notice)}
  }catch(e){console.error(e);notice('The 3D studio needs WebGL 2 and the Three.js package. Run npm install and enable hardware acceleration.')}
  starting=false;
};
$('back').onclick=()=>{studio?.pause();player.pause();$('studio').hidden=true;$('archive').hidden=false;$('start').focus()};
const toolsMenu=document.querySelector('.studio-tools details');
for(const button of toolsMenu.querySelectorAll('button'))button.addEventListener('click',()=>{toolsMenu.open=false});
$('load').onclick=()=>$('library').showModal();
function refreshStickers(){
  const {layers,index,limit}=studio.stickers;
  $('layer').replaceChildren(...layers.map((layer,i)=>new Option((i+1)+'. '+layer.name,i)));
  $('layer').selectedIndex=index;
  const layer=layers[index];
  for(const [id,key] of [['dx','x'],['dy','y'],['size','size']]){
    $(id).disabled=!layer;
    if(layer) $(id).value=Math.round(layer[key]*100);
  }
  $('removeSticker').disabled=$('layer').disabled=!layer;
  $('imageFile').disabled=decoding||layers.length>=limit;
  $('stickerStatus').textContent=layers.length+' / '+limit+' stickers';
}
$('decal').onclick=()=>{if(studio){studio.rear();refreshStickers();$('stickers').showModal()}};
$('done').onclick=()=>$('stickers').close();
$('layer').onchange=e=>{studio.stickers.select(e.target.selectedIndex);refreshStickers()};
$('removeSticker').onclick=()=>{studio.stickers.remove();refreshStickers()};
function place(){studio.stickers.place(Number($('dx').value)/100,Number($('dy').value)/100,Number($('size').value)/100)}
for(const id of ['dx','dy','size'])$(id).oninput=place;
$('imageFile').onchange=async e=>{
  const file=e.target.files[0];if(!file||decoding)return;
  decoding=true;refreshStickers();e.target.value='';
  const url=URL.createObjectURL(file),img=new Image();img.src=url;
  let failed=false;
  try{await img.decode();studio.stickers.add(img,file.name)}
  catch{failed=true}
  finally{URL.revokeObjectURL(url);decoding=false;refreshStickers()}
  if(failed)$('stickerStatus').textContent='Could not read the image. Try PNG or WebP.';
};
let queue=Promise.resolve();
function sync(tracks){
  const run=async()=>{
    for(const track of tracks){$('sync').textContent='Syncing '+track.name+'…';os.sync(track.name);await new Promise(r=>setTimeout(r,650));os.add(track)}
    os.sync('');$('sync').textContent='Sync complete.';$('library').close();
  };
  queue=queue.then(run,run);
}
$('audioFile').onchange=e=>{const tracks=Array.from(e.target.files,f=>({name:f.name.replace(/\.[^.]+$/,''),kind:'audio',id:URL.createObjectURL(f)}));if(tracks.length)sync(tracks);e.target.value=''};
$('linkForm').onsubmit=e=>{e.preventDefault();try{sync([parseTrack($('url').value,$('trackTitle').value)]);e.target.reset()}catch(err){$('sync').textContent=err.message}};
