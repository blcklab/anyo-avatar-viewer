<p align="center">
  <img
    src="https://cdn.jsdelivr.net/gh/blcklab/anyo-avatar-viewer@master/docs/logo.png"
    alt="Anyo Avatar Viewer logo"
    width="110"
  />
</p>

# Anyo Avatar Viewer

<p align="left">
  <img src="https://img.shields.io/npm/v/@blcklab/anyo-avatar-viewer?style=flat-square" alt="npm version" />
  <img src="https://img.shields.io/npm/dm/@blcklab/anyo-avatar-viewer?style=flat-square" alt="downloads" />
  <img src="https://github.com/blcklab/anyo-avatar-viewer/actions/workflows/ci.yml/badge.svg?style=flat-square" alt="tests" />
  <img src="https://img.shields.io/github/license/blcklab/anyo-avatar-viewer?style=flat-square" alt="license" />
</p>

Anyo Avatar Viewer lets you load a 3D avatar in a browser, play animations, and control the camera and facial expressions. It works with plain JavaScript or your preferred UI framework.

## Install

This guide uses the prerelease on npm’s `next` tag. The browser viewer uses Anyo Avatar and Sekai64.

```sh
npm install @blcklab/anyo-avatar-viewer@next @blcklab/anyo-avatar @blcklab/sekai64@next
```

## Show an avatar

Add a canvas to your page.

```html
<canvas id="avatar" width="480" height="600"></canvas>
```

Serve `avatar.vrm` and `idle.vrma` at the URLs below, then run this from your app’s JavaScript entry point. The viewer also supports GLB and glTF models.

```js
import { createSekai64AvatarViewer } from '@blcklab/anyo-avatar-viewer/browser'

const runtime = await createSekai64AvatarViewer({
  canvas: document.querySelector('#avatar'),
})

await runtime.viewer.loadModel({ url: '/avatar.vrm', format: 'vrm' })
runtime.navigation.frame('portrait', { responsive: true })
runtime.navigation.setView('front', { elevation: 0 })

const [idle] = await runtime.viewer.loadAnimation({ url: '/idle.vrma', format: 'vrma' })
if (idle) runtime.viewer.play(idle.id, { loop: 'repeat' })
```

The browser viewer runs its own animation loop. Call `await runtime.dispose()` when your page or component removes the viewer.

## Try the demo

From a local checkout with Node.js 22.12 or newer, run these commands and open the URL printed in your terminal.

```sh
npm ci
npm run build
npm run demo
```

## Documentation

- [Viewer controls and lifecycle](docs/CORE-CAPABILITIES.md)
- [Rendering and backgrounds](docs/RENDERING.md)
- [VRMA animation and compatibility](docs/VRMA.md)
- [Character Studio example](docs/README.md#character-studio-example)
- [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE)
