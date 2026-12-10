import test from 'node:test';
import assert from 'node:assert/strict';
import {dockBlend,readyToDock,snapRadiusPx,spring} from '../src/scene/physics.ts';
test('snap threshold is usable on small screens but bounded on desktop',()=>{
 assert.equal(snapRadiusPx(320),28);assert.equal(snapRadiusPx(1920),49);
 const r=snapRadiusPx(650);assert.equal(dockBlend(0,r),1);
 assert.equal(dockBlend(r*3,r),0);assert(dockBlend(r*1.5,r)>0);
});
test('a visual overlap alone does not connect a distant cable',()=>{
 assert.equal(readyToDock(7,30,.9),false);assert.equal(readyToDock(36,30,.2),false);assert.equal(readyToDock(7,30,.2),true)
});
test('a released body settles onto the desk without persistent oscillation',()=>{
 let x=1.6,v=.25;
 for(let i=0;i<180;i++)[x,v]=spring(x,v,.415,1/60);
 assert(Math.abs(x-.415)<.002);assert(Math.abs(v)<.006);
});
