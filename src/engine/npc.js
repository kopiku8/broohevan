import * as THREE from 'three';
import { createNametagTexture } from './textures.js';

// Ambient stylized citizens strolling around Town Square sidewalks so the town feels lively
export function createAmbientNPCs(scene) {
  const npcs = [];
  const specs = [
    { name: 'Maya', role: 'Barista', color: '#b45309', shirt: '#f59e0b', hair: '#451a03', path: [[19.5, -15], [19.5, 15], [32.5, 15], [32.5, -15]], speed: 2.3 },
    { name: 'Officer Dan', role: 'Police', color: '#1d4ed8', shirt: '#1e3a8a', hair: '#1e293b', path: [[-19.5, -18], [-19.5, -36], [-32, -36], [-32, -18]], speed: 2.5 },
    { name: 'Dr. Nina', role: 'Doctor', color: '#0d9488', shirt: '#f8fafc', hair: '#7c2d12', path: [[18, -19.5], [-18, -19.5], [-18, -32.5], [18, -32.5]], speed: 2.2 },
    { name: 'Leo', role: 'Student', color: '#7c3aed', shirt: '#ec4899', hair: '#3b2417', path: [[-15, 19.5], [15, 19.5], [15, 32.5], [-15, 32.5]], speed: 2.8 },
    { name: 'Zara', role: 'Citizen', color: '#059669', shirt: '#10b981', hair: '#0f172a', path: [[-19.5, 15], [-19.5, -15], [-13, -15], [-13, 15]], speed: 2.0 },
  ];

  const skinColors = ['#f6cfb3', '#eab996', '#d49a6a', '#f2ccb0', '#c58c5f'];

  specs.forEach((s, idx) => {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: skinColors[idx % skinColors.length], roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: s.shirt, roughness: 0.65 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
    const hairMat = new THREE.MeshStandardMaterial({ color: s.hair, roughness: 0.8 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.76, 0.36), shirtMat);
    torso.position.y = 1.1;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.48), skinMat);
    head.position.y = 1.76;
    head.castShadow = true;
    g.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.19, 0.52), hairMat);
    hair.position.y = 1.98;
    g.add(hair);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.04), eyeMat);
    eyeL.position.set(-0.11, 1.78, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.11;
    g.add(eyeL, eyeR);

    const makeLimb = (w, h, d, mat, ox, oy) => {
      const pivot = new THREE.Group();
      pivot.position.set(ox, oy, 0);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.y = -h / 2;
      mesh.castShadow = true;
      pivot.add(mesh);
      g.add(pivot);
      return pivot;
    };

    const armL = makeLimb(0.22, 0.68, 0.22, shirtMat, -0.46, 1.42);
    const armR = makeLimb(0.22, 0.68, 0.22, shirtMat, 0.46, 1.42);
    const legL = makeLimb(0.26, 0.72, 0.26, pantsMat, -0.18, 0.72);
    const legR = makeLimb(0.26, 0.72, 0.26, pantsMat, 0.18, 0.72);

    const tagTex = createNametagTexture(s.name, s.role, s.color);
    const tagMat = new THREE.SpriteMaterial({ map: tagTex, transparent: true, depthTest: true });
    const tag = new THREE.Sprite(tagMat);
    tag.scale.set(2.3, 0.72, 1);
    tag.position.set(0, 2.55, 0);
    g.add(tag);

    const [sx, sz] = s.path[0];
    g.position.set(sx, 0.12, sz);
    scene.add(g);

    npcs.push({
      group: g, armL, armR, legL, legR,
      path: s.path,
      seg: 0,
      speed: s.speed,
      phase: idx * 1.4,
    });
  });

  function update(dt) {
    for (const n of npcs) {
      const nextIdx = (n.seg + 1) % n.path.length;
      const [tx, tz] = n.path[nextIdx];
      const dx = tx - n.group.position.x;
      const dz = tz - n.group.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < 0.25) {
        n.seg = nextIdx;
      } else {
        const step = Math.min(dist, n.speed * dt);
        n.group.position.x += (dx / dist) * step;
        n.group.position.z += (dz / dist) * step;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - n.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.group.rotation.y += diff * Math.min(1, dt * 8);
      }
      n.phase += dt * n.speed * 3.1;
      const swing = Math.sin(n.phase) * 0.48;
      n.armL.rotation.x = swing;
      n.armR.rotation.x = -swing;
      n.legL.rotation.x = -swing;
      n.legR.rotation.x = swing;
    }
  }

  return { update, npcs };
}
