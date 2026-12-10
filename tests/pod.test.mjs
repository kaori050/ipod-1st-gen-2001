import test from 'node:test';
import assert from 'node:assert/strict';
import { Pod, tracks } from '../src/os/os.ts';

const select=(m,i)=>{m.move(i-m.page.index);m.press('select')};
test('navigate the 12-song library and use playback controls',()=>{
 const m=new Pod();select(m,0);select(m,2);
 assert.equal(m.entries().length,12);select(m,0);
 assert.equal(m.title,'Now Playing');assert.equal(tracks[m.track][1],'Digital Love');assert.equal(m.playing,true);
 m.tick(4);assert.equal(m.elapsed,4);m.press('prev');assert.equal(m.elapsed,0);
 m.press('next');assert.equal(m.track,1);m.press('play');assert.equal(m.playing,false);
 m.press('select');m.move(2);assert.equal(m.elapsed,8);
});
test('Hold blocks every standard control while charging still advances',()=>{
 const m=new Pod();m.locked=true;m.charging=true;
 assert.equal(m.move(1),false);assert.equal(m.press('select'),false);
 const first=m.battery;m.tick(5);assert(m.battery>first);assert.equal(m.page.id,'iPod');
});
test('Backlight timer uses elapsed simulation time; contrast is clamped',()=>{
 const m=new Pod();select(m,2);select(m,2);select(m,1);
 assert.equal(m.backlight,true);m.tick(2.1);assert.equal(m.backlight,false);
 select(m,1);m.move(100);assert.equal(m.contrast,100);m.move(-100);assert.equal(m.contrast,11);
});
test('Brick responds to the scroll wheel, tracks hits, and can restart',()=>{
 const m=new Pod();select(m,1);select(m,3);select(m,0);
 assert.equal(m.title,'Brick');m.move(4);assert.equal(m.game.paddle,100);
 m.press('select');assert.equal(m.game.run,true);
 Object.assign(m.game,{x:10,y:30,vx:0,vy:-32});m.tick(.02);
 assert.equal(m.game.score,10);assert.equal(m.game.bricks.filter(Boolean).length,39);
 m.game.lives=0;m.press('select');assert.equal(m.game.lives,3);assert.equal(m.game.run,true);
});
test('artist playback stays in the corresponding list',()=>{
 const m=new Pod();select(m,0);select(m,1);select(m,1);select(m,0);
 assert.deepEqual(m.queue,[2,3]);m.press('next');assert.equal(m.track,3);
 m.tick(tracks[3][3]+1);assert.equal(m.playing,false);
});
test('repeat and shuffle do not corrupt the queue',()=>{
 const m=new Pod();m.start(0,[0,1,2],true);m.press('next');assert.notEqual(m.track,0);
 assert(m.queue.includes(m.track));m.repeat=1;const t=m.track;m.elapsed=tracks[t][3]-.01;m.tick(.05);
 assert.equal(m.track,t);assert.equal(m.elapsed,0);
});
test('Extras contains simulator clock, contacts and calendar',()=>{
 const m=new Pod();select(m,1);select(m,1);select(m,1);assert.equal(m.page.data,'Jony Ive');
 m.press('menu');m.press('menu');select(m,2);m.move(2);assert.equal(m.calendar,2);
});
