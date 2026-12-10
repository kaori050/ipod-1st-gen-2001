# iPod 1st Gen - 2001

A 2001-style product file and a Three.js reconstruction of the first mechanical-wheel iPod. Run from this directory with Node.js 20 or newer.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:5173. Overview contains a local illustrated front elevation. Specifications and Reference contain hardware details and a credited period-hardware photograph with a source link. Start Simulation opens the white studio.

## Hardware

Drag the casing or LCD to lift and turn the unit. Release to settle it onto the floor. Drag around the wheel, or scroll while pointing at it. Press Select to enter, Menu to return, and Play/Pause or Previous/Next for transport. The switch on the top edge locks the controls. Click a socket to insert or withdraw a connector tip. The mechanical wheel moves independently of the four surrounding buttons.

The 160 × 128 LCD contains a recreated menu system with playlists, browsing by artist/album/song, repeat, shuffle, backlight, a clock, Brick, and Now Playing. Turn the wheel during Now Playing to change volume. An original 16-second demo, First Light, is included.

A user gesture unlocks Web Audio. Wheel detents, switch travel, button presses, pickup and set-down each trigger a different synthesized transient. Supported devices also vibrate. Feedback depends on browser and system settings.

## Music and decals

Add track accepts local audio, direct media URLs, and shared track URLs for YouTube Music, Spotify and SoundCloud. The service shortcuts open a new tab. Paste a track link and optionally give it a display title. The sync animation adds a session entry. Hosted streams play through official embedded players. A service may require a playback gesture, sign-in or a preview, or prohibit embedding a particular track. Spotify's embed uses device volume. Local audio and compatible direct URLs use the browser audio element. Uploaded files stay on the device. Refresh clears imports and decals.

Rear decal turns the case around. Upload an image and position or resize it with the three sliders. The image retains its aspect ratio and is attached to the device.

## Replacing the hardware

Place a self-contained glTF binary at `public/models/ipod.glb`. The app checks for it at startup. The source asset is read-only. Keep the model centered at the origin, Y up, face toward +Z, with dimensions **2.15 × 3.55 × 0.69** scene units. The back decal plane is at Z = −0.353. Export baked transforms with unit scale. For a differently scaled or curved enclosure, adjust the dimensions, decal plane and controls in `src/ipod/model.js` and the contact bounds in `src/scene/studio.js`.

For a casing-only asset, the simulator adds the procedural controls and LCD. For a complete model, name the corresponding independent nodes `screen`, `wheel`, `select`, `menu`, `prev`, `next`, `play`, `hold`, `firewire` and `jack`. Center the wheel pivot on its Z rotation axis. Use local +Z outward on the front buttons and local X along the hold switch. Give the LCD a front-facing plane with standard UVs. Named nodes receive the existing interactions, including the live screen material. Slots without a matching node use the procedural part. Independent meshes or groups should have neutral parent transforms for control travel.

## References

[Apple's October 2001 announcement](https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/) · [Specifications and reference photograph](https://www.dimensionapple.com/en/ipod-2001/). Front photograph by Gareth Wiscombe, Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped by Dimension Apple. The overview illustration and procedural model are created for this project.
