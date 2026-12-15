// Builder thuần cho nền trang sổ ký hoạ giấy ngà Phố Giấy (không DOM, không globals).
// Chỉ dùng mảng màu phẳng phân bậc (flat fills only): lề giấy sổ ký hoạ, viền mực mảnh, chân trời chiều dịu và mây vệt cọ 2 tông.
import * as THREE from '../../../vendor/three/three.module.js';

export function buildClassicSky(palette) {
  const P = palette.inkStyle;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAzimuth: { value: 0 },
      uPaper: { value: new THREE.Color(P.sky.horizon || '#F2EADC') },
      uSkyWash: { value: new THREE.Color(P.sky.mid || '#ECE1CA') },
      uEdgeMid: { value: new THREE.Color('#E5D9C2') },
      uEdgeOuter: { value: new THREE.Color(P.sky.top || '#DED4C0') },
      uCloud: { value: new THREE.Color(P.sky.cloud || '#F2E9D5') },
      uCloudShadow: { value: new THREE.Color(P.sky.cloudShadow || '#D6C9B4') },
      uInk: { value: new THREE.Color(P.ink || '#1B263B') },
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
      uniform vec3 uPaper;
      uniform vec3 uSkyWash;
      uniform vec3 uEdgeMid;
      uniform vec3 uEdgeOuter;
      uniform vec3 uCloud;
      uniform vec3 uCloudShadow;
      uniform vec3 uInk;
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

      float brushStrokeBand(vec2 p, vec2 c, vec2 halfExt) {
        vec2 d = abs(p - c) - halfExt;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }

      float flatBrushCloud(vec2 uv, vec2 center, vec2 radii, float seed) {
        float dx = uv.x - center.x;
        dx -= floor(dx + 0.5);
        vec2 p = vec2(dx, uv.y - center.y) / radii;
        float b1 = brushStrokeBand(p, vec2(-0.18, -0.10), vec2(0.58, 0.22));
        float b2 = brushStrokeBand(p, vec2( 0.14,  0.14), vec2(0.46, 0.20));
        float b3 = brushStrokeBand(p, vec2( 0.36, -0.12), vec2(0.38, 0.16));
        float shape = min(b1, min(b2, b3));
        float bristle1 = (vnoise(vec2(uv.x * 18.0 + seed, uv.y * 92.0)) - 0.5) * 0.26;
        float bristle2 = (vnoise(vec2(uv.x * 46.0 - seed * 1.9, uv.y * 175.0)) - 0.5) * 0.14;
        float d = shape + bristle1 + bristle2;
        return 1.0 - smoothstep(0.06, 0.075, d);
      }

      void main() {
        vec2 uv = vUv;

        // 1. Nền giấy ngà ấm trung tâm + dải trời chiều dịu phía trên (chỉ mảng phẳng, không vạch chân trời gắt cắt ngang bàn)
        float horizonWobble = (vnoise(vec2(uv.x * 6.0 + uAzimuth * 0.25, 1.9)) - 0.5) * 0.032
                            + (vnoise(vec2(uv.x * 18.0, 4.3)) - 0.5) * 0.010;
        vec3 col = uPaper;
        col = mix(col, uSkyWash, step(0.73, uv.y + horizonWobble));

        // 2. Mây vệt cọ phẳng 2 tông nằm cao ở mép trên trang sổ
        float drift = uTime * 0.005 + uAzimuth * 0.12;
        vec2 mUv = vec2(fract(uv.x + drift), uv.y);
        float c1 = flatBrushCloud(mUv, vec2(0.18, 0.87), vec2(0.17, 0.038), 1.4);
        float c2 = flatBrushCloud(mUv, vec2(0.72, 0.90), vec2(0.19, 0.042), 4.9);
        float c3 = flatBrushCloud(mUv, vec2(0.88, 0.80), vec2(0.14, 0.030), 8.6);
        float c4 = flatBrushCloud(mUv, vec2(0.42, 0.82), vec2(0.12, 0.028), 12.3);

        vec2 shUv = vec2(fract(uv.x + drift - 0.005), uv.y + 0.010);
        float s1 = flatBrushCloud(shUv, vec2(0.18, 0.87), vec2(0.17, 0.038), 1.4);
        float s2 = flatBrushCloud(shUv, vec2(0.72, 0.90), vec2(0.19, 0.042), 4.9);
        float s3 = flatBrushCloud(shUv, vec2(0.88, 0.80), vec2(0.14, 0.030), 8.6);
        float s4 = flatBrushCloud(shUv, vec2(0.42, 0.82), vec2(0.12, 0.028), 12.3);

        float cloudMask = clamp(max(max(c1, c2), max(c3, c4)), 0.0, 1.0);
        float shadowMask = clamp(max(max(s1, s2), max(s3, s4)), 0.0, 1.0);
        col = mix(col, uCloudShadow, shadowMask * 0.72);
        col = mix(col, uCloud, cloudMask * 0.85);

        // 3. Viền lề trang sổ ký hoạ 2 bậc phẳng (flat stepped vignette) + đường kẻ khung mực mảnh hơi run tay
        float edgeWobble = (vnoise(uv * 24.0) - 0.5) * 0.008;
        float distX = min(uv.x, 1.0 - uv.x);
        float distY = min(uv.y, 1.0 - uv.y);
        float edgeDist = min(distX, distY) + edgeWobble;

        // Bậc lề giấy ngoài (mảng phẳng hoàn toàn, không gradient mềm)
        col = mix(col, uEdgeMid, step(edgeDist, 0.052) * 0.55);
        col = mix(col, uEdgeOuter, step(edgeDist, 0.024) * 0.72);

        // Khung nét mực kẻ tay mảnh dọc lề trang sổ
        float frameWobble = (vnoise(uv * 42.0 + vec2(7.1, 3.3)) - 0.5) * 0.0018;
        float frameDist = abs(min(distX, distY) - 0.018 + frameWobble);
        float inkRule = 1.0 - step(0.0015, frameDist);
        col = mix(col, uInk, inkRule * 0.24);

        // Bóng giấy ấm rất nhẹ (mảng phẳng bầu dục) dưới sa bàn để sa bàn nằm trên trang giấy thay vì trôi lơ lửng
        vec2 pCenter = (uv - vec2(0.50, 0.49)) / vec2(0.42, 0.34);
        float padDist = length(pCenter) + (vnoise(uv * 16.0) - 0.5) * 0.05;
        float pageWash = step(padDist, 1.0) * (1.0 - step(0.73, uv.y + horizonWobble));
        col = mix(col, uEdgeMid, pageWash * 0.22);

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
  mesh.name = 'classic-sketchbook-backdrop';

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

  return { mesh, tick, dispose, reportColors: [P.sky.horizon, P.sky.mid, P.sky.top, P.sky.cloud, P.sky.cloudShadow] };
}
