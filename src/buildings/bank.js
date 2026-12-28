import * as THREE from 'three';
import { getTileTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Central Bank at (0, 0, -47) facing South (+Z) onto Town Square loop
export function buildBank(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(0, 0, -47);
  const cList = [];

  const marble = new THREE.MeshStandardMaterial({ color: '#f2f0eb', roughness: 0.55 });
  const trim = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.4, metalness: 0.15 });
  const accent = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.45 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getTileTexture('#eceae4', '#dedad0'), roughness: 0.35 });
  const vaultSteel = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85, emissive: '#b45309', emissiveIntensity: 0.1 });
  const cashMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.75 });

  // Foundation & Interior Floor (W: 26, D: 16, from Z=-8 to +8)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.28, 17), floorMat);
  floor.position.set(0, 0.08, 0.5);
  floor.receiveShadow = true;
  g.add(floor);
  colliders.addFloor(-13, 13, -55, -38, 0.22, { group: 'bank' });

  // Outer walls
  const H = 6.2;
  addWall(g, 26, H, 0.5, 0, H / 2, -8, marble, cList); // Back wall
  addWall(g, 0.5, H, 16, -13, H / 2, 0, marble, cList); // Left wall
  addWall(g, 0.5, H, 16, 13, H / 2, 0, marble, cList); // Right wall

  // Front wall with wide entrance opening (-2.2 to +2.2)
  addWall(g, 10.8, H, 0.5, -7.6, H / 2, 8, marble, cList);
  addWall(g, 10.8, H, 0.5, 7.6, H / 2, 8, marble, cList);
  addWall(g, 4.4, H - 3.2, 0.5, 0, 3.2 + (H - 3.2) / 2, 8, marble, cList);

  // Front decorative glass windows
  addWindow(g, 5.2, 3.0, 0.22, -7.8, 2.7, 8.22, windowGlows);
  addWindow(g, 5.2, 3.0, 0.22, 7.8, 2.7, 8.22, windowGlows);

  // Grand Classical Columns & Pediment
  for (const cx of [-9.5, -4.2, 4.2, 9.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 6.2, 12), marble);
    col.position.set(cx, 3.1, 9.6);
    col.castShadow = true;
    g.add(col);
    cList.push({ mesh: col, tag: 'column' });
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.9, 19.6), accent);
  roof.position.set(0, H + 0.45, 1.2);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const frieze = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.45, 19.2), trim);
  frieze.position.set(0, H + 1.05, 1.2);
  g.add(frieze);

  addSign(g, 'CENTRAL BANK', 9.2, 1.9, 0, H + 0.5, 11.08, 0, {
    bg: '#0f2942', fg: '#f8fafc', border: '#fbbf24', sub: 'VAULT & TRUST', subColor: '#fde68a', fontSize: 52,
  });

  // Main Lockable Entrance Doors
  const mainDoorL = createHingedDoor(g, {
    hingeX: -2.15, hingeY: 1.72, hingeZ: 8, width: 2.1, height: 3.1, thickness: 0.16,
    isGlass: true, openAngle: -Math.PI * 0.52, locked: false, name: 'Bank Door',
    interactables, groupName: 'bank', colliderList: cList,
  });
  const mainDoorR = createHingedDoor(g, {
    hingeX: 2.15, hingeY: 1.72, hingeZ: 8, width: 2.1, height: 3.1, thickness: 0.16,
    isGlass: true, rotY: Math.PI, openAngle: Math.PI * 0.52, locked: false, name: 'Bank Door',
    interactables, groupName: 'bank', colliderList: cList,
  });
  animatedDoors.push(mainDoorL, mainDoorR);

  // Exterior ATM beside door
  const atm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.65), accent);
  atm.position.set(-4.3, 1.15, 8.6);
  atm.castShadow = true;
  g.add(atm);
  cList.push({ mesh: atm, tag: 'prop' });
  const atmScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.48), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  atmScreen.position.set(-4.3, 1.45, 8.94);
  g.add(atmScreen);

  // Teller Counter inside lobby
  addWall(g, 11, 1.15, 0.9, -4.2, 0.78, 1.5, new THREE.MeshStandardMaterial({ color: '#785032', roughness: 0.65 }), cList);
  const tellerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 1.1, 0.12),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.4, roughness: 0.1 })
  );
  tellerGlass.position.set(-4.2, 1.9, 1.5);
  g.add(tellerGlass);

  // Waiting sofa inside
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.75, 1.1), new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.8 }));
  sofa.position.set(7.6, 0.58, 4.2);
  sofa.castShadow = true;
  g.add(sofa);
  cList.push({ mesh: sofa, tag: 'furniture' });

  // --- SECURE VAULT ROOM (Back-Right X: 2.5 to 12.7, Z: -7.7 to -1.5) ---
  addWall(g, 0.6, H, 6.5, 2.5, H / 2, -4.5, vaultSteel, cList); // Vault left wall
  addWall(g, 3.6, H, 0.6, 4.3, H / 2, -1.5, vaultSteel, cList); // Front left of door
  addWall(g, 3.9, H, 0.6, 10.9, H / 2, -1.5, vaultSteel, cList); // Front right of door
  addWall(g, 3.0, H - 3.2, 0.6, 7.5, 3.2 + (H - 3.2) / 2, -1.5, vaultSteel, cList); // Header above vault door

  addSign(g, 'VAULT', 3.4, 0.85, 7.5, 4.2, -1.16, 0, {
    bg: '#1e293b', fg: '#fbbf24', border: '#64748b', fontSize: 54,
  });

  // Heavy Spinning Lockable Vault Door
  const vaultDoor = createHingedDoor(g, {
    hingeX: 6.1, hingeY: 1.72, hingeZ: -1.5, width: 2.75, height: 3.05, thickness: 0.38,
    isVault: true, openAngle: Math.PI * 0.58, locked: false, name: 'Bank Vault',
    interactables, groupName: 'bank', colliderList: cList,
  });
  animatedDoors.push(vaultDoor);

  // Gold Bars & Cash Stacks inside the Vault!
  const rack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 1.8), vaultSteel);
  rack.position.set(8.2, 0.64, -5.8);
  rack.castShadow = true;
  g.add(rack);
  cList.push({ mesh: rack, tag: 'prop' });

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.36), goldMat);
      bar.position.set(6.8 + col * 0.72, 1.18 + row * 0.25, -5.9 + (row % 2) * 0.15);
      bar.castShadow = true;
      g.add(bar);
    }
  }
  for (let i = 0; i < 6; i++) {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.32), cashMat);
    stack.position.set(6.6 + (i % 3) * 0.68, 1.15 + Math.floor(i / 3) * 0.19, -5.2);
    g.add(stack);
  }

  // Warm interior vault gold light
  const vaultLight = new THREE.PointLight('#fde68a', 6, 11);
  vaultLight.position.set(8.2, 4.4, -4.6);
  g.add(vaultLight);

  // Interior ceiling lamps
  addCeilingLamp(g, -6, H - 0.1, 2);
  addCeilingLamp(g, 6, H - 0.1, 2);
  addCeilingLamp(g, 8.2, H - 0.1, -4.5);

  scene.add(g);
  commitColliders(g, cList, colliders, 'bank');
  return { group: g, vaultDoor, mainDoorL, mainDoorR };
}
