// Bộ nạp GLB 2.0 gọn nhẹ (không phụ thuộc CDN/npm) cho nhân vật 3D có xương và hoạt ảnh (SkinnedMesh + AnimationClip).
// Dùng trực tiếp với three.module.js 0.187 và vật liệu tô phẳng 2 bậc (createCelMaterial).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from './ink.js';

const TYPE_NUM_COMPONENTS = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
};

const COMPONENT_TYPED_ARRAY = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array,
};

const glbBytes = new Map();
function fetchGLB(url) {
  if (!glbBytes.has(url)) glbBytes.set(url, fetch(url).then(async res => {
    if (!res.ok) throw new Error(`Không tải được GLB: ${url} (${res.status})`);
    return res.arrayBuffer();
  }).catch(error => { glbBytes.delete(url); throw error; }));
  return glbBytes.get(url);
}

function readAccessor(gltf, binBuffer, accessorIdx) {
  const acc = gltf.accessors[accessorIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const TypedArray = COMPONENT_TYPED_ARRAY[acc.componentType];
  const numComp = TYPE_NUM_COMPONENTS[acc.type];
  const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const count = acc.count;
  const elemSize = TypedArray.BYTES_PER_ELEMENT;
  const stride = bv.byteStride || 0;

  if (!stride || stride === numComp * elemSize) {
    // Tạo bản sao tách riêng khỏi ArrayBuffer chung để tránh lỗi căn chỉnh byte
    const byteLen = count * numComp * elemSize;
    const slice = binBuffer.slice(byteOffset, byteOffset + byteLen);
    return {
      array: new TypedArray(slice),
      itemSize: numComp,
      normalized: Boolean(acc.normalized),
      count,
    };
  }

  // Trường hợp có byteStride xen kẽ
  const out = new TypedArray(count * numComp);
  const dv = new DataView(binBuffer, byteOffset);
  for (let i = 0; i < count; i++) {
    const base = i * stride;
    for (let c = 0; c < numComp; c++) {
      const off = base + c * elemSize;
      if (acc.componentType === 5126) out[i * numComp + c] = dv.getFloat32(off, true);
      else if (acc.componentType === 5123) out[i * numComp + c] = dv.getUint16(off, true);
      else if (acc.componentType === 5125) out[i * numComp + c] = dv.getUint32(off, true);
      else if (acc.componentType === 5121) out[i * numComp + c] = dv.getUint8(off);
      else if (acc.componentType === 5122) out[i * numComp + c] = dv.getInt16(off, true);
      else if (acc.componentType === 5120) out[i * numComp + c] = dv.getInt8(off);
    }
  }
  return { array: out, itemSize: numComp, normalized: Boolean(acc.normalized), count };
}

/** Nạp file GLB (có xương + hoạt ảnh) và áp vật liệu tô phẳng 2 bậc. */
export async function loadCelGLB(url, materialOptions = {}) {
  const buf = await fetchGLB(url);
  const dv = new DataView(buf);

  const magic = dv.getUint32(0, true);
  if (magic !== 0x46546c67) throw new Error(`File không đúng định dạng GLB: ${url}`);

  // Đọc chunk JSON và chunk BIN
  let offset = 12;
  let gltf = null;
  let binBuffer = null;

  while (offset + 8 <= buf.byteLength) {
    const chunkLen = dv.getUint32(offset, true);
    const chunkType = dv.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    if (chunkType === 0x4e4f534a) {
      const jsonBytes = new Uint8Array(buf, chunkStart, chunkLen);
      gltf = JSON.parse(new TextDecoder('utf-8').decode(jsonBytes));
    } else if (chunkType === 0x004e4942) {
      binBuffer = buf.slice(chunkStart, chunkStart + chunkLen);
    }
    offset = chunkStart + chunkLen;
  }
  if (!gltf || !binBuffer) throw new Error(`GLB thiếu chunk JSON/BIN: ${url}`);

  // Xác định các node nào là xương (joint)
  const jointSet = new Set();
  for (const skin of gltf.skins || []) {
    for (const j of skin.joints || []) jointSet.add(j);
  }

  // Tạo node Three.js cho toàn bộ cây
  const nodeObjects = (gltf.nodes || []).map((n, idx) => {
    const obj = jointSet.has(idx) ? new THREE.Bone() : new THREE.Group();
    obj.name = n.name || `node_${idx}`;
    if (n.matrix) {
      const m = new THREE.Matrix4().fromArray(n.matrix);
      m.decompose(obj.position, obj.quaternion, obj.scale);
    } else {
      if (n.translation) obj.position.fromArray(n.translation);
      if (n.rotation) obj.quaternion.fromArray(n.rotation);
      if (n.scale) obj.scale.fromArray(n.scale);
    }
    return obj;
  });

  // Gắn quan hệ cha–con
  const hasParent = new Set();
  (gltf.nodes || []).forEach((n, idx) => {
    for (const childIdx of n.children || []) {
      nodeObjects[idx].add(nodeObjects[childIdx]);
      hasParent.add(childIdx);
    }
  });

  const root = new THREE.Group();
  root.name = 'glb-root';
  const sceneDef = (gltf.scenes && gltf.scenes[gltf.scene ?? 0]) || { nodes: [] };
  for (const topIdx of sceneDef.nodes || []) {
    root.add(nodeObjects[topIdx]);
  }
  // Đề phòng node không nằm trong scene.nodes
  nodeObjects.forEach((obj, idx) => {
    if (!hasParent.has(idx) && !obj.parent) root.add(obj);
  });

  root.updateMatrixWorld(true);

  // Dựng Skeleton cho từng skin
  const skeletons = (gltf.skins || []).map(skin => {
    const bones = skin.joints.map(j => nodeObjects[j]);
    const boneInverses = [];
    if (skin.inverseBindMatrices != null) {
      const ibm = readAccessor(gltf, binBuffer, skin.inverseBindMatrices);
      for (let i = 0; i < bones.length; i++) {
        const m = new THREE.Matrix4().fromArray(ibm.array, i * 16);
        boneInverses.push(m);
      }
    } else {
      for (const b of bones) {
        boneInverses.push(new THREE.Matrix4().copy(b.matrixWorld).invert());
      }
    }
    return new THREE.Skeleton(bones, boneInverses);
  });

  // Dựng Mesh / SkinnedMesh cho từng node có mesh
  const meshes = [];
  (gltf.nodes || []).forEach((n, nodeIdx) => {
    if (n.mesh == null) return;
    const meshDef = gltf.meshes[n.mesh];
    const isSkinned = n.skin != null && skeletons[n.skin];

    for (const prim of meshDef.primitives || []) {
      const geom = new THREE.BufferGeometry();
      const attrs = prim.attributes || {};

      if (attrs.POSITION != null) {
        const a = readAccessor(gltf, binBuffer, attrs.POSITION);
        geom.setAttribute('position', new THREE.BufferAttribute(a.array, a.itemSize, a.normalized));
      }
      if (attrs.NORMAL != null) {
        const a = readAccessor(gltf, binBuffer, attrs.NORMAL);
        geom.setAttribute('normal', new THREE.BufferAttribute(a.array, a.itemSize, a.normalized));
      }
      if (attrs.TEXCOORD_0 != null) {
        const a = readAccessor(gltf, binBuffer, attrs.TEXCOORD_0);
        geom.setAttribute('uv', new THREE.BufferAttribute(a.array, a.itemSize, a.normalized));
      }
      let hasVertexColors = false;
      if (attrs.COLOR_0 != null) {
        const a = readAccessor(gltf, binBuffer, attrs.COLOR_0);
        // Nếu COLOR_0 là float linear, đưa trực tiếp vào attribute color
        geom.setAttribute('color', new THREE.BufferAttribute(a.array, a.itemSize, a.normalized));
        hasVertexColors = true;
      }
      if (attrs.JOINTS_0 != null) {
        const a = readAccessor(gltf, binBuffer, attrs.JOINTS_0);
        geom.setAttribute('skinIndex', new THREE.BufferAttribute(a.array, 4, false));
      }
      if (attrs.WEIGHTS_0 != null) {
        const a = readAccessor(gltf, binBuffer, attrs.WEIGHTS_0);
        geom.setAttribute('skinWeight', new THREE.BufferAttribute(a.array, 4, a.normalized));
      }
      if (prim.indices != null) {
        const idxAcc = readAccessor(gltf, binBuffer, prim.indices);
        geom.setIndex(new THREE.BufferAttribute(idxAcc.array, 1));
      }
      if (!attrs.NORMAL) {
        geom.computeVertexNormals();
      }
      geom.computeBoundingBox();

      const mat = createCelMaterial({
        color: '#FFFFFF',
        vertexColors: hasVertexColors,
        threshold: 0.14,
        shadowStrength: 0.68,
        ...materialOptions,
      });

      const mesh = isSkinned
        ? new THREE.SkinnedMesh(geom, mat)
        : new THREE.Mesh(geom, mat);
      mesh.name = meshDef.name || `mesh_${nodeIdx}`;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      if (isSkinned) {
        mesh.bind(skeletons[n.skin]);
      }
      nodeObjects[nodeIdx].add(mesh);
      meshes.push(mesh);
    }
  });

  // Dựng AnimationClip từ glTF animations
  const animations = (gltf.animations || []).map((anim, aIdx) => {
    const tracks = [];
    for (const ch of anim.channels || []) {
      const targetNode = ch.target && nodeObjects[ch.target.node];
      if (!targetNode) continue;
      const sampler = anim.samplers[ch.sampler];
      const times = readAccessor(gltf, binBuffer, sampler.input).array;
      const values = readAccessor(gltf, binBuffer, sampler.output).array;
      const path = ch.target.path;

      if (path === 'translation') {
        tracks.push(new THREE.VectorKeyframeTrack(`${targetNode.name}.position`, times, values));
      } else if (path === 'rotation') {
        tracks.push(new THREE.QuaternionKeyframeTrack(`${targetNode.name}.quaternion`, times, values));
      } else if (path === 'scale') {
        tracks.push(new THREE.VectorKeyframeTrack(`${targetNode.name}.scale`, times, values));
      }
    }
    return new THREE.AnimationClip(anim.name || `clip_${aIdx}`, -1, tracks);
  });

  return { scene: root, animations, meshes, skeletons };
}
