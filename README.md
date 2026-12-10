# iPod 1st Gen - 2001

A tactile, full-screen recreation of the first iPod and its FireWire charger. No toolbar, camera panel or external menus: the hardware is the interface.

## Run

Node.js 22.16+ (Node.js 24 LTS recommended):

```sh
npm install && npm run dev
```

Open the Local URL printed by Vite. Run `npm test` for state-machine and interaction math tests, and `npm run build` for the static production bundle. The app works without remote models, fonts, recordings, or textures.

## Interact

- Select **Start** to unlock Web Audio and enable vibration where the device and browser support it.
- Drag the body outside the controls to lift and turn it in 3D. A quick flick carries angular momentum. Let go to set it back down; the rotation and vertical movement are damped.
- Draw a circle on the mechanical wheel, or scroll over it, to step through the 160 × 128 display. The outer buttons and center Select depress. Press or slide the top Hold switch to lock the controls.
- Drag the white connector over the iPod’s FireWire port and release when it aligns. The flexible cord follows the head, the screen shows charging, and the connection makes a mechanical click and a short power chime. Drag the connector away to unplug it.
- Arrow Up/Down steps the wheel, Enter is Select, M or Escape is Menu, Space is Play/Pause, and Left/Right skips tracks. These shortcuts work after Start. Under Extras → Games → Brick, turn the wheel to move the paddle.
- The room, hardware and music are procedural. The named tracks demonstrate metadata and original synthesized patterns; they are not the commercial recordings.

## Audio and haptics

Web Audio shapes filtered noise and short pitched envelopes into separate wheel detents, outer-button presses and releases, center Select, the Hold toggle, the lift/landing, and the FireWire connector. Noise transients have subtly different stereo positions and the room layer is quiet. Haptics use the Vibration API: a 9 ms wheel pulse plus distinct patterns for the outer keys, Select, Hold, and docking. Unsupported, disabled, or blocked vibration is a no-op, including on browsers that never expose this API.

## Historical and implementation notes

The glossy layered face, reflective steel back, rotating wheel and FireWire hardware are based on the 2001 5 GB scroll-wheel model. [Apple’s 2001 launch release](https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/) documents 160 × 128 pixels, a white LED backlight, FireWire and the wheel. The requested Music/Extras menu arrangement is a reconstruction, not an original 1.0 ROM or exact launch menu; [Apple introduced Contacts in March 2002](https://www.apple.com/newsroom/2002/03/20Apple-Introduces-10GB-iPod-2-000-Songs-in-Your-Pocket/). The dark room, audio, simulated battery data and click timbres are artistic recreations. Apple’s marks identify the historic object; this project is not affiliated with Apple.

- `src/scene/`: room, lamp, desk grain, grab physics, camera, contact shadow, and flexible cord. WebGL2 is preferred; a CSS 3D renderer preserves the device controls when WebGL2 is unavailable.
- `src/ipod/`: body meshes, layered materials, ports, moving wheel and keys, animated Hold switch.
- `src/os/`: portable state machine and native-resolution pixel renderer, including playback and Brick.
- `src/audio/`: procedural synthesis, separate switch envelopes, spatial foley and low room tone.
- `src/haptics/`: optional Vibration API patterns.

60 fps is a target, not a measured guarantee. The renderer caps device pixel ratio and budgets environment/reflection resolution; hardware and browser drivers determine performance.
