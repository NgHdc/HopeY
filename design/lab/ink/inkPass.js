// Hậu kỳ nét mực vẽ tay (Moebius-style post-processing) ở độ phân giải thật:
// - So độ sâu + pháp tuyến bằng toán tử Sobel 3x3.
// - Nhiễu dịch nhẹ tọa độ để nét hơi run như vẽ tay, nét dày ở viền ngoài, mảnh ở nếp trong và mảnh hơn ở xa.
// - Màu nét #1B263B (docs/ART_3D.md mục S.2).
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_INK } from './inkShader.js';

export function createInkPipeline(renderer) {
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
      uThickness: { value: 2.0 },
      uWobble: { value: 1.0 },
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
    const scale = quality === 'low' ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5);
    return {
      w: Math.max(64, Math.round(screenW * scale)),
      h: Math.max(64, Math.round(screenH * scale)),
    };
  }

  function resize(screenW, screenH) {
    const scale = quality === 'low' ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5);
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
