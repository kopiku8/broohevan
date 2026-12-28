import * as THREE from 'three';
import { getBrickTexture, getWoodFloorTexture, createChalkboardTexture } from '../engine/textures.js';
import { addWall, addWindow, addSign, addCeilingLamp, createHingedDoor, commitColliders } from './helpers.js';

// Town School at (0, 0, +47) facing North (-Z) toward Town Square
export function buildSchool(scene, colliders, interactables, windowGlows, animatedDoors) {
  const g = new THREE.Group();
  g.position.set(0, 0, 47);
  g.rotation.y = Math.PI; // local +Z faces world -Z (toward Town Square!)
  const cList = [];

  const brickMat = new THREE.MeshStandardMaterial({ map: getBrickTexture('#c86851', '#eae2d6'), roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#f5f0e4', roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#3b4a5e', roughness: 0.7 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getWoodFloorTexture('#c9a47c', '#ad865f'), roughness: 0.62 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.28, 15), floorMat);
  floor.position.set(0, 0.08, 0);
  floor.receiveShadow = true;
  g.add(floor);
  colliders.addFloor(-12, 12, 39.5, 54.5, 0.22, { group: 'school' });

  const H = 5.8;
  addWall(g, 24, H, 0.5, 0, H / 2, -7.2, brickMat, cList);
  addWall(g, 0.5, H, 14.4, -11.8, H / 2, 0, brickMat, cList);
  addWall(g, 0.5, H, 14.4, 11.8, H / 2, 0, brickMat, cList);
  // Front wall with door opening (-1.9 to +1.9)
  addWall(g, 9.9, H, 0.5, -6.85, H / 2, 7.2, brickMat, cList);
  addWall(g, 9.9, H, 0.5, 6.85, H / 2, 7.2, brickMat, cList);
  addWall(g, 3.8, H - 3.1, 0.5, 0, 3.1 + (H - 3.1) / 2, 7.2, brickMat, cList);

  // Trim & Windows
  const trimBand = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.45, 15.1), creamMat);
  trimBand.position.set(0, H - 0.15, 0);
  g.add(trimBand);
  addWindow(g, 5.2, 2.3, 0.22, -6.8, 2.5, 7.42, windowGlows);
  addWindow(g, 5.2, 2.3, 0.22, 6.8, 2.5, 7.42, windowGlows);

  // Roof & Clock Tower Gable
  const roof = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.65, 16.0), roofMat);
  roof.position.set(0, H + 0.35, 0);
  roof.castShadow = true;
  g.add(roof);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 3.2), creamMat);
  tower.position.set(0, H + 1.8, 5.6);
  tower.castShadow = true;
  g.add(tower);
  const towerCap = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.9, 4), roofMat);
  towerCap.rotation.y = Math.PI / 4;
  towerCap.position.set(0, H + 4.05, 5.6);
  towerCap.castShadow = true;
  g.add(towerCap);

  // Clock face
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), new THREE.MeshBasicMaterial({ color: '#fefce8' }));
  clock.position.set(0, H + 1.9, 7.24);
  g.add(clock);
  const handH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.04), new THREE.MeshBasicMaterial({ color: '#1e293b' }));
  handH.position.set(0, H + 2.08, 7.26);
  const handM = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.04), new THREE.MeshBasicMaterial({ color: '#1e293b' }));
  handM.position.set(0.2, H + 1.9, 7.26);
  g.add(handH, handM);

  addSign(g, 'SCHOOL', 7.4, 1.35, 0, 4.45, 7.52, 0, {
    bg: '#1e3a5f', fg: '#ffffff', border: '#f59e0b', sub: 'BROOHEVAN ACADEMY', subColor: '#fde68a', fontSize: 52,
  });

  // Flagpole in front
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), creamMat);
  pole.position.set(-7.5, 3.1, 9.6);
  g.add(pole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 0.06), new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.7 }));
  flag.position.set(-6.6, 5.5, 9.6);
  g.add(flag);

  // Double Entrance Doors
  const doorL = createHingedDoor(g, {
    hingeX: -1.85, hingeY: 1.65, hingeZ: 7.2, width: 1.82, height: 2.95, thickness: 0.14,
    color: '#92400e', openAngle: -Math.PI * 0.5, name: 'School Door',
    interactables, groupName: 'school', colliderList: cList,
  });
  const doorR = createHingedDoor(g, {
    hingeX: 1.85, hingeY: 1.65, hingeZ: 7.2, width: 1.82, height: 2.95, thickness: 0.14,
    color: '#92400e', rotY: Math.PI, openAngle: Math.PI * 0.5, name: 'School Door',
    interactables, groupName: 'school', colliderList: cList,
  });
  animatedDoors.push(doorL, doorR);

  // Chalkboard on back wall
  const board = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.8), new THREE.MeshBasicMaterial({ map: createChalkboardTexture() }));
  board.position.set(0, 2.8, -6.9);
  g.add(board);

  // Teacher desk
  const deskMat = new THREE.MeshStandardMaterial({ color: '#b47b49', roughness: 0.65 });
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.2), deskMat);
  tDesk.position.set(0, 0.7, -4.6);
  tDesk.castShadow = true;
  g.add(tDesk);
  cList.push({ mesh: tDesk, tag: 'prop' });

  // Student desks (2 rows x 3 cols)
  const chairMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.55 });
  for (let r = 0; r < 2; r++) {
    for (let c = -1; c <= 1; c++) {
      const dx = c * 5.2;
      const dz = -0.8 + r * 3.2;
      const sDesk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.76, 1.0), deskMat);
      sDesk.position.set(dx, 0.6, dz);
      sDesk.castShadow = true;
      g.add(sDesk);
      cList.push({ mesh: sDesk, tag: 'prop' });

      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 0.7), chairMat);
      chair.position.set(dx, 0.45, dz + 0.95);
      g.add(chair);
    }
  }

  // Mini Basketball Hoop outside East side of School
  const hoopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.2, 8), roofMat);
  hoopPole.position.set(-14.2, 2.1, 2.0);
  g.add(hoopPole);
  const backboard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 1.8), creamMat);
  backboard.position.set(-13.8, 3.85, 2.0);
  g.add(backboard);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 14), new THREE.MeshStandardMaterial({ color: '#f97316' }));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(-13.45, 3.4, 2.0);
  g.add(rim);

  addCeilingLamp(g, -6, H - 0.1, 0);
  addCeilingLamp(g, 6, H - 0.1, 0);
  addCeilingLamp(g, 0, H - 0.1, -3);

  scene.add(g);
  commitColliders(g, cList, colliders, 'school');
  return { group: g };
}
