import {Pod,tracks} from './os';
const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-./:!?()'&+%=©✓";
const font=[
'0E11111F111111','1E11111E11111E','0E11101010110E','1E11111111111E','1F10101E10101F','1F10101E101010','0E11101711110F','1111111F111111','0E04040404040E','0702020212120C','11121418141211','1010101010101F','111B1515111111','11191513111111','0E11111111110E','1E11111E101010','0E11111115120D','1E11111E141211','0F10100E01011E','1F040404040404','1111111111110E','11111111110A04','11111115151B11','11110A040A1111','11110A04040404','1F01020408101F',
'0E11131519110E','040C040404040E','0E11010204081F','1E01010601011E','02060A121F0202','1F10101E01011E','0610081E11110E','1F010204080808','0E11110E11110E','0E11110F01020C','0000001F000000','00000000000C0C','01010204081010','000C0C000C0C00','04040404040004','0E110102040004','02040808080402','08040202020408','04040800000000','0C12140C15120D','0004041F040400','19190204081313','00001F001F0000','0E11171717110E','00000102140800'];
const map:Record<string,string>={};[...chars].forEach((c,i)=>map[c]=font[i]);
const lower='abcdefghijklmnopqrstuvwxyz';
const low=[
'00000E010F110F','10101E1111111E','00000F1010100F','01010F1111110F','00000E111F100E','0609081E080808','00000F11110F01','10101E11111111','04000C0404040E','0200060202120C','10101214181412','0C04040404040E','00001A15151515','00001E11111111','00000E1111110E','00001E11111E10','00000F11110F01','00001619101010','00000F100E011E','08081E08080906','0000111111130D','00001111110A04','0000111115150A','0000110A040A11','00001111110F01','00001F0204081F'];
[...lower].forEach((c,i)=>map[c]=low[i]);
const glyphWidth=(ch:string)=>' .:!\'iIl'.includes(ch)?3:6;
function width(s:string,sx=1){return [...s].reduce((w,ch)=>w+glyphWidth(ch)*sx,0)}
function print(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,max=158,sx=1,sy=sx){
 x=Math.round(x);y=Math.round(y);c.fillStyle=color;
 for(const ch of s){const space=glyphWidth(ch);if(x+space*sx>max)return;const data=map[ch]??map[ch.toUpperCase()];
  if(data)for(let row=0;row<7;row++){const bits=parseInt(data.slice(row*2,row*2+2),16);for(let col=0;col<5;col++)if(bits&(16>>col))c.fillRect(x+(space===3?Math.max(0,Math.min(1,col-1)):col)*sx,y+row*sy,sx,sy)}
  x+=space*sx;
 }
}
export function applePath(c:CanvasRenderingContext2D){
 c.beginPath();c.moveTo(61,25);c.bezierCurveTo(55,17,45,19,37,22);c.bezierCurveTo(31,24,29,25,24,22);c.bezierCurveTo(12,17,1,25,1,39);c.bezierCurveTo(1,55,12,72,21,72);c.bezierCurveTo(26,72,29,68,35,68);c.bezierCurveTo(41,68,45,72,49,71);c.bezierCurveTo(56,70,62,60,65,52);c.bezierCurveTo(52,47,51,33,61,25);c.closePath();
 c.moveTo(35,19);c.bezierCurveTo(34,9,42,2,52,1);c.bezierCurveTo(52,9,45,18,35,19);c.closePath();
}
const fmt=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
export function drawLCD(c:CanvasRenderingContext2D,m:Pod){
 c.imageSmoothingEnabled=false;
 const tint=m.brightness;
 const bg='rgb('+[153+17*tint,165+34*tint,149+74*tint].map(Math.round).join(',')+')';
 const l=Math.round(87-m.contrast*.69);const fg='rgb('+[l,l+7,l-2].join(',')+')';
 const r=(x:number,y:number,w:number,h:number,color=fg)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};
 const p=(s:string,x:number,y:number,max?:number)=>print(c,s,x,y,fg,max,1,2);
 const small=(s:string,x:number,y:number,max?:number)=>print(c,s,x,y,fg,max);
 const center=(s:string,y:number,k=1)=>print(c,s,(160-width(s,k))/2,y,fg,158,k,k);
 const rect=(x:number,y:number,w:number,h:number)=>{r(x,y,w,1);r(x,y+h-1,w,1);r(x,y,1,h);r(x+w-1,y,1,h)};
 r(0,0,160,128,bg);
 if(m.boot){c.save();c.translate(62,41);c.scale(.54,.54);applePath(c);c.fillStyle=fg;c.fill();c.restore();center('Starting...',96);return}
 const title=m.title;
 print(c,title.length>17?title.slice(0,17):title,(160-Math.min(width(title),104))/2,2,fg,128,1,2);
 r(0,18,160,1);
 if(m.playing){for(let i=0;i<5;i++)r(5+i,5+i,1,9-2*i)}else if(m.page.id==='Now Playing'){r(5,5,2,9);r(9,5,2,9)}
 if(m.locked){rect(15,4,7,8);r(14,8,9,6)}
 rect(135,4,20,10);r(155,7,2,4);
 const bars=m.charging?1+(Math.floor(performance.now()/220)%4):Math.ceil(m.battery*4);
 for(let i=0;i<bars;i++)r(137+i*4,6,3,6);
 const entries=m.entries();
 if(entries.length){
  const maxRows=6;const start=Math.max(0,Math.min(m.page.index-4,entries.length-maxRows));const right=entries.length>maxRows?151:158;
  entries.slice(start,start+maxRows).forEach((e,i)=>{
   const y=20+i*18,active=i+start===m.page.index;
   if(active)r(1,y,right-1,18);
   const ink=active?bg:fg;
   print(c,e.label,5,y+2,ink,right-(e.value?width(e.value)+7:e.id?11:2),1,2);
   if(e.id){for(let j=0;j<4;j++){r(right-9+j,y+5+j,1,1,ink);r(right-9+j,y+11-j,1,1,ink)}}
   if(e.value)print(c,e.value,right-width(e.value)-4,y+2,ink,right,1,2);
  });
  if(entries.length>maxRows){r(155,23,1,101);r(153,23+Math.round(start/(entries.length-6)*53),5,47)}
 }else if(m.page.id==='Now Playing'){
  const t=tracks[m.track];small((m.queue.indexOf(m.track)+1)+' of '+m.queue.length,6,23);
  const title=t[1];const shift=title.length>24?Math.floor(performance.now()/350)%(title.length+4):0;
  p(shift?(title+'    '+title).slice(shift):title,6,38,155);p(t[0],6,58);p(t[2],6,78);
  rect(6,101,148,8);r(8,103,Math.max(1,Math.round(144*m.elapsed/t[3])),4);
  small(fmt(m.elapsed),6,117);small('-'+fmt(t[3]-m.elapsed),121,117);
  if(m.nowMode==='seek')small('SEEK',67,117);else if(m.volume!==.23)small('VOL '+Math.round(m.volume*100),61,117);
 }else if(m.page.id==='Contrast'){
  center('Contrast',41,2);rect(10,79,140,13);r(13,82,m.contrast*1.34,7);center(m.contrast+'%',103);
 }else if(m.page.id==='About'){
  ['Songs: 12','Capacity: 4.6 GB','Available: 3.1 GB','Version 1.0','Serial No.','EXHIBIT-001'].forEach((s,i)=>p(s,5,22+i*17));
 }else if(m.page.id==='Legal'){
  ['© 2001','Apple Computer, Inc.','All rights reserved.','','Independent exhibit.','Not affiliated.'].forEach((s,i)=>small(s,6,27+i*15));
 }else if(m.page.id==='Contact'){
  p(m.page.data??'',7,32);small('Sample contact',7,59);small('No contact details',7,75);
 }else if(m.page.id==='Clock'){
  const d=new Date();const s=d.toLocaleTimeString('en-GB');center(s,63,3);center(d.toLocaleDateString('en-GB'),95);
 }else if(m.page.id==='Calendar'){
  const now=new Date();const d=new Date(now.getFullYear(),now.getMonth()+m.calendar,1);
  center(d.toLocaleDateString('en-US',{month:'long',year:'numeric'}),25);
  for(let i=0;i<7;i++)small('SMTWTFS'[i],8+i*21,40);
  const total=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
  for(let i=0;i<total;i++){const pos=d.getDay()+i;const x=6+pos%7*21,y=55+Math.floor(pos/7)*12;
   const today=m.calendar===0&&i+1===now.getDate();if(today)r(x-2,y-2,16,11);print(c,String(i+1),x,y,today?bg:fg)}
 }else if(m.page.id==='Diagnostics'){
  ['I/O DIAGNOSTICS','LCD 160 X 128','FIREWIRE '+(m.charging?'ON':'OFF'),'BATTERY '+Math.round(m.battery*100)+'%','HOLD '+(m.locked?'ON':'OFF'),'MENU TO EXIT'].forEach((s,i)=>small(s,6,26+i*16));
 }else if(m.page.id==='Brick'){
  const g=m.game;
  g.bricks.forEach((v,i)=>{if(v)r(4+i%8*19,28+Math.floor(i/8)*9,16,6)});
  r(g.paddle-14,113,28,4);r(g.x-1,g.y-1,3,3);
  small(String(g.score),5,120);small('LIVES '+g.lives,110,120);
  if(!g.run){r(33,79,94,15,bg);center(g.lives<=0?'Game Over':g.bricks.some(Boolean)?'Press Select':'You Win!',83)}
 }
 c.fillStyle='rgba(20,28,20,.14)';for(let y=1;y<128;y+=2)for(let x=1;x<160;x+=2)c.fillRect(x,y,1,1);
}
