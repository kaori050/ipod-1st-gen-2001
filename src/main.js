import {createPlayer,parseTrack} from './audio/player.js';
import {unlock} from './audio/mechanics.js';
import {createOS} from './os/system.js';
const $=id=>document.getElementById(id);
const player=createPlayer($('provider'),notice,()=>os.next(1,true)),os=createOS(player);
let studio,starting=false,decalRequest=0;
function notice(message){$('hint').textContent=message}
const photo=$('photo');
photo.onerror=()=>{photo.hidden=true;$('photoFallback').hidden=false};
for(const tab of document.querySelectorAll('.tab'))tab.onclick=()=>{
  for(const other of document.querySelectorAll('.tab')){
    const selected=other===tab;other.classList.toggle('active',selected);other.setAttribute('aria-pressed',selected);$(other.dataset.tab).hidden=!selected;
  }
  if(tab.dataset.tab==='reference'&&!photo.src)photo.src='https://www.dimensionapple.com/img/photos-exact-dk-20261113/ipod-2001-5gb-front.jpg';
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
$('decal').onclick=()=>{studio?.rear();$('stickers').showModal()};
$('done').onclick=()=>$('stickers').close();
function place(){studio?.placeDecal(Number($('dx').value)/100,Number($('dy').value)/100,Number($('size').value)/100)}
for(const id of ['dx','dy','size'])$(id).oninput=place;
$('imageFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  const stamp=++decalRequest,url=URL.createObjectURL(file),img=new Image();img.src=url;
  try{await img.decode();if(stamp===decalRequest){studio?.setDecal(img);place()}}
  catch{notice('The decal could not be decoded. Try a PNG or JPEG.')}
  finally{URL.revokeObjectURL(url)}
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
