// Shader tô phẳng 2 bậc bóng nhuộm màu lạnh + bảng màu Dải đất style nét mực (docs/ART_3D.md mục S).
// Tương thích đầy đủ với Mesh, InstancedMesh, SkinnedMesh, vertexColors, map và ShadowMap của three.js 0.187.
import * as THREE from '../vendor/three/three.module.js';

export const PALETTE_INK = {
  ink: '#1B263B',
  light: '#FBF5E8',
  shadow: '#677E96',
  deepShadow: '#42556E',
  accent: '#C93A2B',
  accent2: '#EAB22C',
  sky: {
    top: '#8AC4C8',
    mid: '#B3DADC',
    horizon: '#DCEBE7',
    cloud: '#F6F2E8',
    cloudShadow: '#C3D6D4',
  },
  terrain: {
    grassLight: '#96AC8E',
    grassMid: '#7E977D',
    grassDark: '#637C68',
    hill: '#738C79',
    mountain: '#6E7E7E',
    sand: '#DDD2B8',
    bank: '#B5A082',
    mudBank: '#8E7962',
    riverBed: '#436E80',
    water: '#679EAE',
    waterDeep: '#4E8397',
    waterFoam: '#E8F0EB',
    road: '#D4C9B8',
    roadEdge: '#ACA08F',
    stone: '#EFEAE0',
    stoneRim: '#C4BCAE',
    lotGrass: '#9BB092',
    lotOwned: '#E2DAC7',
    lotBorder: '#8D8170',
    soilTop: '#966852',
    soilBot: '#68483B',
  },
  foliage: {
    sage: '#6E8D76',
    olive: '#859D7B',
    deep: '#527060',
    highlight: '#A2B694',
    trunk: '#7A5E4D',
  },
  arch: {
    roofRed: '#AE5242',
    roofWarm: '#BD6A52',
    roofBlue: '#566B84',
    wallCream: '#EFE7D8',
    wallOchre: '#DFCCA6',
    wallSage: '#CBD4C6',
    wood: '#85634D',
    window: '#4E647A',
    gold: '#EAB22C',
    goldLight: '#F5CA52',
    dragonBelly: '#EEDBA6',
    bridgeDeck: '#A8AEB0',
    bridgePier: '#C8C1B4',
    stoneLight: '#B5B9BC',
    stoneMid: '#959A9E',
    stoneDark: '#787E84',
    stoneOchre: '#A89B86',
    stoneOchreLight: '#C9BEAA',
    steelLight: '#B2B8BC',
    steelMid: '#929AA2',
  },
  districts: {
    1: '#9C6848',
    2: '#467FA6',
    3: '#B36638',
    4: '#7E579B',
    5: '#B64E58',
    6: '#D9A434',
    7: '#3E7F64',
    8: '#456496',
  },
  special: {
    home: '#B84B3C',
    jail: '#5E586E',
    card: '#B47138',
    tax: '#A6546C',
    station: '#4D5E82',
    util: '#3E7E8A',
  },
};

export function inkTileColor(tile) {
  if (tile.type === 'prop') return PALETTE_INK.districts[tile.d] || PALETTE_INK.accent;
  if (tile.type === 'corner') return tile.key === 'jail' ? PALETTE_INK.special.jail : PALETTE_INK.special.home;
  return PALETTE_INK.special[tile.type] || PALETTE_INK.accent;
}

const SHARED_LIT_TINT = new THREE.Color(PALETTE_INK.light);
const SHARED_SHADOW_TINT = new THREE.Color(PALETTE_INK.shadow);
const SHARED_DEEP_TINT = new THREE.Color(PALETTE_INK.deepShadow);

/**
 * Tạo vật liệu tô phẳng 2 bậc sáng–bóng (thêm bậc 3 cho vùng rất tối), bóng nhuộm màu lạnh, mép bóng cứng.
 * Kế thừa MeshToonMaterial để giữ trọn skinning (SkinnedMesh), instancing, shadow map và vertexColors.
 */
