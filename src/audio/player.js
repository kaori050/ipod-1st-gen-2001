const apis=new Map();
function sdk(src,ready){
  if(!apis.has(src)) apis.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timer=setTimeout(()=>reject(Error('Player service timed out.')),15000);
    ready(()=>{clearTimeout(timer);resolve()});
    script.src=src;script.onerror=()=>{clearTimeout(timer);reject(Error('Player service unavailable.'))};document.head.append(script);
  }).catch(e=>{apis.delete(src);throw e}));
  return apis.get(src);
}
export function parseTrack(raw,title){
  const u=new URL(raw);
  if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('Use an HTTP or HTTPS track link.');
  const host=u.hostname.replace(/^www\./,'');let kind='audio',id=u.href;
  if(['music.youtube.com','youtube.com','youtu.be'].includes(host)){
    kind='youtube';id=host==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v');
    if(!/^[\w-]{11}$/.test(id||''))throw Error('Copy the link to an individual YouTube track.');
  } else if(host==='open.spotify.com'){
    kind='spotify';id=u.pathname.match(/\/track\/([A-Za-z0-9]{22})(?:\/|$)/)?.[1];
    if(!id)throw Error('Copy a Spotify track link.');
  } else if(host==='soundcloud.com'||host==='on.soundcloud.com'){kind='soundcloud'}
  const name=title.trim() || (kind==='audio'||kind==='soundcloud'?decodeURIComponent(u.pathname.split('/').filter(Boolean).pop()||'Audio track'):kind==='spotify'?'Spotify · '+id.slice(-6):'YouTube · '+id);
  return {kind,id,name};
}
export function createPlayer(host,notice,onEnd){
  let adapter=null,token=0,volume=.65,playing=false,position=0,duration=0;
  function clear(){token++;adapter?.dispose();adapter=null;host.replaceChildren();playing=false;position=duration=0}
  async function load(track){
    clear();const stamp=token,active=()=>stamp===token;
    const fail=()=>{if(active()){playing=false;notice('Playback unavailable. Check the link or use a local audio file.')}};
    try{
      if(track.kind==='audio'){
        const audio=new Audio(track.id);audio.volume=volume;
        audio.ontimeupdate=()=>{position=audio.currentTime;duration=audio.duration||0};
        audio.onplay=()=>playing=true;audio.onpause=()=>playing=false;audio.onended=onEnd;audio.onerror=fail;
        adapter={play:()=>audio.play().catch(fail),pause:()=>audio.pause(),volume:v=>audio.volume=v,dispose:()=>{audio.onerror=audio.onended=audio.onplay=audio.onpause=audio.ontimeupdate=null;audio.pause();audio.removeAttribute('src');audio.load()}};
        await audio.play();return;
      }
      const node=document.createElement('div');host.append(node);
      if(track.kind==='youtube'){
        await sdk('https://www.youtube.com/iframe_api',ok=>{window.onYouTubeIframeAPIReady=ok});if(!active())return;
        const p=new YT.Player(node,{width:240,height:200,videoId:track.id,playerVars:{playsinline:1},events:{onReady:()=>{if(active()){p.setVolume(volume*100);p.playVideo()}},onStateChange:e=>{if(active()){playing=e.data===1;if(e.data===0)onEnd()}},onError:fail}});
        adapter={play:()=>p.playVideo?.(),pause:()=>p.pauseVideo?.(),volume:v=>p.setVolume?.(v*100),clock:()=>[p.getCurrentTime?.()||0,p.getDuration?.()||0],dispose:()=>p.destroy()};
      } else if(track.kind==='spotify'){
        await sdk('https://open.spotify.com/embed/iframe-api/v1',ok=>{window.onSpotifyIframeApiReady=api=>{window.spotifyEmbed=api;ok()}});if(!active())return;
        window.spotifyEmbed.createController(node,{uri:'spotify:track:'+track.id,width:270,height:152},p=>{
          if(!active()){p.destroy();return}
          adapter={play:()=>p.play(),pause:()=>p.pause(),volume:()=>notice('Use your device volume for Spotify.'),dispose:()=>p.destroy()};
          p.addListener('playback_update',({data})=>{if(active()){playing=!data.isPaused;position=data.position/1000;duration=data.duration/1000}});
          p.play();
        });
      }else{
        await sdk('https://w.soundcloud.com/player/api.js',ok=>{const check=()=>window.SC?.Widget?ok():document.querySelector('script[src*="w.soundcloud.com/player/api.js"]')?.addEventListener('load',ok,{once:true});queueMicrotask(check)});if(!active())return;
        const frame=document.createElement('iframe');frame.title='SoundCloud player';frame.allow='autoplay';frame.width=270;frame.height=145;frame.src='https://w.soundcloud.com/player/?url='+encodeURIComponent(track.id);node.append(frame);
        const p=SC.Widget(frame),ev=SC.Widget.Events;
        p.bind(ev.READY,()=>{p.setVolume(volume*100);p.play();p.getDuration(ms=>duration=ms/1000)});
        p.bind(ev.PLAY,()=>playing=true);p.bind(ev.PAUSE,()=>playing=false);p.bind(ev.PLAY_PROGRESS,e=>position=e.currentPosition/1000);p.bind(ev.FINISH,onEnd);p.bind(ev.ERROR,fail);
        adapter={play:()=>p.play(),pause:()=>p.pause(),volume:v=>p.setVolume(v*100),dispose:()=>{for(const event of Object.values(ev))p.unbind(event);frame.remove()}};
      }
      notice('Use the service player if your browser requires another press to play.');
    }catch{fail()}
  }
  return {load,clear,pause(){adapter?.pause()},toggle(){if(playing)adapter?.pause();else adapter?.play()},changeVolume(step){volume=Math.max(0,Math.min(1,volume+step*.05));adapter?.volume(volume)},get volume(){return volume},get playing(){return playing},clock:()=>adapter?.clock?.()||[position,duration]};
}
