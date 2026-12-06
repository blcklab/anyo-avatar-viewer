# Anyo Avatar Viewer docs

Start with the [installation and quick start](../README.md#install).

- [Viewer controls and lifecycle](CORE-CAPABILITIES.md) covers supported files, playback, camera controls, and framework integration.
- [Rendering and backgrounds](RENDERING.md) shows how to set quality, lighting, transparency, and model scale.
- [VRMA animation and compatibility](VRMA.md) covers retargeting motion and expressions across VRM avatars.

## Character Studio example

The GitHub checkout includes a standalone browser demo with camera, playback, and expression controls. It opens with a sample GLB and can load local VRM, GLB, and VRMA files.

```sh
cd examples/principia-avatar-studio
npm install
npm run dev
```

Open the URL printed by Vite. Use a VRM avatar to try expressions or play a VRMA clip. Run `npm run build` from the same directory to build a static site in `dist/`.
