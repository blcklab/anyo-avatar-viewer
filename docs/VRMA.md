# VRMA animation and compatibility

VRMA 1.0 lets you play the same humanoid motion on different VRM 0.x and 1.0 avatars. Load the avatar first, then load the animation and play a clip by ID.

```js
await runtime.viewer.loadModel({ url: '/avatar.vrm', format: 'vrm' })

const [clip] = await runtime.viewer.loadAnimation({ url: '/idle.vrma', format: 'vrma' })
if (clip) runtime.viewer.play(clip.id, { loop: 'repeat' })
```

## Prepare your files

- Export an animation-only VRMA 1.0 file with `LINEAR` or `STEP` tracks. Bake `CUBICSPLINE` curves before export.
- Use a VRM avatar with a humanoid rig in a T-pose. Missing required bones cause the import to fail. Finger motion needs matching finger bones in both files.
- For facial motion, use an avatar with matching morph expressions. Blinking needs a blink track in the clip and blink expressions on the avatar.
- Test contact poses on the target avatar. Different proportions can cause a hand to miss its target or a foot to slide.

## Adjust import behavior

Set `vrma.heading` to `'normalize'` if a clip starts with the avatar facing sideways. The viewer adjusts the initial heading and keeps later turns in the clip.

By default, animated gaze, material color, and texture expressions cause the import to fail. Set `unsupportedFeatures: 'skip'` to keep the supported tracks and use `onDiagnostic` to see what was skipped.

```js
const runtime = await createSekai64AvatarViewer({
  canvas,
  vrma: { heading: 'normalize', unsupportedFeatures: 'skip' },
  onDiagnostic: message => console.warn(message),
})
```

For extra node tracks tied to a specific rig, `unmappedNodes: 'exact-match'` plays them when the node name, rest transform, and parent hierarchy match. Use `unmappedNodes: 'skip'` to drop extra node tracks. The default policy is `'error'`.
