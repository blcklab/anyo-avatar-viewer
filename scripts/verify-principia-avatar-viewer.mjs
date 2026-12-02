import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';

const manifest = JSON.parse(await readFile('.principia/playground.json', 'utf8'));
const plugin = manifest.plugins[0];
assert.equal(plugin.asset.version, '0.2.0-alpha.13');
for (const example of plugin.examples) {
  const root = `${plugin.examplesRoot}/${example.id}`;
  const html = await readFile(`${root}/index.html`, 'utf8');
  const js = await readFile(`${root}/main.js`, 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => id.startsWith('av-')));
  for (const match of js.matchAll(/\b(?:element|bind)\('([^']+)'/g)) {
    assert.ok(ids.includes(`av-${match[1]}`), `${example.id}: missing ${match[1]}`);
  }
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: js, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  // Exercise the actual frame loop from each standalone runner, without
  // requiring a browser or a network connection to the npm registry.
  const start = js.indexOf('  let previous = null;');
  const end = js.indexOf('    events.abort();', start);
  assert.ok(start >= 0 && end > start, `${example.id}: frame loop missing`);
  const frameLoop = js.slice(start, end);
  const pending = new Map();
  const deltas = [];
  let nextFrame = 0;
  const dispose = runInNewContext(`(async () => {
${frameLoop}
  };
})()`, {
    viewer: {
      update(deltaSeconds) {
        assert.ok(Number.isFinite(deltaSeconds) && deltaSeconds >= 0);
        assert.ok(deltaSeconds <= 0.1);
        deltas.push(deltaSeconds);
      },
      getSnapshot: () => ({}),
    },
    element: () => null,
    paint() {},
    finish: 'silver',
    requestAnimationFrame(callback) {
      pending.set(++nextFrame, callback);
      return nextFrame;
    },
    cancelAnimationFrame(id) {
      pending.delete(id);
    },
  });
  for (const timestamp of [100, 116, 112, 128, NaN, 144, 160, undefined, 176, Infinity, -1, 192, 10000]) {
    assert.equal(pending.size, 1);
    const [[id, callback]] = pending;
    pending.delete(id);
    callback(timestamp);
  }
  const expected = [0, 0.016, 0, 0.016, 0, 0, 0.016, 0, 0, 0, 0, 0, 0.1];
  assert.equal(deltas.length, expected.length);
  deltas.forEach((delta, index) => {
    assert.ok(Math.abs(delta - expected[index]) < 1e-9);
  });
  const queuedCallback = [...pending.values()][0];
  await (await dispose)();
  assert.equal(pending.size, 0);
  queuedCallback(10016);
  assert.equal(deltas.length, expected.length);
  assert.equal(pending.size, 0);
  console.log(`PASS ${example.id}: IDs, syntax, and frame timing`);
}
const { createDemoModel } = await import('../examples/principia-avatar-studio/demo-model.js');
const bytes = createDemoModel();
const header = new DataView(bytes.buffer);
assert.equal(header.getUint32(0, true), 0x46546c67);
assert.equal(header.getUint32(8, true), bytes.length);
const jsonLength = header.getUint32(12, true);
const gltf = JSON.parse(new TextDecoder().decode(bytes.slice(20, 20 + jsonLength)));
const bin = 20 + jsonLength;
assert.equal(header.getUint32(bin, true), gltf.buffers[0].byteLength);
assert.equal(bin + 8 + gltf.buffers[0].byteLength, bytes.length);
for (const view of gltf.bufferViews) assert.ok(view.byteOffset + view.byteLength <= gltf.buffers[0].byteLength);
assert.equal(gltf.animations.length, 2);
console.log(`PASS procedural GLB: ${bytes.length} bytes, ${gltf.animations.length} clips`);
if (process.argv[2]) {
  const packageRoot = resolve(process.argv[2]);
  const pkg = JSON.parse(await readFile(`${packageRoot}/package.json`, 'utf8'));
  assert.equal(pkg.version, plugin.asset.version);
  const { createAvatarViewer } = await import(pathToFileURL(`${packageRoot}/dist/index.js`));
  let mounted = false;
  let disposed = false;
  const viewer = createAvatarViewer({ backend: {
    async loadModel(source) {
      if (source.url === 'procedural:failure') throw new Error('expected failure');
      return { clips: [], mount() { mounted = true; }, getPlayback: () => ({ status: 'stopped', clip: null, time: 0, duration: 0, speed: 1 }), dispose() { disposed = true; } };
    },
    dispose() {},
  } });
  await viewer.loadModel({ url: 'procedural:demo', format: 'glb' });
  assert.ok(mounted);
  assert.equal(viewer.getSnapshot().phase, 'ready');
  await assert.rejects(viewer.loadModel({ url: 'procedural:failure', format: 'glb' }));
  assert.equal(viewer.getSnapshot().phase, 'ready');
  assert.equal(viewer.getSnapshot().model.url, 'procedural:demo');
  assert.equal(disposed, false);
  await viewer.dispose();
  assert.ok(disposed);
  console.log('PASS published controller: transactional model replacement and disposal');
} else {
  console.log('SKIP published package execution (pass installed package directory to enable)');
}
