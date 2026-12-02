import { createSekai64AvatarViewer } from '@blcklab/anyo-avatar-viewer/browser';
import { createDemoModel } from './demo-model.js';
import './style.css';

const element = (name) => {
  const target = document.getElementById(`av-${name}`);
  if (!target) throw new Error(`Missing avatar element: av-${name}`);
  return target;
};
const events = new AbortController();
let runtime;
let unsubscribe;
let modelUrl;
const animationUrls = new Set();
let autoRotate = false;
let busy = false;

function status(message) {
  element('status').textContent = message;
}
function updateOptions(select, values) {
  const key = JSON.stringify(values);
  if (select.dataset.key === key) return;
  select.dataset.key = key;
  const previous = select.value;
  select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
  if (values.some(([value]) => value === previous)) select.value = previous;
}
function refresh() {
  const state = runtime.viewer.getSnapshot();
  element('phase').textContent = state.phase;
  element('playback').textContent = state.status;
  element('time').textContent = `${state.time.toFixed(2)} s`;
  element('count').textContent = String(state.clips.length);
  element('seek').max = String(state.duration || 1);
  element('seek').value = String(state.time);
  updateOptions(element('clip'), state.clips.map((clip) => [clip.id, clip.name]));
  updateOptions(element('expression'), state.expressions.available.map((name) => [name, name]));
  element('weight').disabled = state.expressions.available.length === 0;
  element('expression').disabled = state.expressions.available.length === 0;
  if (element('snapshot').parentElement.open) {
    element('snapshot').textContent = JSON.stringify(state, null, 2);
  }
}
function bind(name, type, callback) {
  element(name).addEventListener(type, async () => {
    try { await callback(); } catch (error) { status(error.message ?? String(error)); }
  }, { signal: events.signal });
}
function play() {
  const id = element('clip').value;
  if (!id) throw new Error('No animation clips available for this model.');
  runtime.viewer.play(id, { loop: 'repeat', speed: Number(element('speed').value) });
}
async function loadModel(blob, format, name) {
  if (busy) throw new Error('Wait for the current model or animation load.');
  busy = true;
  const candidate = URL.createObjectURL(blob);
  status(`Loading ${name}…`);
  try {
    await runtime.viewer.loadModel({ url: candidate, format });
    if (modelUrl) URL.revokeObjectURL(modelUrl);
    for (const url of animationUrls) URL.revokeObjectURL(url);
    animationUrls.clear();
    modelUrl = candidate;
    runtime.navigation.fit();
    status(`${name} · ${format.toUpperCase()} · Ready`);
    if (runtime.viewer.getSnapshot().clips.length) play();
  } catch (error) {
    if (modelUrl !== candidate) URL.revokeObjectURL(candidate);
    throw error;
  } finally {
    busy = false;
  }
}
function loadDemo() {
  return loadModel(new Blob([createDemoModel()], { type: 'model/gltf-binary' }), 'glb', 'Aion');
}
async function loadAnimation(file) {
  if (busy) throw new Error('Wait for the current model or animation load.');
  busy = true;
  const url = URL.createObjectURL(file);
  try {
    const clips = await runtime.viewer.loadAnimation({ url, format: file.name.toLowerCase().endsWith('.vrma') ? 'vrma' : 'glb' });
    animationUrls.add(url);
    if (clips.length) element('clip').value = clips[0].id;
    status(`${clips.length} animation clip(s) imported.`);
    if (clips.length) play();
  } catch (error) {
    if (!animationUrls.has(url)) URL.revokeObjectURL(url);
    throw error;
  } finally {
    busy = false;
  }
}
async function start() {
  runtime = await createSekai64AvatarViewer({
    canvas: element('canvas'),
    backend: 'webgl2',
    quality: 'sekai-viewer',
    environment: 'studio',
    background: '#182023',
    maxPixelRatio: 1.5,
  });
  unsubscribe = runtime.viewer.subscribe(refresh);
  bind('demo', 'click', loadDemo);
  bind('model', 'change', () => {
    const file = element('model').files[0];
    if (file) return loadModel(file, file.name.toLowerCase().endsWith('.vrm') ? 'vrm' : 'glb', file.name);
  });
  bind('animation', 'change', () => {
    const file = element('animation').files[0];
    if (file) return loadAnimation(file);
  });
  bind('play', 'click', play);
  bind('pause', 'click', () => runtime.viewer.pause());
  bind('resume', 'click', () => runtime.viewer.resume());
  bind('stop', 'click', () => runtime.viewer.stop());
  bind('clip', 'change', play);
  bind('speed', 'input', () => runtime.viewer.setSpeed(Number(element('speed').value)));
  bind('seek', 'input', () => runtime.viewer.seek(Number(element('seek').value)));
  bind('fit', 'click', () => runtime.navigation.fit());
  bind('face', 'click', () => runtime.navigation.focus('face'));
  bind('eyes', 'click', () => runtime.navigation.focus('eyes'));
  bind('home', 'click', () => runtime.navigation.resetView());
  bind('orbit', 'click', () => {
    autoRotate = !autoRotate;
    runtime.navigation.setAutoRotate(autoRotate);
    element('orbit').setAttribute('aria-pressed', String(autoRotate));
  });
  bind('weight', 'input', () => runtime.viewer.setExpression(element('expression').value, Number(element('weight').value)));
  bind('expression', 'change', () => {
    element('weight').value = String(runtime.viewer.getSnapshot().expressions.values[element('expression').value] ?? 0);
  });
  bind('exposure', 'input', () => runtime.visuals.setExposure(Number(element('exposure').value)));
  await loadDemo();
}
async function dispose() {
  events.abort();
  unsubscribe?.();
  try { await runtime?.dispose(); } finally {
    if (modelUrl) URL.revokeObjectURL(modelUrl);
    for (const url of animationUrls) URL.revokeObjectURL(url);
  }
}
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) void dispose();
}, { once: true });
if (import.meta.hot) import.meta.hot.dispose(() => void dispose());
start().catch((error) => status(`Initialization failed: ${error.message ?? error}`));
