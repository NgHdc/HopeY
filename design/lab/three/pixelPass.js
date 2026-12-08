// Bộ lọc pixel kiểu t3ssel8r:
// - Render vào WebGLRenderTarget nhỏ hơn màn hình (chia 3 trên máy tính, chia 2 trên điện thoại).
// - Phóng to bằng NearestFilter.
// - Edge pass 1px từ DepthTexture + NormalRenderTarget để vẽ viền mực #1B263B và nhấn cạnh sáng.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN } from './palette.js';

export function createPixelPipeline(renderer) {
  let lowW = 320;
  let lowH = 180;
  let pixelScale = 3;

  function makeTargets(w, h) {
    const colorRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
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

  let { colorRT, normalRT } = makeTargets(lowW, lowH);
  const normalMaterial = new THREE.MeshNormalMaterial();
  const neutralNormalBg = new THREE.Color(0.5, 0.5, 1.0);

  const postScene = new THREE.Scene();
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: colorRT.texture },
      tDepth: { value: colorRT.depthTexture },
      tNormal: { value: normalRT.texture },
      uResolution: { value: new THREE.Vector2(lowW, lowH) },
      uNear: { value: 0.5 },
      uFar: { value: 60.0 },
      uInkColor: { value: new THREE.Color(PALETTE_VN.ink) },
      uEdgeStrength: { value: 0.86 },
      uHighlightStrength: { value: 0.14 },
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
      uniform float uEdgeStrength;
      uniform float uHighlightStrength;
      varying vec2 vUv;

      float linearDepth(vec2 uv) {
        float d = texture2D(tDepth, uv).r;
        return mix(uNear, uFar, d);
      }

      vec3 decodeNormal(vec2 uv) {
        return texture2D(tNormal, uv).rgb * 2.0 - 1.0;
      }

      void main() {
        vec2 texel = 1.0 / uResolution;
        // Snap UV chính xác vào tâm pixel thấp để phóng lên hoàn toàn sắc cạnh
        vec2 pxUv = (floor(vUv * uResolution) + 0.5) * texel;

        vec4 base = texture2D(tDiffuse, pxUv);
        float rawDC = texture2D(tDepth, pxUv).r;

        // Nền trời: không cần vẽ nét trong trời
        if (rawDC >= 0.999) {
          gl_FragColor = vec4(base.rgb, 1.0);
          #include <colorspace_fragment>
          return;
        }

        float zC = linearDepth(pxUv);
        vec3 nC = decodeNormal(pxUv);

        vec2 off[4];
        off[0] = vec2(texel.x, 0.0);
        off[1] = vec2(-texel.x, 0.0);
        off[2] = vec2(0.0, texel.y);
        off[3] = vec2(0.0, -texel.y);

        float maxDepthJump = 0.0;
        float normalDark = 0.0;
        float normalLight = 0.0;

        for (int i = 0; i < 4; i++) {
          vec2 nUv = pxUv + off[i];
          float rawDN = texture2D(tDepth, nUv).r;
          float zN = linearDepth(nUv);
          vec3 nN = decodeNormal(nUv);

          // Viền bóng đổ silhouette: pixel hiện tại đứng gần camera hơn pixel láng giềng rõ rệt (hoặc giáp nền trời)
          float dz = (rawDN >= 0.999) ? 2.0 : (zN - zC);
          if (dz > maxDepthJump) maxDepthJump = dz;

          // Cạnh gấp khúc pháp tuyến (mái nhà, bậc thềm, góc cầu voxel) nhưng bỏ qua mặt địa hình thoai thoải
          float nDiff = length(nC - nN);
          if (nDiff > 0.48 && abs(zN - zC) < 0.85) {
            // Cạnh lồi hướng lên trời → khẽ bắt sáng; cạnh lõm/giáp nền → kẻ đường tối nhẹ
            vec3 bias = vec3(0.35, 0.85, 0.35);
            float dirDot = dot(nC - nN, bias);
            if (dirDot > 0.18) {
              normalLight = max(normalLight, smoothstep(0.48, 0.95, nDiff));
            } else {
              normalDark = max(normalDark, smoothstep(0.48, 0.95, nDiff));
            }
          }
        }

        // Độ sâu chênh > 0.55 đơn vị → viền mực 1px rõ nét quanh công trình, cây, cầu
        float depthEdge = smoothstep(0.45, 0.90, maxDepthJump);
        vec3 col = base.rgb;

        // Cạnh sáng nhỏ trên mép mái & đỉnh khối
        col = mix(col, min(vec3(1.0), col * 1.24 + vec3(0.03)), normalLight * uHighlightStrength * (1.0 - depthEdge));

        // Cạnh nếp gấp nhẹ (không đè quá đậm lên mặt đất)
        col = mix(col, uInkColor, normalDark * 0.32 * (1.0 - depthEdge));

        // Viền ngoài 1px màu mực #1B263B
        col = mix(col, uInkColor, depthEdge * uEdgeStrength);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  postScene.add(quad);

  function resize(screenW, screenH) {
    // Chia 3 trên máy tính (>= 700px), chia 2 trên điện thoại (< 700px) theo docs/ART_3D.md mục 3.2
    pixelScale = screenW < 700 ? 2 : 3;
    const nextW = Math.max(64, Math.floor(screenW / pixelScale));
    const nextH = Math.max(64, Math.floor(screenH / pixelScale));
    if (nextW === lowW && nextH === lowH) return { lowW, lowH, pixelScale };

    lowW = nextW;
    lowH = nextH;
    colorRT.dispose();
    normalRT.dispose();
    const rebuilt = makeTargets(lowW, lowH);
    colorRT = rebuilt.colorRT;
    normalRT = rebuilt.normalRT;

    postMat.uniforms.tDiffuse.value = colorRT.texture;
    postMat.uniforms.tDepth.value = colorRT.depthTexture;
    postMat.uniforms.tNormal.value = normalRT.texture;
    postMat.uniforms.uResolution.value.set(lowW, lowH);
    return { lowW, lowH, pixelScale };
  }

  function render(scene, camera, skipNormalMeshes = []) {
    postMat.uniforms.uNear.value = camera.near;
    postMat.uniforms.uFar.value = camera.far;

    // 1. Vẽ cảnh thường (màu + bóng đổ + depth) vào render target độ phân giải thấp
    renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Vẽ pháp tuyến vào normalRT — TẮT cập nhật lại shadowMap ở lượt này để không vẽ thừa bóng đổ lần 2!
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

    // 3. Phóng to NearestFilter + vẽ viền mực 1px ra màn hình chính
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
    dispose,
    getInfo: () => ({ lowW, lowH, pixelScale }),
  };
}
