# Anyo Avatar Viewer Playground

Target: `@blcklab/anyo-avatar-viewer@0.2.0-alpha.13`.

## Principia

The four examples demonstrate the published renderer-neutral controller with a deliberately simple custom Canvas 2D session. They do not load VRM/GLB files, simulate Sekai64 rendering, or exercise VRMA retargeting. The procedural source identifiers are logical identifiers consumed only by the custom backend. All four use the same controls, with different default clips or snapshot visibility.

Principia 0.24.3 permits scoped npm module imports but sets `connect-src 'none'` in its DOM sandbox. The official browser runtime has bare peer imports and model loaders need fetch, including blob URLs. Do not remove or bypass those protections to make this demo work.

## Full GPU Character Studio

A separate, ordinary browser app is provided at `examples/principia-avatar-studio`. It uses the real browser entry with the repository's peer versions (Avatar 0.2.2 and Sekai64 0.8.0-rc.56). Vite resolves the imports. It is not embedded in Principia.

```sh
cd examples/principia-avatar-studio
npm install
npm run dev
```

Open the localhost URL printed by Vite. The default original procedural GLB, Aion, is generated in memory with two embedded node animations. No licensed third-party model is bundled. For facial expressions and VRMA retargeting, choose a compatible VRM and VRMA file that you own or have permission to use. Self-contained GLB files are supported; multi-file glTF is not exposed in this UI. Local files are passed to the renderer via object URLs, not uploaded to a server.

For portfolio captures use a large preview, load your preferred VRM, select a clip, fit the camera, and optionally use face/eyes focus. The demo GLB has no VRM humanoid or facial-expression metadata, so expression controls are disabled for it.

`npm run build` produces a static app in `dist/` that can be hosted independently. This patch does not deploy it or change Principia.

## Verification

```sh
node scripts/verify-principia-avatar-viewer.mjs
CHECK_DIR=$(mktemp -d)
npm install --prefix "$CHECK_DIR" --no-save --ignore-scripts @blcklab/anyo-avatar-viewer@0.2.0-alpha.13
node scripts/verify-principia-avatar-viewer.mjs "$CHECK_DIR/node_modules/@blcklab/anyo-avatar-viewer"
```

The static preflight also exercises each embedded runner’s actual animation-frame loop with first-frame, backwards, invalid, and long-gap timestamps, and verifies disposal cancels further updates. The clock uses animation-frame timestamps only; deltas are bounded to 0–0.1 seconds.

The optional package path enables a real headless controller smoke test. Static checks and GLB structure checks do not establish GPU rendering acceptance. Test both the deployed Principia examples and the standalone viewer on a real browser before taking screenshots.

If an existing Principia configuration is present, exclude `principia.config.json` from the patch and merge its `playground.manifest` field manually. Do not overwrite existing docs navigation.
