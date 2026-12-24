import * as THREE from '../vendor/three/three.module.min.js';

const MODEL_URL = '/models/axial-focus-blender.glb';
const el = id => document.getElementById(id);
const canvas = el('viewport');
const statusEl = el('status');

// Minimal zero-dependency GLB (glTF 2.0 binary) loader for Three.js core
const COMPONENT_TYPE = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array
};
const TYPE_SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function readAccessor(gltf, binBuffer, idx) {
  const acc = gltf.accessors[idx];
  const bv = gltf.bufferViews[acc.bufferView];
  const TypedArr = COMPONENT_TYPE[acc.componentType];
  const compCount = TYPE_SIZE[acc.type];
  const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count * compCount;
  if (bv.byteStride && bv.byteStride !== compCount * TypedArr.BYTES_PER_ELEMENT) {
    const out = new TypedArr(count);
    const dv = new DataView(binBuffer, byteOffset);
    for (let i = 0; i < acc.count; i++) {
      const base = i * bv.byteStride;
      for (let c = 0; c < compCount; c++) {
        const off = base + c * TypedArr.BYTES_PER_ELEMENT;
        out[i * compCount + c] = acc.componentType === 5126
          ? dv.getFloat32(off, true)
          : acc.componentType === 5125
            ? dv.getUint32(off, true)
            : acc.componentType === 5123
              ? dv.getUint16(off, true)
              : dv.getUint8(off);
      }
    }
    return new THREE.BufferAttribute(out, compCount, Boolean(acc.normalized));
  }
  const view = new TypedArr(binBuffer, byteOffset, count);
  return new THREE.BufferAttribute(view.slice(), compCount, Boolean(acc.normalized));
}

function makeMaterial(matDef) {
  const pbr = matDef?.pbrMetallicRoughness || {};
  const base = pbr.baseColorFactor || [0.8, 0.8, 0.8, 1];
  const emissive = matDef?.emissiveFactor || [0, 0, 0];
  const extEm = matDef?.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(base[0], base[1], base[2], THREE.LinearSRGBColorSpace),
    opacity: base[3],
    transparent: base[3] < 0.999,
    metalness: pbr.metallicFactor ?? 0.2,
    roughness: pbr.roughnessFactor ?? 0.35,
    emissive: new THREE.Color().setRGB(emissive[0], emissive[1], emissive[2], THREE.LinearSRGBColorSpace),
    emissiveIntensity: Math.min(2.2, extEm * 0.75)
  });
}

async function loadGLB(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`模型加载失败 (${res.status})`);
  const buf = await res.arrayBuffer();
  const dv = new DataView(buf);
  const magic = dv.getUint32(0, true);
  if (magic !== 0x46546c67) throw new Error('无效的 GLB 文件头');

  let offset = 12;
  let gltf = null;
  let binBuffer = null;
  const decoder = new TextDecoder('utf-8');
  while (offset < buf.byteLength) {
    const chunkLen = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    if (chunkType === 0x4e4f534a) {
      gltf = JSON.parse(decoder.decode(new Uint8Array(buf, chunkStart, chunkLen)));
    } else if (chunkType === 0x004e4942) {
      binBuffer = buf.slice(chunkStart, chunkStart + chunkLen);
    }
    offset = chunkStart + chunkLen;
  }
  if (!gltf || !binBuffer) throw new Error('GLB 缺少 JSON 或 BIN 数据块');

  const materials = (gltf.materials || []).map(makeMaterial);
  const root = new THREE.Group();
  const nodes = (gltf.nodes || []).map(n => {
    const g = new THREE.Group();
    g.name = n.name || '';
    if (n.matrix) {
      g.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix));
    } else {
      if (n.translation) g.position.set(...n.translation);
      if (n.rotation) g.quaternion.set(...n.rotation);
      if (n.scale) g.scale.set(...n.scale);
    }
    if (n.mesh !== undefined) {
      const meshDef = gltf.meshes[n.mesh];
      for (const prim of meshDef.primitives) {
        const geo = new THREE.BufferGeometry();
        if (prim.attributes.POSITION !== undefined) {
          geo.setAttribute('position', readAccessor(gltf, binBuffer, prim.attributes.POSITION));
        }
        if (prim.attributes.NORMAL !== undefined) {
          geo.setAttribute('normal', readAccessor(gltf, binBuffer, prim.attributes.NORMAL));
        }
        if (prim.indices !== undefined) {
          geo.setIndex(readAccessor(gltf, binBuffer, prim.indices));
        }
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const mat = prim.material !== undefined ? materials[prim.material] : new THREE.MeshStandardMaterial();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = meshDef.name || '';
        g.add(mesh);
      }
    }
    return g;
  });
  (gltf.nodes || []).forEach((n, i) => {
    (n.children || []).forEach(c => nodes[i].add(nodes[c]));
  });
  const sceneDef = gltf.scenes[gltf.scene || 0];
  (sceneDef.nodes || []).forEach(i => root.add(nodes[i]));
  return root;
}

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1522');

