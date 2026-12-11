# iPod 1st Gen - 2001

[Open the iPod studio on GitHub Pages](https://kaori050.github.io/ipod-1st-gen-2001/)

A playable reconstruction of the first iPod. Pick it up, turn the mechanical wheel and browse your music on the 160 × 128 monochrome screen. The studio opens from a product page styled after the 2001 web.

## Run locally

You'll need Node.js 22.12 or newer and a browser with WebGL 2.

```sh
git clone https://github.com/kaori050/ipod-1st-gen-2001.git
cd ipod-1st-gen-2001
npm install
npm run dev
```

Open [the local studio](http://127.0.0.1:5173/), choose **Start Simulation**, then press the bottom **Play/Pause** button on the iPod to hear *First Light*, the included 16-second demo.

## Using the iPod

| Control | What it does |
| --- | --- |
| Casing or screen | Drag to lift and rotate. Release to set the iPod down. |
| Scroll wheel | Drag in a circle or scroll over it to browse. In Now Playing it adjusts the volume. |
| Center button / Menu | Open the selected item / go back one level. |
| Play/Pause, Previous, Next | Control playback or change tracks. |
| Hold switch | Lock or unlock the controls. |
| Top sockets | Click to insert or remove a connector tip. |

The buttons, wheel and casing each have their own synthesized sounds. Devices with vibration support also provide tactile feedback. The Extras menu includes a clock and Brick.

## Your music and artwork

Use **Add track** in the upper-right corner for music, or **Studio** for decals and the archive. **Add track** accepts local audio files, direct audio URLs and track links from YouTube Music, Spotify and SoundCloud. Streaming links use the service's embedded player, so availability depends on the track and your account. Use your device volume for Spotify.

**Rear decal** lets you stack up to ten images on the steel back. Each new image goes on top. Transparent cutouts reveal the layers below. Select a layer to move, resize or remove it. Local files stay on your device. Refreshing clears imported tracks and decals. Returning to the archive pauses playback and keeps your place in the track.

## GitHub Pages

Select **GitHub Actions** in Settings → Pages. Every push to main builds the site and publishes the contents of dist. To test the same bundle locally, run `npm run build` and `npm run preview`.

## Replacing the hardware

Place a self-contained glTF binary at `public/models/ipod.glb`. The app checks for it at startup. The source asset is read-only. Keep the model centered at the origin, Y up, face toward +Z, with dimensions **2.15 × 3.55 × 0.69** scene units. The back decal plane is at Z = −0.353. Export baked transforms with unit scale. For a differently scaled or curved enclosure, adjust the dimensions, decal plane and controls in `src/ipod/model.js` and the contact bounds in `src/scene/studio.js`.

For a casing-only asset, the simulator adds the procedural controls and LCD. For a complete model, name the corresponding independent nodes `screen`, `wheel`, `select`, `menu`, `prev`, `next`, `play`, `hold`, `firewire` and `jack`. Center the wheel pivot on its Z rotation axis. Use local +Z outward on the front buttons and local X along the hold switch. Give the LCD a front-facing plane with standard UVs. Named nodes receive the existing interactions, including the live screen material. Slots without a matching node use the procedural part. Independent meshes or groups should have neutral parent transforms for control travel.

## References

[Apple's October 2001 announcement](https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/) · [Specifications and reference photograph](https://www.dimensionapple.com/en/ipod-2001/). Front photograph by Gareth Wiscombe, Wikimedia Commons, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), cropped by Dimension Apple. The overview illustration and procedural model are created for this project.
