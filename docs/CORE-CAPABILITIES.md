# Viewer controls and lifecycle

Use `@blcklab/anyo-avatar-viewer/browser` to create a viewer on a canvas. If you already have a Sekai64 scene, `@blcklab/anyo-avatar-viewer/sekai64` provides the backend and importers. The package root exports `AvatarViewer` and `createAvatarViewer` for use with a custom backend.

## Models and playback

`runtime.viewer` loads VRM 0.x, VRM 1.0, GLB, and glTF models. You can play embedded glTF clips or load animations from a separate file. An external GLB or glTF animation needs compatible node names, rest transforms, and hierarchy. Use [VRMA](VRMA.md) to share humanoid motion between different VRM avatars.

`loadAnimation()` returns the clips it just loaded. Pass a clip ID to `play()` and choose `loop: 'once'` or `loop: 'repeat'`. The viewer also supports pausing, resuming, stopping, seeking, playback speed, and crossfades.

## Camera

Drag to orbit, scroll to zoom, and drag with the middle or right mouse button to pan. Use `runtime.navigation` to wire the same controls to your own UI.

```js
runtime.navigation.frame('portrait', { coverage: 0.9, responsive: true })
runtime.navigation.setView('front', { elevation: 0 })
runtime.navigation.setElevation(-0.035)
```

`frame()` accepts `body`, `portrait`, `face`, and `eyes`. The portrait includes the avatar’s hair and upper torso. Set `responsive: true` to keep that framing as the canvas changes size. `setView()` accepts `front`, `back`, `left`, and `right` and accounts for the VRM version’s forward axis. Set the orbit directly with `setAzimuth()` and `setElevation()`, or adjust it with `rotateBy()`. Angles are in radians.

Call `focus('eyes')` to aim at the eyes, or `resetView()` to fit the full avatar again. Navigation also supports programmatic zoom, pan, and auto-rotate.

## Expressions and look-at

Use an expression available on your VRM avatar. Look-at can move the eyes, head, and neck over the current animation.

```js
runtime.viewer.setExpression('happy', 1)
runtime.viewer.setLookAt([0, 1.7, -2], {
  space: 'world',
  eyes: true,
  head: true,
  neck: true,
})
```

## Connect it to your app

Create one runtime after the canvas mounts and call `await runtime.dispose()` when you remove it. The runtime owns the animation loop, while your app provides the canvas and any controls. Use `getSnapshot()` and `subscribe()` on `viewer`, `navigation`, and `recovery` to keep your UI in sync.

The browser runtime attempts to recover when it loses its WebGL context or WebGPU device. Your app can show recovery progress through `runtime.recovery` and offer a manual retry if needed.
