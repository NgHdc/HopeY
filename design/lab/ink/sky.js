// Trời mảng màu phẳng với mây mép cọ răng cưa (docs/ART_3D.md mục S.12).
// Vẽ bằng 1 quad nền (depthWrite=false, renderOrder=-100) để tDepth vẫn = 1.0 cho nền trời và hậu kỳ nét mực không kẻ viền lên mây.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_INK } from './inkShader.js';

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
        // Vẽ trực tiếp trong clip-space sát mặt phẳng xa (z = 0.9999)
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

      // Hàm đám mây phẳng với mép răng cưa như vệt cọ vẽ tay
      float brushCloud(vec2 uv, vec2 center, vec2 radii, float seed) {
        vec2 p = (uv - center) / radii;
        // Mép răng cưa vệt cọ ngang bằng 2 lớp nhiễu bất đẳng hướng
        float stroke1 = (vnoise(vec2(uv.x * 26.0 + seed, uv.y * 58.0)) - 0.5) * 0.24;
        float stroke2 = (vnoise(vec2(uv.x * 62.0 - seed * 1.7, uv.y * 110.0)) - 0.5) * 0.11;
        // Tạo 3 chùm mây bồng bềnh ghép thành 1 cụm
        float d1 = length((p - vec2(-0.36, -0.06)) * vec2(1.15, 1.45));
        float d2 = length((p - vec2( 0.02,  0.10)) * vec2(0.95, 1.15));
        float d3 = length((p - vec2( 0.42, -0.05)) * vec2(1.20, 1.40));
        float d = min(d1, min(d2, d3)) + stroke1 + stroke2;
        // Đáy mây phẳng nhẹ kiểu tranh minh họa
        float flatCut = smoothstep(-0.42, -0.28, p.y + stroke2 * 0.6);
        return (1.0 - smoothstep(0.68, 0.72, d)) * flatCut;
      }

      void main() {
        vec2 uv = vUv;

        // 3 mảng màu trời ngọc lam nhạt — chuyển bậc cứng có gợn cọ nhẹ
        float bandWave = (vnoise(vec2(uv.x * 7.5 + uAzimuth * 0.4, 1.3)) - 0.5) * 0.045;
        vec3 col = uHorizon;
        col = mix(col, uMid, smoothstep(0.36, 0.39, uv.y + bandWave));
        col = mix(col, uTop, smoothstep(0.69, 0.72, uv.y + bandWave * 1.2));

        // Mây trôi chậm theo thời gian và xoay nhẹ theo góc camera
        float drift = uTime * 0.008 + uAzimuth * 0.16;
        vec2 mUv = vec2(fract(uv.x + drift), uv.y);

        float c1 = brushCloud(mUv, vec2(0.18, 0.84), vec2(0.19, 0.075), 1.2);
        float c2 = brushCloud(mUv, vec2(0.68, 0.88), vec2(0.22, 0.082), 4.7);
        float c3 = brushCloud(mUv, vec2(0.86, 0.72), vec2(0.16, 0.060), 8.3);
        float c4 = brushCloud(mUv, vec2(0.36, 0.69), vec2(0.14, 0.052), 12.1);

        // Bóng lạnh dưới đáy cụm mây (lệch nhẹ xuống dưới)
        vec2 shUv = vec2(fract(uv.x + drift - 0.004), uv.y + 0.014);
        float s1 = brushCloud(shUv, vec2(0.18, 0.84), vec2(0.19, 0.075), 1.2);
        float s2 = brushCloud(shUv, vec2(0.68, 0.88), vec2(0.22, 0.082), 4.7);
        float s3 = brushCloud(shUv, vec2(0.86, 0.72), vec2(0.16, 0.060), 8.3);
        float s4 = brushCloud(shUv, vec2(0.36, 0.69), vec2(0.14, 0.052), 12.1);

        float cloudMask = clamp(max(max(c1, c2), max(c3, c4)), 0.0, 1.0);
        float shadowMask = clamp(max(max(s1, s2), max(s3, s4)), 0.0, 1.0);

        col = mix(col, uCloudShadow, shadowMask * 0.85);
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
