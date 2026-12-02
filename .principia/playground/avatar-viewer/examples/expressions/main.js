// This is a renderer-neutral demonstration. The custom session implements the
// documented ModelSession contract; AvatarViewer owns its lifecycle and state.
function createSession(finish) {
  const clips = [
    { id: 'idle', name: 'Idle', duration: 4 },
    { id: 'wave', name: 'Wave', duration: 2 },
    { id: 'walk', name: 'Walk', duration: 1.2 },
  ];

  let playback = { status: 'stopped', clip: null, time: 0, duration: 0, speed: 1 };
  let loop = 'repeat';
  let smile = 0;
  let lookAt = null;

  return {
    clips,
    finish,
    mount() {},
    async prepareAnimations() {
      throw new Error('This procedural backend only supports its embedded clips.');
    },
    installAnimations() {},
    play(id, options) {
      const clip = clips.find((item) => item.id === id);
      loop = options.loop ?? 'repeat';
      playback = { status: 'playing', clip: id, time: 0, duration: clip.duration, speed: options.speed ?? 1 };
    },
    pause() {
      if (playback.status === 'playing') playback = { ...playback, status: 'paused' };
    },
    resume() {
      if (playback.status === 'paused') playback = { ...playback, status: 'playing' };
    },
    stop() {
      playback = { ...playback, status: 'stopped', time: 0 };
    },
    seek(seconds) {
      playback = { ...playback, time: Math.min(seconds, playback.duration) };
    },
    setSpeed(speed) {
      playback = { ...playback, speed };
    },
    update(delta) {
      if (playback.status !== 'playing') return;
      const next = playback.time + delta * playback.speed;
      const ended = next >= playback.duration;
      playback = {
        ...playback,
        time: loop === 'repeat' ? next % playback.duration : Math.min(next, playback.duration),
        status: ended && loop === 'once' ? 'completed' : 'playing',
      };
    },
    getPlayback: () => playback,
    getExpressions: () => ({ available: ['happy'], values: { happy: smile } }),
    setExpression(name, weight) {
      if (name !== 'happy') return false;
      smile = weight;
      return true;
    },
    clearExpression(name) {
      if (name !== 'happy') return false;
      smile = 0;
      return true;
    },
    resetExpressions() { smile = 0; },
    setLookAt(target, options = {}) {
      lookAt = target ? {
        target, space: options.space ?? 'world', eyes: true, head: true,
        neck: false, weight: 1, smoothing: 0, maxYaw: 45, maxPitch: 30,
      } : null;
    },
    getLookAt: () => lookAt,
    dispose() {},
  };
}

function paint(canvas, state, finish) {
  const context = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  const gradient = context.createRadialGradient(width / 2, 200, 25, width / 2, 250, 360);
  gradient.addColorStop(0, '#3b4a4e');
  gradient.addColorStop(1, '#151b1e');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.save();
  context.translate(width / 2, 260);
  context.strokeStyle = '#64777a';
  context.globalAlpha = 0.32;
  for (let radius = 90; radius <= 220; radius += 32) {
    context.beginPath();
    context.ellipse(0, 0, radius, radius, 0, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.fillStyle = '#101719';
  context.beginPath();
  context.ellipse(0, 187, 115, 18, 0, 0, Math.PI * 2);
  context.fill();

  if (state.phase !== 'ready' && !state.model) {
    context.fillStyle = '#e3caa4';
    context.font = '16px system-ui';
    context.textAlign = 'center';
    context.fillText('No active session', 0, 0);
    context.restore();
    return;
  }

  const phase = state.duration ? state.time / state.duration * Math.PI * 2 : 0;
  const swing = Math.sin(phase);
  const bob = state.clip === 'idle' ? swing * 5 : Math.abs(swing) * 7;
  const metal = finish === 'copper' ? '#c68c65' : '#a7b9bb';
  context.translate(0, bob);

  function capsule(x, y, w, h, color, radius = 12) {
    const surface = context.createLinearGradient(x, y, x + w, y + h);
    surface.addColorStop(0, '#e8e4d8');
    surface.addColorStop(0.36, color);
    surface.addColorStop(1, '#3e4b4e');
    context.fillStyle = surface;
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
    context.fill();
    context.strokeStyle = '#1d2729';
    context.stroke();
  }

  // Articulated limbs are drawn from the controller's actual playback time.
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * 31, 58);
    context.rotate(state.clip === 'walk' ? side * swing * 0.35 : 0);
    capsule(-15, 0, 30, 113, metal);
    capsule(-21, 102, 42, 18, metal, 7);
    context.restore();

    context.save();
    context.translate(side * 65, -50);
    const angle = state.clip === 'wave' && side === 1 ? -2.05 + swing * 0.35 : side * -0.12;
    context.rotate(angle);
    capsule(-15, 0, 30, 94, metal);
    capsule(-13, 85, 26, 26, metal);
    context.restore();
  }
  capsule(-53, -65, 106, 121, metal, 25);
  capsule(-20, -88, 40, 28, metal);
  capsule(-58, -183, 116, 100, metal, 30);
  context.fillStyle = '#17272b';
  context.beginPath();
  context.roundRect(-45, -157, 90, 42, 16);
  context.fill();
  const gaze = (state.lookAt?.target?.[0] ?? 0) * 9;
  const smile = state.expressions.values.happy ?? 0;
  context.fillStyle = '#bce4db';
  for (const side of [-1, 1]) {
    context.beginPath();
    context.roundRect(side * 20 + gaze - 5, -144, 10, 12, 4);
    context.fill();
  }
  context.strokeStyle = '#14272a';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-15, -104);
  context.quadraticCurveTo(0, -104 + smile * 14, 15, -104);
  context.stroke();
  context.fillStyle = '#264247';
  context.beginPath();
  context.arc(0, -10, 22, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#a8e2d1';
  context.lineWidth = 2;
  context.stroke();
  context.restore();
}