const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

// Studio lighting matching the Blender render vibe
scene.add(new THREE.HemisphereLight('#d6e8ff', '#162436', 1.15));
const key = new THREE.DirectionalLight('#fff5e8', 2.4);
key.position.set(-4, 6, 5);
scene.add(key);
const fill = new THREE.DirectionalLight('#a8ceff', 1.1);
fill.position.set(5, 3, 4);
scene.add(fill);
const rim = new THREE.DirectionalLight('#ffffff', 1.3);
rim.position.set(0, 5, -6);
scene.add(rim);

const stage = new THREE.Group();
scene.add(stage);

// Subtle reference floor grid
const grid = new THREE.GridHelper(12, 16, '#233852', '#172638');
grid.position.y = -0.35;
scene.add(grid);

let yaw = -0.38, pitch = 0.28, dist = 7.4;
let target = new THREE.Vector3(0, 0.9, 0);
let autoRotate = true;
let drag = null;

function applyCamera() {
  const cp = Math.cos(pitch);
  camera.position.set(
    target.x + dist * cp * Math.sin(yaw),
    target.y + dist * Math.sin(pitch),
    target.z + dist * cp * Math.cos(yaw)
  );
  camera.lookAt(target);
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(300, rect.width);
  const h = Math.max(240, rect.height);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// Pointer orbit & zoom controls
canvas.addEventListener('pointerdown', e => {
  drag = { x: e.clientX, y: e.clientY, yaw, pitch };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  autoRotate = false;
  syncAutoBtn();
  yaw = drag.yaw - (e.clientX - drag.x) * 0.008;
  pitch = Math.max(-1.2, Math.min(1.25, drag.pitch + (e.clientY - drag.y) * 0.008));
  applyCamera();
});
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('pointercancel', () => { drag = null; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  dist = Math.max(3.2, Math.min(15, dist + e.deltaY * 0.0045));
  applyCamera();
}, { passive: false });

const presets = {
  oblique: { yaw: -0.38, pitch: 0.28, dist: 7.4 },
  side: { yaw: 0, pitch: 0.02, dist: 7.6 },
  end: { yaw: Math.PI / 2, pitch: 0.02, dist: 6.2 },
  top: { yaw: 0, pitch: 1.18, dist: 8.4 }
};
function setPreset(name) {
  const p = presets[name];
  if (!p) return;
  yaw = p.yaw; pitch = p.pitch; dist = p.dist;
  autoRotate = false;
  syncAutoBtn();
  applyCamera();
}
document.querySelectorAll('[data-view]').forEach(btn => {
  btn.addEventListener('click', () => setPreset(btn.dataset.view));
});

const autoBtn = el('toggleAuto');
function syncAutoBtn() {
  if (!autoBtn) return;
  autoBtn.setAttribute('aria-pressed', String(autoRotate));
  autoBtn.textContent = autoRotate ? '⏸ 暂停自转' : '▶ 自动旋转';
}
autoBtn?.addEventListener('click', () => { autoRotate = !autoRotate; syncAutoBtn(); });
el('resetView')?.addEventListener('click', () => {
  yaw = presets.oblique.yaw;
  pitch = presets.oblique.pitch;
  dist = presets.oblique.dist;
  autoRotate = true;
  syncAutoBtn();
  applyCamera();
});

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (autoRotate && !drag) {
    yaw += dt * 0.28;
    applyCamera();
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

resize();
applyCamera();
requestAnimationFrame(loop);

loadGLB(MODEL_URL).then(model => {
  // Center model nicely on the studio grid
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= box.min.y - 0.1;
  stage.add(model);
  grid.position.y = -0.05;
  target.set(0, size.y * 0.45, 0);
  dist = Math.max(5.8, size.x * 1.18);
  presets.oblique.dist = dist;
  presets.side.dist = dist * 1.05;
  applyCamera();
  if (statusEl) statusEl.textContent = '模型已加载 · 拖动旋转 / 滚轮缩放';
}).catch(err => {
  if (statusEl) statusEl.textContent = '加载失败：' + err.message;
  console.error(err);
});
