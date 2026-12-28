import * as THREE from 'three';
import { getTileTexture, createAwningTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Grocery Store "FreshMart" at (-47, 0, 0) facing East (+X) toward Town Square
export function buildGrocery(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(-47, 0, 0);
  g.rotation.y = Math.PI / 2; // local +Z faces world +X (Town Square!)
  const cList = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
  const greenMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.5 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getTileTexture('#f3f4f6', '#e5e7eb'), roughness: 0.42 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 14), floorMat);
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  g.add(floor);
  colliders.addFloor(-54, -40, -11, 11, 0.22, { group: 'grocery' });

  const H = 5.2;
  addWall(g, 22, H, 0.5, 0, H / 2, -6.8, wallMat, cList);
  addWall(g, 0.5, H, 13.6, -10.8, H / 2, 0, wallMat, cList);
  addWall(g, 0.5, H, 13.6, 10.8, H / 2, 0, wallMat, cList);
  addWall(g, 9.2, H, 0.5, -6.2, H / 2, 6.8, wallMat, cList);
  addWall(g, 9.2, H, 0.5, 6.2, H / 2, 6.8, wallMat, cList);
  addWall(g, 3.6, H - 3.0, 0.5, 0, 3.0 + (H - 3.0) / 2, 6.8, wallMat, cList);

  addWindow(g, 5.4, 2.6, 0.22, -6.1, 2.0, 7.02, windowGlows);
  addWindow(g, 5.4, 2.6, 0.22, 6.1, 2.0, 7.02, windowGlows);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.75, 14.8), greenMat);
  roof.position.set(0, H + 0.35, 0);
  roof.castShadow = true;
  g.add(roof);

  // Striped awning
  const awningMat = new THREE.MeshStandardMaterial({ map: createAwningTexture('#16a34a', '#ffffff'), roughness: 0.7 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.22, 2.2), awningMat);
  awning.position.set(0, 3.55, 7.85);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  g.add(awning);

  addSign(g, 'FreshMart', 8.4, 1.45, 0, H + 0.45, 7.46, 0, {
    bg: '#15803d', fg: '#ffffff', border: '#86efac', sub: 'GROCERY & PRODUCE', subColor: '#dcfce7', fontSize: 56,
  });

  // Entrance Glass Doors
  const doorL = createHingedDoor(g, {
    hingeX: -1.75, hingeY: 1.6, hingeZ: 6.8, width: 1.72, height: 2.85, thickness: 0.14,
    isGlass: true, openAngle: -Math.PI * 0.5, name: 'Store Door',
    interactables, groupName: 'grocery', colliderList: cList,
  });
  const doorR = createHingedDoor(g, {
    hingeX: 1.75, hingeY: 1.6, hingeZ: 6.8, width: 1.72, height: 2.85, thickness: 0.14,
    isGlass: true, rotY: Math.PI, openAngle: Math.PI * 0.5, name: 'Store Door',
    interactables, groupName: 'grocery', colliderList: cList,
  });
  animatedDoors.push(doorL, doorR);

  // Colorful Grocery Shelves
  const shelfFrame = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 });
  const itemColors = ['#ef4444', '#f59e0b', '#3b82f6', '#22c55e', '#a855f7', '#fb7185'];
  for (const sx of [-6.8, -2.5, 2.5]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 6.2), shelfFrame);
    rack.position.set(sx, 1.32, -2.2);
    rack.castShadow = true;
    g.add(rack);
    cList.push({ mesh: rack, tag: 'prop' });
    // Colored product boxes along shelves
    for (let yLevel = 0; yLevel < 3; yLevel++) {
      for (let zIdx = 0; zIdx < 5; zIdx++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(1.22, 0.36, 0.72),
          new THREE.MeshStandardMaterial({ color: itemColors[(zIdx + yLevel + Math.abs(Math.floor(sx))) % itemColors.length], roughness: 0.65 })
        );
        box.position.set(sx, 0.75 + yLevel * 0.62, -4.4 + zIdx * 1.1);
        g.add(box);
      }
    }
  }

  // Produce crates outside/near right side
  const crateMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.85 });
  const fruits = ['#ef4444', '#f97316', '#84cc16'];
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.2), crateMat);
    crate.position.set(7.5, 0.64, -3.5 + i * 2.2);
    g.add(crate);
    cList.push({ mesh: crate, tag: 'prop' });
    const pile = new THREE.Mesh(new THREE.SphereGeometry(0.45, 7, 6), new THREE.MeshStandardMaterial({ color: fruits[i], roughness: 0.6 }));
    pile.scale.set(1.2, 0.55, 1.0);
    pile.position.set(7.5, 1.12, -3.5 + i * 2.2);
    g.add(pile);
  }

  // Checkout counter
  const checkout = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.1), greenMat);
  checkout.position.set(5.4, 0.74, 3.6);
  checkout.castShadow = true;
  g.add(checkout);
  cList.push({ mesh: checkout, tag: 'prop' });
  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.55), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
  reg.position.set(5.4, 1.5, 3.6);
  g.add(reg);

  addCeilingLamp(g, -5, H - 0.1, 0);
  addCeilingLamp(g, 5, H - 0.1, 0);

  scene.add(g);
  commitColliders(g, cList, colliders, 'grocery');
  return { group: g };
}