export async function run({ module }) {
  const element = (name) => {
    const target = document.getElementById(`av-${name}`);
    if (!target) throw new Error(`Missing avatar element: av-${name}`);
    return target;
  };

  const events = new AbortController();
  let finish = 'silver';
  const viewer = module.createAvatarViewer({
    backend: {
      async loadModel(source, signal) {
        signal.throwIfAborted();
        if (source.url === 'procedural:failure') throw new Error('Intentional candidate failure');
        return createSession(source.url.split(':')[1]);
      },
      dispose() {},
    },
  });

  function showError(error) {
    element('status').textContent = error.message ?? String(error);
  }

  function refresh() {
    const state = viewer.getSnapshot();
    element('phase').textContent = state.phase;
    element('playback').textContent = state.status;
    element('time').textContent = `${state.time.toFixed(2)} s`;
    element('count').textContent = String(state.clips.length);
    element('seek').max = String(state.duration || 4);
    element('seek').value = String(state.time);
    if (element('snapshot').parentElement.open) {
      element('snapshot').textContent = JSON.stringify(state, null, 2);
    }
  }

  const unsubscribe = viewer.subscribe(refresh);
  function bind(name, type, callback) {
    element(name).addEventListener(type, async () => {
      try { await callback(); } catch (error) { showError(error); }
    }, { signal: events.signal });
  }

  function play() {
    viewer.play(element('clip').value, {
      loop: element('loop').value,
      speed: Number(element('speed').value),
    });
  }

  async function load(nextFinish) {
    await viewer.loadModel({ url: `procedural:${nextFinish}`, format: 'glb' });
    finish = nextFinish;
    viewer.setExpression('happy', Number(element('smile').value));
    viewer.setLookAt([Number(element('gaze').value), 0, 1], { space: 'direction' });
    play();
    element('status').textContent = 'Active procedural session · no network access';
  }

  bind('play', 'click', play);
  bind('pause', 'click', () => viewer.pause());
  bind('resume', 'click', () => viewer.resume());
  bind('stop', 'click', () => viewer.stop());
  bind('clip', 'change', play);
  bind('loop', 'change', play);
  bind('speed', 'input', () => viewer.setSpeed(Number(element('speed').value)));
  bind('seek', 'input', () => viewer.seek(Number(element('seek').value)));
  bind('smile', 'input', () => viewer.setExpression('happy', Number(element('smile').value)));
  bind('gaze', 'input', () => viewer.setLookAt([Number(element('gaze').value), 0, 1], { space: 'direction' }));
  bind('replace', 'click', () => load(finish === 'silver' ? 'copper' : 'silver'));
  bind('fail', 'click', () => viewer.loadModel({ url: 'procedural:failure', format: 'glb' }));
  bind('unload', 'click', () => {
    viewer.unload();
    element('status').textContent = 'Session unloaded. Swap finish to load again.';
  });

  element('clip').value = 'idle';
  await load(finish);
  // Use one clock source: requestAnimationFrame timestamps. The first frame
  // establishes the baseline; invalid or backwards timestamps cannot advance it.
  let previous = null;
  let frame;
  let disposed = false;

  function tick(now) {
    if (disposed) return;

    const validTimestamp = Number.isFinite(now) && now >= 0;
    const elapsed = validTimestamp && previous !== null
      ? (now - previous) / 1000
      : 0;
    const deltaSeconds = Number.isFinite(elapsed)
      ? Math.min(Math.max(elapsed, 0), 0.1)
      : 0;

    previous = validTimestamp ? now : null;
    viewer.update(deltaSeconds);
    paint(element('canvas'), viewer.getSnapshot(), finish);

    if (!disposed) frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);

  return async () => {
    disposed = true;
    cancelAnimationFrame(frame);
    events.abort();
    unsubscribe();
    await viewer.dispose();
  };
}
