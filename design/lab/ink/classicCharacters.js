// Builder thuần cho nhân vật Phố Giấy tái dùng loadCelGLB từ src/render/three/glbLoader.js (không DOM, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from '../../../src/render/three/ink.js';
import { loadCelGLB } from '../../../src/render/three/glbLoader.js';

export function buildClassicCharacters(palette, layout, options = {}) {
  const P = palette.inkStyle;
  const seatColors = palette.seatColors;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const basePath = options.basePath ?? '../../';
  const roster = options.roster || [
    { id: 'chu-do', reportId: 'player-0-chu-do', tile: 6, seat: 0, glb: `${basePath}assets/avatars/lab/chu-do-rigged.glb` },
    { id: 'be-den-long', reportId: 'player-1-be-den-long', tile: 1, seat: 1, glb: `${basePath}assets/avatars/lab/be-den-long-rigged.glb` },
  ];

  const group = new THREE.Group();
  group.name = 'classic-characters';
  const mixers = [];
  const reportEntries = [];

  const ready = Promise.all(roster.map(async item => {
    const root = new THREE.Group();
    const tp = layout.TILE_POSITIONS[item.tile];
    root.position.set(tp.x, tp.y + 0.012, tp.z);

    // Vòng chân mảnh đóng khung 2 nét mực xanh đen, giữ nguyên 4 màu ghế chuẩn
    const ringOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.208, 0.008, 24), cel({ color: P.ink, threshold: -1.0, shadowStrength: 0.0 }));
    ringOuter.position.y = 0.004;
    const ringBand = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.186, 0.011, 24), cel({ color: seatColors[item.seat % seatColors.length], threshold: 0.08, shadowStrength: 0.42 }));
    ringBand.position.y = 0.0055;
    const ringInnerInk = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.160, 0.013, 24), cel({ color: P.ink, threshold: -1.0, shadowStrength: 0.0 }));
    ringInnerInk.position.y = 0.0065;
    const ringInner = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.146, 0.015, 22), cel({ color: P.terrain.stone, threshold: 0.08, shadowStrength: 0.35 }));
    ringInner.position.y = 0.0075;
    root.add(ringOuter, ringBand, ringInnerInk, ringInner);

    const glb = await loadCelGLB(item.glb, { ...celOpts, threshold: 0.10, shadowStrength: 0.56 });
    const box3 = new THREE.Box3().setFromObject(glb.scene);
    const size = new THREE.Vector3();
    box3.getSize(size);
    const sc = 0.60 / Math.max(0.01, size.y);
    glb.scene.scale.setScalar(sc);
    glb.scene.position.y = 0.014 - box3.min.y * sc;
    glb.scene.rotation.y = Math.PI * 0.14;
    root.add(glb.scene);
    group.add(root);

    const mixer = new THREE.AnimationMixer(glb.scene);
    const idle = glb.animations.find(a => /idle/i.test(a.name)) || glb.animations[0];
    if (idle) {
      const act = mixer.clipAction(idle);
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.time = item.seat * 0.4;
      act.play();
    }
    mixers.push(mixer);
    reportEntries.push({
      id: item.reportId,
      kind: 'character',
      obj: root,
      colors: [seatColors[item.seat % seatColors.length], P.ink, P.terrain.stone],
    });
  }));

  return {
    group,
    ready,
    reportEntries,
    tick(dt) {
      for (const m of mixers) m.update(dt);
    },
  };
}
