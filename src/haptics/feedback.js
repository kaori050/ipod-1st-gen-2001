export function pulse(kind) {
  navigator.vibrate?.({ wheel:4, select:13, plug:[8,16,10], unplug:8, jack:6, button:10, toggle:[8,14,9], lift:7, land:18 }[kind]);
}
