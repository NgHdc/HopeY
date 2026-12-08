// Shader tô phẳng 2 bậc bóng nhuộm màu lạnh + bảng màu Dải đất style nét mực (docs/ART_3D.md mục S).
// Tương thích đầy đủ với Mesh, InstancedMesh, SkinnedMesh, vertexColors, map và ShadowMap của three.js 0.187.
import * as THREE from '../../../vendor/three/three.module.js';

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
export function setInkShadowColor(color = PALETTE_INK.shadow) { SHARED_SHADOW_TINT.set(color); }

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

// Hậu kỳ nét mực vẽ tay (Moebius-style post-processing) ở độ phân giải thật:
// - So độ sâu + pháp tuyến bằng toán tử Sobel 3x3.
// - Nhiễu dịch nhẹ tọa độ để nét hơi run như vẽ tay, nét dày ở viền ngoài, mảnh ở nếp trong và mảnh hơn ở xa.
// - Màu nét #1B263B (docs/ART_3D.md mục S.2).
export function createInkPipeline(renderer, { strokeWidth = 2, jitter = 1, shadowColor = PALETTE_INK.shadow } = {}) {
  setInkShadowColor(shadowColor);
  let rtW = 640;
  let rtH = 360;
  let quality = 'high'; // 'high' | 'low'

  function makeTargets(w, h) {
    const colorRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      generateMipmaps: false,
      depthBuffer: true,
    });
    const depthTex = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    depthTex.format = THREE.DepthFormat;
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;
    colorRT.depthTexture = depthTex;

    const normalRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      generateMipmaps: false,
      depthBuffer: true,
    });

    return { colorRT, normalRT };
  }

  let { colorRT, normalRT } = makeTargets(rtW, rtH);
  const normalMaterial = new THREE.MeshNormalMaterial();
  const neutralNormalBg = new THREE.Color(0.5, 0.5, 1.0);

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: colorRT.texture },
      tDepth: { value: colorRT.depthTexture },
      tNormal: { value: normalRT.texture },
      uResolution: { value: new THREE.Vector2(rtW, rtH) },
      uNear: { value: 0.5 },
      uFar: { value: 65.0 },
      uInkColor: { value: new THREE.Color(PALETTE_INK.ink) },
      uInkEnabled: { value: 1.0 },
      uUseNormal: { value: 1.0 },
      uThickness: { value: strokeWidth },
      uWobble: { value: jitter },
      uCreaseStrength: { value: 0.52 },
      uPixelRatio: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform sampler2D tNormal;
      uniform vec2 uResolution;
      uniform float uNear;
      uniform float uFar;
      uniform vec3 uInkColor;
      uniform float uInkEnabled;
      uniform float uUseNormal;
      uniform float uThickness;
      uniform float uWobble;
      uniform float uCreaseStrength;
      uniform float uPixelRatio;
      varying vec2 vUv;

      // Nhiễu mượt 2D nhẹ cho nét run vẽ tay
      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float linearDepth(vec2 uv) {
        float d = texture2D(tDepth, uv).r;
        return mix(uNear, uFar, d);
      }

      vec3 decodeNormal(vec2 uv) {
        return texture2D(tNormal, uv).rgb * 2.0 - 1.0;
      }

      void main() {
        vec4 base = texture2D(tDiffuse, vUv);
        if (uInkEnabled < 0.5) {
          gl_FragColor = vec4(base.rgb, 1.0);
          #include <colorspace_fragment>
          return;
        }

        vec2 texel = 1.0 / uResolution;
        float pr = max(0.75, uPixelRatio);

        // Nét run bằng nhiễu tĩnh theo tọa độ màn hình (CSS px), biên độ ~1 px, không nhấp nháy
        vec2 cssPx = (vUv * uResolution) / pr;
        float n1 = valueNoise(cssPx * 0.065) - 0.5;
        float n2 = valueNoise(cssPx * 0.16 + vec2(13.7, 7.3)) - 0.5;
        float n3 = valueNoise(cssPx * 0.065 + vec2(31.4, 19.2)) - 0.5;
        vec2 wobblePx = vec2(n1 * 1.45 + n2 * 0.55, n3 * 1.45 - n2 * 0.55) * uWobble;
        vec2 sUv = clamp(vUv + wobblePx * pr * texel, texel, 1.0 - texel);

        float rawDC = texture2D(tDepth, sUv).r;
        float zC = linearDepth(sUv);

        // Vật ở xa nét mảnh hơn (zC nhỏ ở tiền cảnh ~13, xa ~26)
        float distFactor = clamp(1.18 - (zC - 13.0) * 0.032, 0.52, 1.12);
        // Viền ngoài dày ~2 px (uThickness mặc định 2.0 -> bán kính lấy mẫu ~1.0 px mỗi bên), nếp trong ~1 px
        vec2 stepSil = texel * (uThickness * 0.52) * pr * distFactor;
        vec2 stepCrease = texel * max(0.55, uThickness * 0.28) * pr * distFactor;

        // Sobel 3x3 trên độ sâu cho viền ngoài (silhouette)
        float dTL = linearDepth(sUv + vec2(-stepSil.x,  stepSil.y));
        float dT  = linearDepth(sUv + vec2( 0.0,        stepSil.y));
        float dTR = linearDepth(sUv + vec2( stepSil.x,  stepSil.y));
        float dL  = linearDepth(sUv + vec2(-stepSil.x,  0.0));
        float dR  = linearDepth(sUv + vec2( stepSil.x,  0.0));
        float dBL = linearDepth(sUv + vec2(-stepSil.x, -stepSil.y));
        float dB  = linearDepth(sUv + vec2( 0.0,       -stepSil.y));
        float dBR = linearDepth(sUv + vec2( stepSil.x, -stepSil.y));

        float gxD = -dTL - 2.0 * dL - dBL + dTR + 2.0 * dR + dBR;
        float gyD = -dTL - 2.0 * dT - dTR + dBL + 2.0 * dB + dBR;
        float depthGrad = sqrt(gxD * gxD + gyD * gyD);

        // Kiểm tra xem có phải rìa vật thể giáp nền trời không
        float minNeighborRawD = min(
          min(texture2D(tDepth, sUv + vec2(stepSil.x, 0.0)).r, texture2D(tDepth, sUv + vec2(-stepSil.x, 0.0)).r),
          min(texture2D(tDepth, sUv + vec2(0.0, stepSil.y)).r, texture2D(tDepth, sUv + vec2(0.0, -stepSil.y)).r)
        );

        // Nếu cả pixel và láng giềng đều là trời → không vẽ nét trong nền trời
        if (rawDC >= 0.9985 && minNeighborRawD >= 0.9985) {
          gl_FragColor = vec4(base.rgb, 1.0);
          #include <colorspace_fragment>
          return;
        }

        // Bóng nét viền ngoài rõ nét (~2 px), sắc gọn không nhòe
        float depthEdge = smoothstep(0.58, 1.28, depthGrad);

        // Sobel trên pháp tuyến cho nếp gấp bên trong (~1 px, mảnh hơn viền ngoài)
        float normalEdge = 0.0;
        if (uUseNormal > 0.5 && rawDC < 0.9985) {
          vec3 nTL = decodeNormal(sUv + vec2(-stepCrease.x,  stepCrease.y));
          vec3 nT  = decodeNormal(sUv + vec2( 0.0,           stepCrease.y));
          vec3 nTR = decodeNormal(sUv + vec2( stepCrease.x,  stepCrease.y));
          vec3 nL  = decodeNormal(sUv + vec2(-stepCrease.x,  0.0));
          vec3 nR  = decodeNormal(sUv + vec2( stepCrease.x,  0.0));
          vec3 nBL = decodeNormal(sUv + vec2(-stepCrease.x, -stepCrease.y));
          vec3 nB  = decodeNormal(sUv + vec2( 0.0,          -stepCrease.y));
          vec3 nBR = decodeNormal(sUv + vec2( stepCrease.x, -stepCrease.y));

          vec3 gxN = -nTL - 2.0 * nL - nBL + nTR + 2.0 * nR + nBR;
          vec3 gyN = -nTL - 2.0 * nT - nTR + nBL + 2.0 * nB + nBR;
          float normGrad = sqrt(dot(gxN, gxN) + dot(gyN, gyN));
          normalEdge = smoothstep(1.45, 2.40, normGrad);
        }

        // Biến thiên lực tì ngòi bút theo không gian màn hình (tĩnh, không nhấp nháy)
        float penPressure = 0.85 + 0.15 * valueNoise(cssPx * 0.042 + vec2(5.1, 9.2));

        float silAlpha = depthEdge * 0.94 * penPressure;
        float creaseAlpha = normalEdge * uCreaseStrength * penPressure * (1.0 - depthEdge * 0.75) * clamp(distFactor, 0.55, 1.0);
        float inkAlpha = clamp(max(silAlpha, creaseAlpha), 0.0, 0.95);

        vec3 col = mix(base.rgb, uInkColor, inkAlpha);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postScene.add(quad);

  function computeTargetSize(screenW, screenH) {
    const scale = quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    return {
      w: Math.max(64, Math.round(screenW * scale)),
      h: Math.max(64, Math.round(screenH * scale)),
    };
  }

  function resize(screenW, screenH) {
    const scale = quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    postMat.uniforms.uPixelRatio.value = scale;
    const { w, h } = computeTargetSize(screenW, screenH);
    if (w === rtW && h === rtH) return { rtW, rtH };

    rtW = w;
    rtH = h;
    colorRT.dispose();
    normalRT.dispose();
    const rebuilt = makeTargets(rtW, rtH);
    colorRT = rebuilt.colorRT;
    normalRT = rebuilt.normalRT;

    postMat.uniforms.tDiffuse.value = colorRT.texture;
    postMat.uniforms.tDepth.value = colorRT.depthTexture;
    postMat.uniforms.tNormal.value = normalRT.texture;
    postMat.uniforms.uResolution.value.set(rtW, rtH);
    return { rtW, rtH };
  }

  function setQuality(nextQuality, screenW, screenH) {
    quality = nextQuality === 'low' ? 'low' : 'high';
    // Chất lượng thấp: nét mực chỉ theo độ sâu, bỏ lượt vẽ pháp tuyến
    postMat.uniforms.uUseNormal.value = quality === 'low' ? 0.0 : 1.0;
    if (screenW && screenH) resize(screenW, screenH);
  }

  function setInkEnabled(enabled) {
    postMat.uniforms.uInkEnabled.value = enabled ? 1.0 : 0.0;
  }

  function setThickness(px) {
    postMat.uniforms.uThickness.value = Math.max(0.5, Math.min(3.5, Number(px) || 0));
  }

  function setWobble(amount) {
    postMat.uniforms.uWobble.value = Math.max(0, Math.min(2.5, Number(amount) || 0));
  }

  function render(scene, camera, skipNormalMeshes = []) {
    postMat.uniforms.uNear.value = camera.near;
    postMat.uniforms.uFar.value = camera.far;

    // 1. Vẽ màu + bóng đổ + độ sâu vào colorRT
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Vẽ pháp tuyến ở chất lượng cao (tắt cập nhật shadowMap để không vẽ thừa bóng đổ)
    if (postMat.uniforms.uInkEnabled.value > 0.5 && postMat.uniforms.uUseNormal.value > 0.5) {
      renderer.shadowMap.needsUpdate = false;
      const prevBg = scene.background;
      const prevOverride = scene.overrideMaterial;
      const prevVis = skipNormalMeshes.map(m => m.visible);
      for (const m of skipNormalMeshes) m.visible = false;

      scene.background = neutralNormalBg;
      scene.overrideMaterial = normalMaterial;
      renderer.setRenderTarget(normalRT);
      renderer.clear();
      renderer.render(scene, camera);

      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      for (let i = 0; i < skipNormalMeshes.length; i++) skipNormalMeshes[i].visible = prevVis[i];
    }

    // 3. Hậu kỳ nét mực toàn màn hình (1 lần vẽ)
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCamera);
  }

  function dispose() {
    colorRT.dispose();
    normalRT.dispose();
    normalMaterial.dispose();
    postMat.dispose();
    quad.geometry.dispose();
  }

  return {
    resize,
    render,
    setQuality,
    setInkEnabled,
    setThickness,
    setWobble,
    dispose,
    getInfo: () => ({ rtW, rtH, quality }),
  };
}


