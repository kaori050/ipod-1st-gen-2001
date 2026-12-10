export const tracks = [
 ['Daft Punk','Digital Love','Discovery',301],['Daft Punk','Something About Us','Discovery',232],
 ['Radiohead','Everything in Its Right Place','Kid A',251],['Radiohead','Idioteque','Kid A',309],
 ['Gorillaz','Clint Eastwood','Gorillaz',341],['Gorillaz','19-2000','Gorillaz',210],
 ['Linkin Park','In the End','Hybrid Theory',216],['Linkin Park','Papercut','Hybrid Theory',185],
 ['Moby','Porcelain','Play',241],['Moby','Natural Blues','Play',254],
 ['Coldplay','Yellow','Parachutes',269],['Coldplay','Trouble','Parachutes',270]
] as const;
export type Button = 'menu'|'prev'|'next'|'play'|'select';
type Page = {id:string; index:number; data?:string};
type Entry = {label:string; id?:string; data?:string; track?:number; action?:()=>void; value?:string};
const menu=(...names:string[]):Entry[]=> names.map(n=>({label:n,id:n}));
const choice=(s:string[],i:number)=>s[i % s.length];
export class Pod {
 stack:Page[]=[{id:'iPod',index:0}]; track=0; queue=tracks.map((_,i)=>i); playing=false; elapsed=0;
 locked=false; charging=false; battery=.72; backlight=false; backlightLeft=0; timer=0; clicker=true; shuffle=0; repeat=0;
 contrast=58; boot=0; calendar=0; brightness=0; nowMode:'volume'|'seek'='volume'; volume=.23;
 game={x:80,y:91,vx:42,vy:-57,paddle:80,lives:3,score:0,run:false,bricks:Array.from({length:40},()=>true)};
 get page(){return this.stack[this.stack.length-1]}
 get title(){return this.page.id==='Artist'||this.page.id==='Playlist'?this.page.data!:this.page.id}
 push(id:string,data?:string){this.stack.push({id,index:0,data});if(id==='Brick')this.resetGame()}
 back(){if(this.stack.length>1)this.stack.pop()}
 entries():Entry[]{
  const trackList=(ids:number[])=>ids.map(i=>({label:tracks[i][1],track:i}));
  switch(this.page.id){
   case 'iPod':return [...menu('Music','Extras','Settings'),{label:'Shuffle Songs',action:()=>this.start(Math.floor(Math.random()*tracks.length),tracks.map((_,i)=>i),true)},{label:'Backlight',action:()=>this.toggleLight()}];
   case 'Music':return menu('Playlists','Artists','Songs','Now Playing');
   case 'Playlists':return ['On-The-Go','2001 Favorites','Workout'].map(label=>({label,id:'Playlist',data:label}));
   case 'Playlist':return trackList(this.page.data==='Workout'?[1,4,6,7,9,10]:this.page.data==='On-The-Go'?[0,5,8,11]:[0,2,4,6,8,10]);
   case 'Artists':return [...new Set(tracks.map(t=>t[0]))].map(label=>({label,id:'Artist',data:label}));
   case 'Artist':return trackList(tracks.flatMap((t,i)=>t[0]===this.page.data?[i]:[]));
   case 'Songs':return trackList(tracks.map((_,i)=>i));
   case 'Extras':return menu('Clock','Contacts','Calendar','Games');
   case 'Contacts':return ['Steve Jobs','Jony Ive','Tony Fadell'].map(label=>({label,id:'Contact',data:label}));
   case 'Games':return menu('Brick');
   case 'Settings':return [...menu('About','Contrast'),{label:'Backlight Timer',id:'Backlight Timer'},
    {label:'Clicker',value:this.clicker?'On':'Off',action:()=>{this.clicker=!this.clicker}},
    {label:'Shuffle',value:choice(['Off','Songs','Albums'],this.shuffle),action:()=>{this.shuffle=(this.shuffle+1)%3}},
    {label:'Repeat',value:choice(['Off','One','All'],this.repeat),action:()=>{this.repeat=(this.repeat+1)%3}},...menu('Legal')];
   case 'Backlight Timer':return ['Off','2s','5s','10s','Always On'].map((label,i)=>({label,value:i===this.timer?'✓':undefined,action:()=>{this.timer=i;this.backlight=i!==0;this.touch();this.back()}}));
   default:return [];
  }
 }
 touch(){if(this.timer===4){this.backlight=true;this.backlightLeft=0}else if(this.timer>0){this.backlight=true;this.backlightLeft=[0,2,5,10][this.timer]}}
 toggleLight(){this.backlight=!this.backlight;this.backlightLeft=this.backlight&&this.timer>0&&this.timer<4?[0,2,5,10][this.timer]:0}
 resetGame(){this.game={x:80,y:91,vx:42,vy:-57,paddle:80,lives:3,score:0,run:false,bricks:Array.from({length:40},()=>true)}}
 move(n:number){
  if(this.locked||this.boot||!n)return false;
  this.touch();const p=this.page;const entries=this.entries();const old=p.index;
  if(entries.length){p.index=Math.max(0,Math.min(entries.length-1,p.index+n));return old!==p.index}
  if(p.id==='Contrast')this.contrast=Math.max(11,Math.min(100,this.contrast+n*3));
  if(p.id==='Calendar')this.calendar+=n;
  if(p.id==='Brick')this.game.paddle=Math.max(16,Math.min(144,this.game.paddle+n*5));
  if(p.id==='Now Playing'){
   if(this.nowMode==='seek')this.elapsed=Math.max(0,Math.min(tracks[this.track][3]-.1,this.elapsed+n*4))
   else this.volume=Math.max(0,Math.min(1,this.volume+n*.035));
  }
  return ['Contrast','Calendar','Brick','Now Playing'].includes(p.id);
 }
 press(key:Button){
  if(this.locked||this.boot)return false;
  this.touch();
  if(key==='menu'){this.back();return true}
  if(this.page.id==='Brick'){
   if(key==='select'||key==='play'){
    if(this.game.lives<=0||!this.game.bricks.some(Boolean))this.resetGame();
    this.game.run=!this.game.run;
   } else this.move(key==='prev'?-1:1);
   return true;
  }
  if(key==='prev'||key==='next'){
   if(key==='prev'&&this.elapsed>3){this.elapsed=0;return true}this.stepTrack(key==='prev'?-1:1,false);return true;
  }
  if(key==='play'){this.playing=!this.playing;if(this.playing&&this.page.id!=='Now Playing')this.push('Now Playing');return true}
  const entries=this.entries();const e=entries[this.page.index];
  if(this.page.id==='Now Playing'){this.nowMode=this.nowMode==='volume'?'seek':'volume';return true}
  if(e?.track!==undefined)this.start(e.track,entries.flatMap(r=>r.track===undefined?[]:[r.track]));
  else if(e?.action)e.action();
  else if(e?.id){this.push(e.id,e.data);if(e.id==='Backlight Timer')this.page.index=this.timer}
  return true;
 }
 start(track:number,queue:number[],random=false){
  this.queue=queue;this.track=track;this.elapsed=0;this.playing=true;this.nowMode='volume';
  if(random)this.shuffle=1;
  if(this.page.id!=='Now Playing')this.push('Now Playing');
 }
 stepTrack(d:number,automatic:boolean){
  if(automatic&&this.repeat===1){this.elapsed=0;return}
  const at=Math.max(0,this.queue.indexOf(this.track));const L=this.queue.length;
  if(automatic&&at===L-1&&!this.repeat&&!this.shuffle){this.elapsed=0;this.playing=false;return}
  let to=(at+d+L)%L;
  if(d>0&&this.shuffle===1&&L>1)to=(at+1+Math.floor(Math.random()*(L-1)))%L;
  if(d>0&&this.shuffle===2&&tracks[this.queue[to]][2]!==tracks[this.track][2]){
   const albums=this.queue.filter((i,j,a)=>tracks[i][2]!==tracks[this.track][2]&&a.findIndex(k=>tracks[k][2]===tracks[i][2])===j);
   if(albums.length)to=this.queue.indexOf(albums[Math.floor(Math.random()*albums.length)]);
  }
  this.track=this.queue[to];this.elapsed=0;
 }
 tick(dt:number){
  if(this.boot>0)this.boot=Math.max(0,this.boot-dt);
  if(this.backlightLeft>0){this.backlightLeft=Math.max(0,this.backlightLeft-dt);if(!this.backlightLeft)this.backlight=false}
  this.brightness+=(Number(this.backlight)-this.brightness)*Math.min(1,dt*5);
  this.battery=Math.max(0,Math.min(1,this.battery+dt*(this.charging?.002:this.playing?-.00010:-.00002)));
  if(this.playing){this.elapsed+=dt;if(this.elapsed>=tracks[this.track][3])this.stepTrack(1,true)}
  if(this.page.id!=='Brick'||!this.game.run||this.locked)return;
  const g=this.game;g.x+=g.vx*dt;g.y+=g.vy*dt;
  if(g.x<3||g.x>157){g.x=Math.max(3,Math.min(157,g.x));g.vx*=-1}
  if(g.y<20){g.y=20;g.vy=Math.abs(g.vy)}
  if(g.y>=111&&g.y<=116&&g.vy>0&&Math.abs(g.x-g.paddle)<17){g.y=110;g.vy=-Math.abs(g.vy)*1.02;g.vx=(g.x-g.paddle)*5}
  if(g.y>126){g.lives--;g.run=false;g.x=g.paddle;g.y=105;g.vx=42;g.vy=-57}
  for(let i=0;i<40;i++){const x=4+i%8*19,y=28+Math.floor(i/8)*9;
   if(g.bricks[i]&&g.x>x-2&&g.x<x+19&&g.y>y-2&&g.y<y+8){g.bricks[i]=false;g.score+=10;g.vy*=-1;break}
  }
  if(!g.bricks.some(Boolean))g.run=false;
 }
}
