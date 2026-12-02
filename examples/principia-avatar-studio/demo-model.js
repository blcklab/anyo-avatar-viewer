// Aion is an original, procedural GLB. No third-party character assets are used.
export function createDemoModel() {
  const gltf = {
    asset: { version: '2.0', generator: 'BLCKLAB Aion demo' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ name: 'Aion', children: [] }],
    meshes: [],
    materials: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
    animations: [],
  };
  const chunks = [];
  let offset = 0;

  function accessor(data, type, componentType, count, bounds = {}) {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const padded = new Uint8Array(Math.ceil(bytes.length / 4) * 4);
    padded.set(bytes);
    const view = gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1;
    chunks.push(padded);
    offset += padded.length;
    return gltf.accessors.push({ bufferView: view, componentType, count, type, ...bounds }) - 1;
  }

  // One shared unit sphere, scaled into each articulated component.
  const positions = [];
  const indices = [];
  const rows = 20;
  const columns = 32;
  for (let row = 0; row <= rows; row++) {
    const theta = row / rows * Math.PI;
    for (let column = 0; column <= columns; column++) {
      const phi = column / columns * Math.PI * 2;
      positions.push(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const position = accessor(new Float32Array(positions), 'VEC3', 5126, positions.length / 3, { min: [-1, -1, -1], max: [1, 1, 1] });
  const normal = accessor(new Float32Array(positions), 'VEC3', 5126, positions.length / 3);
  const index = accessor(new Uint16Array(indices), 'SCALAR', 5123, indices.length);

  function material(name, color, metallic, roughness, emissive) {
    return gltf.materials.push({ name, pbrMetallicRoughness: { baseColorFactor: [...color, 1], metallicFactor: metallic, roughnessFactor: roughness }, ...(emissive ? { emissiveFactor: emissive } : {}) }) - 1;
  }
  const silver = material('Ceramic silver', [0.67, 0.75, 0.75], 0.55, 0.31);
  const dark = material('Graphite joints', [0.035, 0.065, 0.07], 0.35, 0.43);
  const gold = material('Brushed brass', [0.64, 0.39, 0.19], 0.65, 0.33);
  const glow = material('Jade display', [0.22, 0.66, 0.56], 0.1, 0.35, [0.1, 0.5, 0.35]);
  const meshes = [silver, dark, gold, glow].map((materialIndex) => gltf.meshes.push({ primitives: [{ attributes: { POSITION: position, NORMAL: normal }, indices: index, material: materialIndex }] }) - 1);

  function part(name, translation, scale, materialIndex, parent = 0) {
    const node = gltf.nodes.push({ name, translation, scale, mesh: meshes[materialIndex] }) - 1;
    (gltf.nodes[parent].children ??= []).push(node);
    return node;
  }
  function pivot(name, translation, parent = 0) {
    const node = gltf.nodes.push({ name, translation, children: [] }) - 1;
    (gltf.nodes[parent].children ??= []).push(node);
    return node;
  }

  part('Torso', [0, 1.13, 0], [0.29, 0.32, 0.18], silver);
  part('Hip', [0, 0.83, 0], [0.22, 0.12, 0.15], dark);
  part('Reactor', [0, 1.16, 0.17], [0.105, 0.105, 0.04], gold);
  part('Reactor core', [0, 1.16, 0.21], [0.066, 0.066, 0.022], glow);
  part('Neck', [0, 1.46, 0], [0.075, 0.095, 0.07], dark);
  const head = pivot('Head', [0, 1.61, 0]);
  part('Helmet', [0, 0.03, 0], [0.23, 0.19, 0.19], silver, head);
  part('Visor', [0, 0.04, 0.145], [0.19, 0.085, 0.064], dark, head);
  for (const side of [-1, 1]) {
    part('Eye', [side * 0.075, 0.045, 0.203], [0.034, 0.019, 0.014], glow, head);
    part('Ear', [side * 0.21, 0.035, 0], [0.04, 0.078, 0.075], gold, head);
  }
  let rightArm;
  for (const side of [-1, 1]) {
    const arm = pivot(side === 1 ? 'Right arm' : 'Left arm', [side * 0.34, 1.32, 0]);
    if (side === 1) rightArm = arm;
    part('Shoulder', [0, 0, 0], [0.115, 0.12, 0.11], gold, arm);
    part('Upper arm', [0, -0.17, 0], [0.084, 0.17, 0.085], silver, arm);
    part('Elbow', [0, -0.32, 0], [0.073, 0.07, 0.07], dark, arm);
    part('Forearm', [0, -0.44, 0], [0.09, 0.13, 0.09], silver, arm);
    part('Hand', [0, -0.58, 0], [0.07, 0.085, 0.07], dark, arm);
    part('Thigh', [side * 0.13, 0.64, 0], [0.105, 0.20, 0.105], silver);
    part('Knee', [side * 0.13, 0.46, 0], [0.085, 0.08, 0.085], gold);
    part('Shin', [side * 0.13, 0.28, 0], [0.095, 0.18, 0.10], silver);
    part('Foot', [side * 0.13, 0.085, 0.05], [0.115, 0.08, 0.17], dark);
  }

  function animation(name, node, angles, axis) {
    const duration = 3;
    const times = new Float32Array(angles.map((_, i) => duration * i / (angles.length - 1)));
    const rotations = new Float32Array(angles.flatMap((angle) => {
      const s = Math.sin(angle / 2);
      return [...axis.map((component) => component * s), Math.cos(angle / 2)];
    }));
    const input = accessor(times, 'SCALAR', 5126, times.length, { min: [0], max: [duration] });
    const output = accessor(rotations, 'VEC4', 5126, angles.length);
    gltf.animations.push({ name, samplers: [{ input, output, interpolation: 'LINEAR' }], channels: [{ sampler: 0, target: { node, path: 'rotation' } }] });
  }
  animation('Idle', head, [-0.10, 0.10, -0.10], [0, 1, 0]);
  animation('Wave', rightArm, [0, 2.1, 1.8, 2.1, 0], [0, 0, 1]);

  gltf.buffers[0].byteLength = offset;
  const json = new TextEncoder().encode(JSON.stringify(gltf));
  const jsonLength = Math.ceil(json.length / 4) * 4;
  const result = new Uint8Array(12 + 8 + jsonLength + 8 + offset);
  const header = new DataView(result.buffer);
  header.setUint32(0, 0x46546c67, true);
  header.setUint32(4, 2, true);
  header.setUint32(8, result.length, true);
  header.setUint32(12, jsonLength, true);
  header.setUint32(16, 0x4e4f534a, true);
  result.fill(0x20, 20, 20 + jsonLength);
  result.set(json, 20);
  const binaryStart = 20 + jsonLength;
  header.setUint32(binaryStart, offset, true);
  header.setUint32(binaryStart + 4, 0x004e4942, true);
  let cursor = binaryStart + 8;
  for (const chunk of chunks) {
    result.set(chunk, cursor);
    cursor += chunk.length;
  }
  return result;
}
