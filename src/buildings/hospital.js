import * as THREE from 'three';
import { getTileTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Hospital at (+47, 0, -47) facing South (+Z)
export function buildHospital(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(47, 0, -47);
  const cList = [];

  const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const teal = new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.35, roughness: 0.35 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getTileTexture('#f8fafc', '#e6f4f1'), roughness: 0.3 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.28, 15), floorMat);
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  g.add(floor);
  colliders.addFloor(37, 57, -54.5, -39.5, 0.22, { group: 'hospital' });

  const H = 6.0;
  addWall(g, 20, H, 0.5, 0, H / 2, -7.2, white, cList);
  addWall(g, 0.5, H, 14.4, -9.8, H / 2, 0, white, cList);
  addWall(g, 0.5, H, 14.4, 9.8, H / 2, 0, white, cList);
  addWall(g, 8.2, H, 0.5, -5.7, H / 2, 7.2, white, cList);
  addWall(g, 8.2, H, 0.5, 5.7, H / 2, 7.2, white, cList);
  addWall(g, 3.6, H - 3.1, 0.5, 0, 3.1 + (H - 3.1) / 2, 7.2, white, cList);

  addWindow(g, 4.4, 2.5, 0.22, -5.7, 2.5, 7.42, windowGlows);
  addWindow(g, 4.4, 2.5, 0.22, 5.7, 2.5, 7.42, windowGlows);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.85, 16.0), teal);
  roof.position.set(0, H + 0.4, 0);
  roof.castShadow = true;
  g.add(roof);

  // Canopy awning over entrance
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 3.4), teal);
  canopy.position.set(0, 3.4, 8.9);
  canopy.castShadow = true;
  g.add(canopy);

  // Bold Red Cross Emblem on facade
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.1, 0.28), red);
  crossV.position.set(0, H + 1.55, 7.4);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 0.28), red);
  crossH.position.set(0, H + 1.55, 7.4);
  g.add(crossV, crossH);

  addSign(g, 'HOSPITAL', 7.0, 1.35, 0, 4.7, 7.52, 0, {
    bg: '#0f766e', fg: '#ffffff', border: '#99f6e4', fontSize: 56,
  });

  // Double glass entrance doors
  const doorL = createHingedDoor(g, {
    hingeX: -1.75, hingeY: 1.65, hingeZ: 7.2, width: 1.72, height: 2.95, thickness: 0.14,
    isGlass: true, openAngle: -Math.PI * 0.5, name: 'Hospital Door',
    interactables, groupName: 'hospital', colliderList: cList,
  });
  const doorR = createHingedDoor(g, {
    hingeX: 1.75, hingeY: 1.65, hingeZ: 7.2, width: 1.72, height: 2.95, thickness: 0.14,
    isGlass: true, rotY: Math.PI, openAngle: Math.PI * 0.5, name: 'Hospital Door',
    interactables, groupName: 'hospital', colliderList: cList,
  });
  animatedDoors.push(doorL, doorR);

  // Reception desk
  addWall(g, 5.2, 1.1, 0.9, -4.8, 0.76, 1.6, teal, cList);

  // Patient beds + monitors in the back ward
  const bedMat = new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.7 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.5, roughness: 0.35 });
  for (const bx of [-5.8, 5.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 3.0), frameMat);
    frame.position.set(bx, 0.44, -4.2);
    g.add(frame);
    cList.push({ mesh: frame, tag: 'prop' });
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.35, 2.8), bedMat);
    mattress.position.set(bx, 0.82, -4.2);
    g.add(mattress);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 0.6), white);
    pillow.position.set(bx, 1.08, -5.2);
    g.add(pillow);

    const monitorPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6), frameMat);
    monitorPole.position.set(bx + 1.35, 1.0, -5.1);
    g.add(monitorPole);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 0.1), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#22c55e', emissiveIntensity: 0.75 }));
    screen.position.set(bx + 1.35, 1.75, -5.1);
    g.add(screen);
  }

  addCeilingLamp(g, -4.5, H - 0.1, -2);
  addCeilingLamp(g, 4.5, H - 0.1, -2);
  addCeilingLamp(g, 0, H - 0.1, 3.5);

  scene.add(g);
  commitColliders(g, cList, colliders, 'hospital');
  return { group: g };
}
