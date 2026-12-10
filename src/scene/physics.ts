export const snapRadiusPx=(width:number)=>Math.min(49,Math.max(28,width*.052));
export function dockBlend(screenDistance:number, radius:number){return Math.max(0,Math.min(1,(radius*2.15-screenDistance)/(radius*1.15)))}
export function readyToDock(screenDistance:number,radius:number,worldDistance:number){return screenDistance<radius&&worldDistance<.66}
export function spring(x:number,v:number,to:number,dt:number,stiffness=33,damping=9.4):[number,number]{
 const capped=Math.max(0,Math.min(.035,dt)); const velocity=v+((to-x)*stiffness-v*damping)*capped;
 return [x+velocity*capped,velocity]
}
