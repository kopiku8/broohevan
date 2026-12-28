import * as THREE from 'three';
import { createSignTexture } from '../engine/textures.js';
import { sound } from '../engine/audio.js';
import { spawnHouseInstance } from './houseStyles.js';

// 8 spacious residential plots (4 on outer West/East avenues + 2 inner corner blocks)
export const PLOT_DEFS = [
  { id: 1, name: 'Maple Lot #1', x: -47, z: 47, rotY: Math.PI },      // SW block facing North
  { id: 2, name: 'Oak Lot #2', x: 47, z: 47, rotY: Math.PI },         // SE block facing North
  { id: 3, name: 'Pine Lot #3', x: -89, z: -47, rotY: Math.PI / 2 },  // Outer West-N facing East
  { id: 4, name: 'Cedar Lot #4', x: -89, z: 0, rotY: Math.PI / 2 },   // Outer West-Mid facing East
  { id: 5, name: 'Birch Lot #5', x: -89, z: 47, rotY: Math.PI / 2 },  // Outer West-S facing East
  { id: 6, name: 'Willow Lot #6', x: 89, z: -47, rotY: -Math.PI / 2 },// Outer East-N facing West
  { id: 7, name: 'Elm Lot #7', x: 89, z: 0, rotY: -Math.PI / 2 },     // Outer East-Mid facing West
  { id: 8, name: 'Cypress Lot #8', x: 89, z: 47, rotY: -Math.PI / 2 },// Outer East-S facing West
];