export function createCelMaterial(options = {}) {
  const {
    color = '#FFFFFF',
    threshold = 0.16,
    shadowStrength = 0.72,
    litTint = SHARED_LIT_TINT,
    shadowTint = SHARED_SHADOW_TINT,
    deepTint = SHARED_DEEP_TINT,
    ...rest
  } = options;

  const mat = new THREE.MeshToonMaterial({
    color,
    ...rest,
  });

  const uniforms = {
    uCelThreshold: { value: threshold },
    uShadowStrength: { value: shadowStrength },
    uLitTint: { value: litTint instanceof THREE.Color ? litTint.clone() : new THREE.Color(litTint) },
    uShadowTint: { value: shadowTint instanceof THREE.Color ? shadowTint.clone() : new THREE.Color(shadowTint) },
    uDeepTint: { value: deepTint instanceof THREE.Color ? deepTint.clone() : new THREE.Color(deepTint) },
  };

  mat.userData.celUniforms = uniforms;

  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_toon_pars_fragment>',
      `
      uniform float uCelThreshold;
      uniform float uShadowStrength;
      uniform vec3 uLitTint;
      uniform vec3 uShadowTint;
      uniform vec3 uDeepTint;

      varying vec3 vViewPosition;
      struct ToonMaterial {
        vec3 diffuseColor;
      };

      void RE_Direct_Toon(
        const in IncidentLight directLight,
        const in vec3 geometryPosition,
        const in vec3 geometryNormal,
        const in vec3 geometryViewDir,
        const in vec3 geometryClearcoatNormal,
        const in ToonMaterial material,
        inout ReflectedLight reflectedLight
      ) {
        float ndl = dot(geometryNormal, directLight.direction);
        // Ranh giới sáng/bóng cứng (dải chống răng cưa rất hẹp 0.03)
        float litDiffuse = smoothstep(uCelThreshold - 0.018, uCelThreshold + 0.018, ndl);

        // Bóng đổ thật từ shadow map cũng cắt mép cứng
        float shadowRaw = clamp(max(directLight.color.r, max(directLight.color.g, directLight.color.b)), 0.0, 1.0);
        float litShadow = smoothstep(0.42, 0.54, shadowRaw);
        float lit = litDiffuse * litShadow;

        // Bậc 3 cho vùng rất tối hướng ngược nắng hoàn toàn
        float deepMask = 1.0 - smoothstep(-0.48, -0.40, ndl);

        vec3 baseCol = material.diffuseColor;
        vec3 litCol = baseCol * mix(vec3(1.0), uLitTint, 0.45);

        // Bóng nhuộm màu lạnh (xanh xám), tuyệt đối không dùng đen xám
        vec3 coolShadow = mix(baseCol * uShadowTint, mix(baseCol, uShadowTint, 0.42) * 0.78, 0.45);
        vec3 shadowCol = mix(baseCol, coolShadow, uShadowStrength);
        vec3 deepCol = mix(shadowCol, baseCol * uDeepTint * 0.92, deepMask * 0.48);

        reflectedLight.directDiffuse += mix(deepCol, litCol, lit);
      }

      void RE_IndirectDiffuse_Toon(
        const in vec3 irradiance,
        const in vec3 geometryPosition,
        const in vec3 geometryNormal,
        const in vec3 geometryViewDir,
        const in vec3 geometryClearcoatNormal,
        const in ToonMaterial material,
        inout ReflectedLight reflectedLight
      ) {
        // Không cộng thêm indirect rửa trôi 2 bậc màu; chỉ giữ chút sáng phụ nếu không có đèn trực tiếp
        reflectedLight.indirectDiffuse += vec3(0.0);
      }

      #define RE_Direct RE_Direct_Toon
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
      `,
    );
  };

  mat.customProgramCacheKey = () => 'ink-cel-2band-v2';
  return mat;
}

/**
 * Gộp toàn bộ Mesh tĩnh trong 1 Group thành 1 BufferGeometry duy nhất có vertexColors
 * để giảm mạnh số lần vẽ (draw calls) khi dựng nhà, cầu và công trình low-poly.
 */
export function mergeGroupToCelMesh(srcGroup, celOptions = {}) {
  srcGroup.updateMatrixWorld(true);
  const positions = [];
  const normals = [];
  const colors = [];
  const tmpPos = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();
  const normMat = new THREE.Matrix3();
  const col = new THREE.Color();

  srcGroup.traverse(obj => {
    if (!obj.isMesh || !obj.geometry) return;
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    const posAttr = g.attributes.position;
    if (!posAttr) return;
    if (!g.attributes.normal) g.computeVertexNormals();
    const normAttr = g.attributes.normal;
    const colAttr = g.attributes.color;

    if (obj.material && obj.material.color) col.copy(obj.material.color);
    else col.set('#FFFFFF');

    normMat.getNormalMatrix(obj.matrixWorld);
    for (let i = 0; i < posAttr.count; i++) {
      tmpPos.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
      tmpNorm.fromBufferAttribute(normAttr, i).applyMatrix3(normMat).normalize();
      positions.push(tmpPos.x, tmpPos.y, tmpPos.z);
      normals.push(tmpNorm.x, tmpNorm.y, tmpNorm.z);
      if (colAttr) {
        colors.push(colAttr.getX(i) * col.r, colAttr.getY(i) * col.g, colAttr.getZ(i) * col.b);
      } else {
        colors.push(col.r, col.g, col.b);
      }
    }
    if (g !== obj.geometry) g.dispose();
    obj.geometry.dispose();
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = createCelMaterial({ vertexColors: true, threshold: 0.14, shadowStrength: 0.68, ...celOptions });
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
