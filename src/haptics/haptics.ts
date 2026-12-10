export type Cue='wheel'|'ring'|'select'|'hold'|'cable';
const patterns:Record<Cue,number|number[]>={wheel:9,ring:17,select:[12,16,8],hold:[12,23,16],cable:[23,19,34]};
export class Haptics {
 enabled=false;
 unlock(){this.enabled=true}
 play(cue:Cue){try{if(this.enabled&&typeof navigator.vibrate==='function')navigator.vibrate(patterns[cue]);}catch{/* unsupported or disabled */}}
}