export function createPlotManager({ scene, colliders, interactables, windowGlows, onRequestPlotSelect, onHouseChange }) {
  const plots = [];
  let myHouse = null; // currently owned spawned house instance
  let myPlotId = null;

  const lotLawnMat = new THREE.MeshStandardMaterial({ color: '#78cc6b', roughness: 0.94 });
  const borderMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.72 });
  const driveMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.8 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.8 });

  PLOT_DEFS.forEach((def) => {
    const g = new THREE.Group();
    g.position.set(def.x, 0, def.z);
    g.rotation.y = def.rotY;

    // Lot ground pad (20 x 18)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 18), lotLawnMat);
    pad.position.set(0, 0.04, 0);
    pad.receiveShadow = true;
    g.add(pad);

    // Subtle crisp white lot border curb
    const makeCurb = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), borderMat);
      m.position.set(x, 0.08, z);
      m.receiveShadow = true;
      g.add(m);
    };
    makeCurb(20.4, 0.35, 0, -9.0);
    makeCurb(0.35, 18.2, -10.0, 0);
    makeCurb(0.35, 18.2, 10.0, 0);

    // Driveway apron leading out (+Z) to the street sidewalk
    const drive = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 5.4), driveMat);
    drive.position.set(0, 0.05, 10.2);
    drive.receiveShadow = true;
    g.add(drive);

    // Claim / For Sale Signpost at front-left edge
    const signGroup = new THREE.Group();
    signGroup.position.set(-5.8, 0.1, 8.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), postMat);
    pole.position.y = 1.1;
    pole.castShadow = true;
    signGroup.add(pole);

    const signTex = createSignTexture('CLAIM PLOT', {
      bg: '#1d4ed8', fg: '#ffffff', border: '#93c5fd', sub: def.name, subColor: '#dbeafe', fontSize: 48,
    });
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.14), signMat);
    board.position.y = 2.0;
    board.castShadow = true;
    signGroup.add(board);
    g.add(signGroup);

    // Subtle clickable empty lot marker overlay (hidden once built)
    const outlineMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.22, side: THREE.DoubleSide });
    const emptyOutline = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 12.2), outlineMat);
    emptyOutline.rotation.x = -Math.PI / 2;
    emptyOutline.position.set(0, 0.13, -0.5);
    g.add(emptyOutline);

    scene.add(g);

    const plotEntry = {
      ...def,
      group: g,
      signBoard: board,
      signMat,
      emptyOutline,
      occupied: false,
      house: null,
    };

    const signWorld = new THREE.Vector3();
    interactables.add({
      meshes: [signGroup, emptyOutline],
      radius: 4.5,
      group: `plot_${def.id}`,
      priority: 1.1,
      getPosition: () => {
        signGroup.updateWorldMatrix(true, false);
        signWorld.setFromMatrixPosition(signGroup.matrixWorld);
        return signWorld;
      },
      getLabel: () => (plotEntry.occupied ? `[E] Customize ${def.name}` : `[E] Build House on ${def.name}`),
      onInteract: () => {
        sound.playClick();
        onRequestPlotSelect(plotEntry);
      },
    });

    plots.push(plotEntry);
  });

  function spawnHouse(plotId, styleId) {
    const plot = plots.find((p) => p.id === plotId);
    if (!plot) return null;

    // Remove previous house owned by player so each player manages their own home cleanly
    if (myHouse) {
      const oldPlot = plots.find((p) => p.id === myPlotId);
      myHouse.dispose();
      if (oldPlot) {
        oldPlot.occupied = false;
        oldPlot.house = null;
        oldPlot.emptyOutline.visible = true;
        oldPlot.signMat.map = createSignTexture('CLAIM PLOT', {
          bg: '#1d4ed8', fg: '#ffffff', border: '#93c5fd', sub: oldPlot.name, subColor: '#dbeafe', fontSize: 48,
        });
        oldPlot.signMat.needsUpdate = true;
      }
      myHouse = null;
      myPlotId = null;
    }

    const house = spawnHouseInstance({
      styleId,
      plot,
      scene,
      colliders,
      interactables,
      windowGlows,
      onStateChange: () => onHouseChange && onHouseChange(getHouseState()),
    });

    plot.occupied = true;
    plot.house = house;
    plot.emptyOutline.visible = false;
    plot.signMat.map = createSignTexture('MY HOUSE', {
      bg: '#059669', fg: '#ffffff', border: '#6ee7b7', sub: house.getState().styleName, subColor: '#d1fae5', fontSize: 46,
    });
    plot.signMat.needsUpdate = true;

    myHouse = house;
    myPlotId = plot.id;
    sound.playSpawnHouse();
    if (onHouseChange) onHouseChange(getHouseState());
    return house;
  }

  function removeHouse() {
    if (!myHouse) return;
    const oldPlot = plots.find((p) => p.id === myPlotId);
    myHouse.dispose();
    if (oldPlot) {
      oldPlot.occupied = false;
      oldPlot.house = null;
      oldPlot.emptyOutline.visible = true;
      oldPlot.signMat.map = createSignTexture('CLAIM PLOT', {
        bg: '#1d4ed8', fg: '#ffffff', border: '#93c5fd', sub: oldPlot.name, subColor: '#dbeafe', fontSize: 48,
      });
      oldPlot.signMat.needsUpdate = true;
    }
    myHouse = null;
    myPlotId = null;
    sound.playClick();
    if (onHouseChange) onHouseChange(null);
  }

  function getHouseTeleportPos() {
    if (!myPlotId) return null;
    const plot = plots.find((p) => p.id === myPlotId);
    if (!plot) return null;
    const front = new THREE.Vector3(0, 0.3, 11.4);
    front.applyAxisAngle(new THREE.Vector3(0, 1, 0), plot.rotY);
    return { x: plot.x + front.x, y: 0.3, z: plot.z + front.z, yaw: plot.rotY + Math.PI };
  }

  function getHouseDrivewayPos() {
    if (!myPlotId) return null;
    const plot = plots.find((p) => p.id === myPlotId);
    if (!plot) return null;
    const drive = new THREE.Vector3(0, 0.2, 13.8);
    drive.applyAxisAngle(new THREE.Vector3(0, 1, 0), plot.rotY);
    return { x: plot.x + drive.x, z: plot.z + drive.z, yaw: plot.rotY + Math.PI / 2 };
  }

  function getPlotTeleportPos(plotId) {
    const plot = plots.find((p) => p.id === plotId);
    if (!plot) return null;
    const front = new THREE.Vector3(0, 0.3, 11.2);
    front.applyAxisAngle(new THREE.Vector3(0, 1, 0), plot.rotY);
    return { x: plot.x + front.x, y: 0.3, z: plot.z + front.z, yaw: plot.rotY + Math.PI };
  }

  function getHouseState() {
    return myHouse ? myHouse.getState() : null;
  }

  function update(dt, elapsed) {
    // Gentle pulse on empty plot outlines
    const pulse = 0.16 + Math.sin(elapsed * 2.4) * 0.08;
    for (const p of plots) {
      if (!p.occupied) {
        p.emptyOutline.material.opacity = pulse;
      }
    }
    if (myHouse) myHouse.update(dt);
  }

  return {
    plots,
    spawnHouse,
    removeHouse,
    getMyHouse: () => myHouse,
    getHouseState,
    getHouseTeleportPos,
    getHouseDrivewayPos,
    getPlotTeleportPos,
    isPlayerNearOrInsideHouse: (pos) => {
      if (!myHouse) return false;
      return myHouse.isPlayerInside(pos);
    },
    update,
  };
}
