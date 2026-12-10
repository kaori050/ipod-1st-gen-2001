export function createOS(player) {
  const tracks=[{name:'First Light',artist:'Hardware Archive',album:'Studio Sessions',kind:'audio',id:'./public/audio/first-light.wav'}];
  let stack=[{name:'iPod',cursor:0}], current=-1,hold=false,backlight=false,repeat=false,shuffle=false,volumeUntil=0, sync='',version=0;
  let ball,paddle,blocks,lives,previous=0;
  const page=()=>stack.at(-1),push=name=>stack.push({name,cursor:0});
  function resetGame(){ball={x:78,y:82,vx:46,vy:-56};paddle=80;blocks=Array(24).fill(true);lives=3}
  function items(){
    switch(page().name){
      case 'iPod':return ['Playlists','Browse','Settings','Extras','Backlight','Now Playing'];
      case 'Playlists':return ['All Songs'];
      case 'Browse':return ['Artists','Albums','Songs'];
      case 'Artists':return [...new Set(tracks.map(t=>t.artist||'Unknown Artist'))];
      case 'Albums':return [...new Set(tracks.map(t=>t.album||'Unknown Album'))];
      case 'Settings':return ['Repeat: '+(repeat?'All':'Off'),'Shuffle: '+(shuffle?'On':'Off'),'Backlight: '+(backlight?'On':'Off'),'About'];
      case 'Extras':return ['Brick','Clock'];
      default:return listTracks().map(t=>t.name);
    }
  }
  function listTracks(){return tracks.filter(t=>!page().filter||(t[page().field]||(page().field==='artist'?'Unknown Artist':'Unknown Album'))===page().filter)}
  function play(index){if(index<0||index>=tracks.length)return;current=index;player.load(tracks[index]);if(page().name!=='Now Playing')push('Now Playing');version++}
  function next(step=1,automatic=false){
    if(automatic&&!repeat&&!shuffle&&current===tracks.length-1)return;
    const i=shuffle&&tracks.length>1?(Math.max(0,current)+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length:(current+step+tracks.length)%tracks.length;
    play(i);
  }
  function select(){
    const p=page(),name=p.name,item=items()[p.cursor];
    if(name==='Now Playing'){if(current<0)play(0);else player.toggle();return}
    if(name==='Brick'){if(!lives||!blocks.some(Boolean))resetGame();return}
    if(['Clock','About'].includes(name))return;
    if(name==='Settings'){if(p.cursor===0)repeat=!repeat;else if(p.cursor===1)shuffle=!shuffle;else if(p.cursor===2)backlight=!backlight;else push('About');return}
    if(['Songs','All Songs','Track list'].includes(name)){play(tracks.indexOf(listTracks()[p.cursor]));return}
    if(name==='Albums'||name==='Artists'){stack.push({name:'Track list',cursor:0,field:name==='Albums'?'album':'artist',filter:item});return}
    if(item==='Backlight'){backlight=!backlight;return}
    if(item==='Brick')resetGame();
    if(item)push(item);
  }
  function action(key,step=1){version++;
    if(key==='hold'){hold=!hold;return}
    if(hold)return;
    if(key==='wheel'){
      if(page().name==='Now Playing'){player.changeVolume(step);volumeUntil=performance.now()+1200}
      else if(page().name==='Brick')paddle=Math.max(15,Math.min(145,paddle+step*8));
      else page().cursor=Math.max(0,Math.min(items().length-1,page().cursor+step));return;
    }
    if(key==='menu'){if(stack.length>1)stack.pop();return}
    if(key==='select')select();
    if(key==='play'){if(current<0)play(0);else player.toggle()}
    if(key==='prev'||key==='next')next(key==='prev'?-1:1);
  }
  const screen=document.createElement('canvas');screen.width=160;screen.height=128;
  const g=screen.getContext('2d'),ink='#283025';
  function draw(now){
    const p=page(),bg=backlight?'#dcebe1':'#bdc9a7';
    g.fillStyle=bg;g.fillRect(0,0,160,128);g.fillStyle=ink;g.font='bold 12px monospace';g.textAlign='center';g.fillText(p.filter||p.name,79,13,112);g.textAlign='left';
    g.strokeStyle=ink;g.strokeRect(139.5,4.5,14,7);g.fillRect(141,6,10,4);g.fillRect(154,6,2,4);g.fillRect(0,17,160,1);
    g.fillText(hold?'H':player.playing?'▶':'',3,13);
    const line=(s,y)=>g.fillText(s,5,y,150);
    if(sync){line('Syncing…',57);line(sync,78)}
    else if(p.name==='Now Playing'){
      const [pos,dur]=player.clock(),vol=now<volumeUntil;
      line(current<0?'Select a song':tracks[current].name,43);line(current<0?'':tracks[current].artist||'Online / imported',63);
      line(vol?'Volume':player.playing?'Playing':'Paused',89);
      g.strokeRect(5,96,150,9);g.fillRect(7,98,Math.min(146,146*(vol?player.volume:dur?pos/dur:0)),5);
      const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');line(time(pos)+' / '+time(dur),122);
    }else if(p.name==='About'){line('iPod • 5 GB',47);line('Songs: '+tracks.length,68);line('Model M8541',90)}
    else if(p.name==='Clock')line(new Date().toLocaleTimeString(),68);
    else if(p.name==='Brick'){
      const dt=Math.min(.04,(now-previous)/1000);
      if(lives&&blocks.some(Boolean)&&!hold){
        ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
        if(ball.x<3||ball.x>157){ball.vx*=-1;ball.x=Math.max(3,Math.min(157,ball.x))}
        if(ball.y<21)ball.vy=Math.abs(ball.vy);
        if(ball.y>=112&&ball.vy>0&&Math.abs(ball.x-paddle)<17)ball.vy=-Math.abs(ball.vy);
        if(ball.y>128){lives--;Object.assign(ball,{x:80,y:82,vy:-56})}
        if(ball.y>=27&&ball.y<51){const i=Math.floor((ball.y-27)/8)*8+Math.floor(ball.x/20);if(blocks[i]){blocks[i]=false;ball.vy*=-1}}
      }
      blocks.forEach((v,i)=>{if(v)g.fillRect(i%8*20+1,27+Math.floor(i/8)*8,18,6)});
      g.fillRect(paddle-14,115,28,4);g.fillRect(ball.x,ball.y,3,3);
      if(!lives||!blocks.some(Boolean))line('Select to restart',81);
    }else{const rows=items(),start=Math.max(0,p.cursor-5);
      rows.slice(start,start+6).forEach((item,i)=>{const y=20+i*17,selected=i+start===p.cursor;g.fillStyle=selected?ink:bg;g.fillRect(0,y,160,17);g.fillStyle=selected?bg:ink;line(item,y+13);if(!['Songs','Track list','All Songs','Settings'].includes(p.name))g.fillText('›',148,y+13)});
    }
    previous=now;
  }
  return {screen,draw,action,next,add(track){tracks.push(track);play(tracks.length-1)},sync(s){sync=s},get hold(){return hold},get version(){return version}};
}
