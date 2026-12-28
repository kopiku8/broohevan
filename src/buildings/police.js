import * as THREE from 'three';
import { getTileTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Police Station at (-47, 0, -47) facing South (+Z)
export function buildPoliceStation(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(-47, 0, -47);
  const cList = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: '#e8edf3', roughness: 0.62 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.45 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.6 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getTileTexture('#dbe4ee', '#cbd5e1'), roughness: 0.45 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(20, 0.28, 15), floorMat);
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  g.add(floor);
  colliders.addFloor(-57, -37, -54.5, -39.5, 0.22, { group: 'police' });

  const H = 5.4;
  addWall(g, 20, H, 0.5, 0, H / 2, -7.2, wallMat, cList);
  addWall(g, 0.5, H, 14.4, -9.8, H / 2, 0, wallMat, cList);
  addWall(g, 0.5, H, 14.4, 9.8, H / 2, 0, wallMat, cList);
  // Front wall with door opening (-1.2 to +1.2)
  addWall(g, 8.6, H, 0.5, -5.5, H / 2, 7.2, wallMat, cList);
  addWall(g, 8.6, H, 0.5, 5.5, H / 2, 7.2, wallMat, cList);
  addWall(g, 2.4, H - 3.0, 0.5, 0, 3.0 + (H - 3.0) / 2, 7.2, wallMat, cList);

  // Blue stripe band & roof
  const band = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.55, 15.0), blueMat);
  band.position.set(0, 3.6, 0);
  g.add(band);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.75, 16.0), blueMat);
  roof.position.set(0, H + 0.35, 0);
  roof.castShadow = true;
  g.add(roof);

  addWindow(g, 4.4, 2.2, 0.22, -5.6, 2.1, 7.42, windowGlows);
  addWindow(g, 4.4, 2.2, 0.22, 5.6, 2.1, 7.42, windowGlows);

  addSign(g, 'POLICE', 6.8, 1.5, 0, H + 0.45, 8.08, 0, {
    bg: '#172554', fg: '#ffffff', border: '#60a5fa', sub: 'STATION #1', subColor: '#93c5fd',
  });

  // Flashing roof siren beacons
  const beaconRedMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 1.5 });
  const beaconBlueMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', emissive: '#3b82f6', emissiveIntensity: 0.2 });
  const bRed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.55), beaconRedMat);
  bRed.position.set(-0.6, H + 0.95, 6.2);
  const bBlue = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.55), beaconBlueMat);
  bBlue.position.set(0.6, H + 0.95, 6.2);
  g.add(bRed, bBlue);

  // Front Door
  const frontDoor = createHingedDoor(g, {
    hingeX: -1.15, hingeY: 1.62, hingeZ: 7.2, width: 2.3, height: 2.85, thickness: 0.14,
    isGlass: true, openAngle: Math.PI * 0.52, name: 'Station Door',
    interactables, groupName: 'police', colliderList: cList,
  });
  animatedDoors.push(frontDoor);

  // Reception Desk
  addWall(g, 5.8, 1.1, 1.0, -4.6, 0.75, 1.2, new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }), cList);
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.6, 0.08), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.5 }));
  monitor.position.set(-4.6, 1.65, 1.05);
  g.add(monitor);

  // Holding Cell (Back Right) with barred lockable door
  addWall(g, 0.35, H, 5.2, 3.0, H / 2, -4.6, steelMat, cList);
  addWall(g, 4.4, H, 0.35, 7.4, H / 2, -2.0, steelMat, cList);
  const cellDoor = createHingedDoor(g, {
    hingeX: 3.2, hingeY: 1.6, hingeZ: -2.0, width: 2.0, height: 2.8, thickness: 0.14,
    isBarred: true, openAngle: Math.PI * 0.5, locked: false, name: 'Cell Door',
    interactables, groupName: 'police', colliderList: cList,
  });
  animatedDoors.push(cellDoor);

  // Bench inside cell
  const cot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 0.9), steelMat);
  cot.position.set(7.8, 0.45, -5.8);
  g.add(cot);
  cList.push({ mesh: cot, tag: 'prop' });

  addCeilingLamp(g, -4, H - 0.1, 2);
  addCeilingLamp(g, 5, H - 0.1, -4);

  scene.add(g);
  commitColliders(g, cList, colliders, 'police');

  return {
    group: g,
    update(elapsed) {
      const flip = Math.floor(elapsed * 3.5) % 2 === 0;
      beaconRedMat.emissiveIntensity = flip ? 1.8 : 0.18;
      beaconBlueMat.emissiveIntensity = flip ? 0.18 : 1.8;
    },
  };
}
