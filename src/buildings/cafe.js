import * as THREE from 'three';
import { getWoodFloorTexture, createAwningTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Small Cafe "Bean & Bloom" at (+47, 0, 0) facing West (-X) toward Town Square
export function buildCafe(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(47, 0, 0);
  g.rotation.y = -Math.PI / 2; // local +Z faces world -X (Town Square!)
  const cList = [];

  const cream = new THREE.MeshStandardMaterial({ color: '#faf3e7', roughness: 0.7 });
  const espresso = new THREE.MeshStandardMaterial({ color: '#4a2e1d', roughness: 0.55 });
  const oak = new THREE.MeshStandardMaterial({ color: '#b87d4b', roughness: 0.65 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getWoodFloorTexture('#c4986b', '#a87d52'), roughness: 0.55 });

  // Interior floor + sunny patio pad in front
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.28, 12), floorMat);
  floor.position.set(0, 0.08, -1.5);
  floor.receiveShadow = true;
  g.add(floor);
  const patio = new THREE.Mesh(new THREE.BoxGeometry(18, 0.16, 6.5), new THREE.MeshStandardMaterial({ color: '#e6dfd3', roughness: 0.85 }));
  patio.position.set(0, 0.05, 7.6);
  patio.receiveShadow = true;
  g.add(patio);
  colliders.addFloor(38, 56, -9, 9, 0.22, { group: 'cafe' });

  const H = 4.9;
  addWall(g, 16, H, 0.45, 0, H / 2, -7.2, cream, cList);
  addWall(g, 0.45, H, 11.4, -7.8, H / 2, -1.5, cream, cList);
  addWall(g, 0.45, H, 11.4, 7.8, H / 2, -1.5, cream, cList);
  addWall(g, 6.6, H, 0.45, -4.5, H / 2, 4.2, cream, cList);
  addWall(g, 6.6, H, 0.45, 4.5, H / 2, 4.2, cream, cList);
  addWall(g, 2.8, H - 2.9, 0.45, 0, 2.9 + (H - 2.9) / 2, 4.2, cream, cList);

  addWindow(g, 4.4, 2.5, 0.2, -4.5, 1.9, 4.4, windowGlows);
  addWindow(g, 4.4, 2.5, 0.2, 4.5, 1.9, 4.4, windowGlows);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.72, 12.8), espresso);
  roof.position.set(0, H + 0.32, -1.5);
  roof.castShadow = true;
  g.add(roof);

  // Cute Striped Terracotta Awning
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.22, 2.4),
    new THREE.MeshStandardMaterial({ map: createAwningTexture('#d97706', '#fef3c7'), roughness: 0.72 })
  );
  awning.position.set(0, 3.35, 5.4);
  awning.rotation.x = 0.28;
  awning.castShadow = true;
  g.add(awning);

  addSign(g, 'Bean & Bloom', 7.4, 1.38, 0, H + 0.45, 4.96, 0, {
    bg: '#451a03', fg: '#fef3c7', border: '#f59e0b', sub: 'CAFE & BAKERY', subColor: '#fde68a', fontSize: 52,
  });

  // Cafe Door
  const door = createHingedDoor(g, {
    hingeX: -1.35, hingeY: 1.56, hingeZ: 4.2, width: 2.65, height: 2.75, thickness: 0.14,
    isGlass: true, openAngle: Math.PI * 0.52, name: 'Cafe Door',
    interactables, groupName: 'cafe', colliderList: cList,
  });
  animatedDoors.push(door);

  // Espresso Bar Counter inside
  addWall(g, 8.8, 1.1, 1.15, -1.6, 0.76, -3.5, espresso, cList);
  const machine = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.72), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.78, roughness: 0.22 }));
  machine.position.set(-2.8, 1.72, -3.5);
  g.add(machine);
  const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 0.78), new THREE.MeshStandardMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55 }));
  pastryCase.position.set(0.8, 1.7, -3.5);
  g.add(pastryCase);

  // Cozy indoor table
  const iTable = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 12), oak);
  iTable.position.set(4.5, 1.0, 0.2);
  g.add(iTable);
  const iLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 0.85, 8), espresso);
  iLeg.position.set(4.5, 0.58, 0.2);
  g.add(iLeg);
  cList.push({ mesh: iTable, tag: 'prop' });

  // Sunny Outdoor Patio Umbrella Tables
  const umbrellaColors = ['#f59e0b', '#e11d48'];
  for (let i = 0; i < 2; i++) {
    const px = i === 0 ? -4.8 : 4.8;
    const pz = 7.8;
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 14), oak);
    tbl.position.set(px, 0.92, pz);
    tbl.castShadow = true;
    g.add(tbl);
    cList.push({ mesh: tbl, tag: 'prop' });

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.0, 6), espresso);
    pole.position.set(px, 1.5, pz);
    g.add(pole);

    const umb = new THREE.Mesh(new THREE.ConeGeometry(2.05, 0.75, 8), new THREE.MeshStandardMaterial({ color: umbrellaColors[i], roughness: 0.75 }));
    umb.position.set(px, 3.05, pz);
    umb.castShadow = true;
    g.add(umb);

    for (const side of [-1, 1]) {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.65), espresso);
      chair.position.set(px + side * 1.45, 0.36, pz);
      g.add(chair);
    }
  }

  addCeilingLamp(g, -2.5, H - 0.1, -1.5);
  addCeilingLamp(g, 3.2, H - 0.1, -1.5);

  scene.add(g);
  commitColliders(g, cList, colliders, 'cafe');
  return { group: g };
}
