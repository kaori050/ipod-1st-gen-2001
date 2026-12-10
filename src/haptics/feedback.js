export function pulse(kind) {
  navigator.vibrate?.({ wheel:5, button:12, toggle:[8,14,9], lift:7, land:18 }[kind]);
}
