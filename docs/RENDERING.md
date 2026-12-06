# Rendering and backgrounds

The browser viewer defaults to `quality: 'sekai-viewer'` with studio lighting and an opaque background. The preset adapts to MToon materials and keeps the model’s original scale and position.

## Choose a look

Try `performance`, `balanced`, `character`, or `ultra` to tune rendering quality. Set `environment` to `studio`, `soft`, or `none` to change the environment lighting.

```js
const runtime = await createSekai64AvatarViewer({
  canvas,
  quality: 'balanced',
  environment: 'soft',
  background: '#161823',
  shadows: true,
})
```

Use `runtime.visuals` to change the environment, background, exposure, or shadows while the viewer is running. Set `transparent: true` when you create the viewer to show the page behind the canvas. You can still set the clear color later with `runtime.visuals.setBackground()`.

## Set a common avatar height

Use `normalization: 'target-height'` with `targetHeight` when avatars need the same height in world units. The viewer adjusts world-space MToon outline widths to match the model’s scale.

```js
const runtime = await createSekai64AvatarViewer({
  canvas,
  normalization: 'target-height',
  targetHeight: 1.7,
})
```

For a closer shot without changing world scale, use [camera framing](CORE-CAPABILITIES.md#camera).
