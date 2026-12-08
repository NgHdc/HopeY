// Trời 3 dải màu phẳng + mây mảng phẳng 2 tông mép vệt cọ răng cưa (S2 · Đợt 12).
// Vẽ bằng 1 quad nền (depthWrite=false, renderOrder=-100) để tDepth = 1.0, hậu kỳ nét mực không kẻ viền lên mây.
import * as THREE from '../../../vendor/three/three.module.js';
import { PALETTE_INK } from './ink.js';

export function buildInkSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAzimuth: { value: 0 },
      uTop: { value: new THREE.Color(PALETTE_INK.sky.top) },
      uMid: { value: new THREE.Color(PALETTE_INK.sky.mid) },
      uHorizon: { value: new THREE.Color(PALETTE_INK.sky.horizon) },
      uCloud: { value: new THREE.Color(PALETTE_INK.sky.cloud) },
      uCloudShadow: { value: new THREE.Color(PALETTE_INK.sky.cloudShadow) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.9999, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAzimuth;
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uCloud;
      uniform vec3 uCloudShadow;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      // Khoảng cách dạng dải cọ kéo ngang (không tròn phồng)
      float brushStrokeBand(vec2 p, vec2 c, vec2 halfExt) {
        vec2 d = abs(p - c) - halfExt;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }

      // Mảng mây phẳng mép răng cưa như vệt cọ quét ngang (nhiễu cắt ngưỡng cứng)
      float flatBrushCloud(vec2 uv, vec2 center, vec2 radii, float seed) {
        // Bọc tọa độ ngang để mây không bị đứt khi trôi qua rìa 0..1
        float dx = uv.x - center.x;
        dx -= floor(dx + 0.5);
        vec2 p = vec2(dx, uv.y - center.y) / radii;

        // 3 vệt cọ ngang xếp chồng tạo dáng mây dẹt kiểu tranh minh họa gouache
        float b1 = brushStrokeBand(p, vec2(-0.18, -0.10), vec2(0.58, 0.22));
        float b2 = brushStrokeBand(p, vec2( 0.14,  0.14), vec2(0.46, 0.20));
        float b3 = brushStrokeBand(p, vec2( 0.36, -0.12), vec2(0.38, 0.16));
        float shape = min(b1, min(b2, b3));

        // Nhiễu vệt cọ kéo dài theo phương ngang để mép răng cưa giống lông cọ khô
        float bristle1 = (vnoise(vec2(uv.x * 18.0 + seed, uv.y * 92.0)) - 0.5) * 0.28;
        float bristle2 = (vnoise(vec2(uv.x * 46.0 - seed * 1.9, uv.y * 175.0)) - 0.5) * 0.16;
        float bristle3 = (vnoise(vec2(uv.x * 95.0 + seed * 3.1, uv.y * 280.0)) - 0.5) * 0.07;

        float d = shape + bristle1 + bristle2 + bristle3;
        // Cắt ngưỡng rất cứng cho mảng màu phẳng hoàn toàn
        return 1.0 - smoothstep(0.06, 0.072, d);
      }

      void main() {
        vec2 uv = vUv;

        // Trời 3 dải màu phẳng (chuyển bậc cứng, chỉ gợn cọ ngang cực nhẹ)
        float bandJitter = (vnoise(vec2(uv.x * 9.0 + uAzimuth * 0.35, 2.7)) - 0.5) * 0.022
                         + (vnoise(vec2(uv.x * 28.0, 5.1)) - 0.5) * 0.008;
        vec3 col = uHorizon;
        col = mix(col, uMid, smoothstep(0.42, 0.426, uv.y + bandJitter));
        col = mix(col, uTop, smoothstep(0.74, 0.746, uv.y + bandJitter));

        // Mây trôi chậm theo thời gian và xoay nhẹ theo góc camera
        float drift = uTime * 0.006 + uAzimuth * 0.14;
        vec2 mUv = vec2(fract(uv.x + drift), uv.y);

        float c1 = flatBrushCloud(mUv, vec2(0.16, 0.85), vec2(0.18, 0.048), 1.4);
        float c2 = flatBrushCloud(mUv, vec2(0.70, 0.89), vec2(0.21, 0.052), 4.9);
        float c3 = flatBrushCloud(mUv, vec2(0.88, 0.72), vec2(0.15, 0.038), 8.6);
        float c4 = flatBrushCloud(mUv, vec2(0.37, 0.68), vec2(0.13, 0.034), 12.3);

        // Tông thứ 2: mảng bóng lạnh phẳng lệch xuống dưới & hơi sang phải
        vec2 shUv = vec2(fract(uv.x + drift - 0.006), uv.y + 0.013);
        float s1 = flatBrushCloud(shUv, vec2(0.16, 0.85), vec2(0.18, 0.048), 1.4);
        float s2 = flatBrushCloud(shUv, vec2(0.70, 0.89), vec2(0.21, 0.052), 4.9);
        float s3 = flatBrushCloud(shUv, vec2(0.88, 0.72), vec2(0.15, 0.038), 8.6);
        float s4 = flatBrushCloud(shUv, vec2(0.37, 0.68), vec2(0.13, 0.034), 12.3);

        float cloudMask = clamp(max(max(c1, c2), max(c3, c4)), 0.0, 1.0);
        float shadowMask = clamp(max(max(s1, s2), max(s3, s4)), 0.0, 1.0);

        // Tô phẳng 2 tông rõ ràng (mảng bóng dưới -> mảng sáng trên)
        col = mix(col, uCloudShadow, shadowMask);
        col = mix(col, uCloud, cloudMask);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  mesh.name = 'ink-sky-backdrop';

  let elapsed = 0;
  function tick(dt, azimuth = 0) {
    elapsed += dt;
    mat.uniforms.uTime.value = elapsed;
    mat.uniforms.uAzimuth.value = azimuth;
  }

  function dispose() {
    mesh.geometry.dispose();
    mat.dispose();
  }

  return { mesh, tick, dispose };
}
