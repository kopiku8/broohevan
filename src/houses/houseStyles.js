import * as THREE from 'three';
import { getWoodFloorTexture } from '../engine/textures.js';
import { addWall, addWindow, createHingedDoor, commitColliders } from '../buildings/helpers.js';

export const HOUSE_STYLES = [
  {
    id: 'minimalist',
    name: 'Modern Minimalist',
    tagline: 'Clean flat roof, glass walls & warm timber accents',
    defaultColor: '#f1f5f9',
    accent: '#0f172a',
    previewGradient: 'linear-gradient(135deg, #e2e8f0 0%, #94a3b8 100%)',
  },
  {
    id: 'suburban',
    name: 'Cozy Suburban',
    tagline: 'Gabled roof, welcoming porch & classic warmth',
    defaultColor: '#f7ead9',
    accent: '#7c4d2f',
    previewGradient: 'linear-gradient(135deg, #fde68a 0%, #d97706 100%)',
  },
  {
    id: 'villa',
    name: 'Two-Story Villa',
    tagline: 'Spacious two floors, balcony & indoor staircase',
    defaultColor: '#e8eff4',
    accent: '#334155',
    previewGradient: 'linear-gradient(135deg, #bae6fd 0%, #2563eb 100%)',
  },
];

export const WALL_COLOR_SWATCHES = [
  { name: 'Alabaster', hex: '#f1f5f9' },
  { name: 'Warm Cream', hex: '#f7ead9' },
  { name: 'Sage', hex: '#cbe3d1' },
  { name: 'Sky Mist', hex: '#cfe5f7' },
  { name: 'Blush', hex: '#f5d7da' },
  { name: 'Terracotta', hex: '#e2b29d' },
  { name: 'Slate', hex: '#b6c2cf' },
  { name: 'Charcoal', hex: '#64748b' },
];

function addWorldFloor(group, colliders, groupName, minX, maxX, minZ, maxZ, localY, slope = null) {
  group.updateMatrixWorld(true);
  const p1 = new THREE.Vector3(minX, localY, minZ).applyMatrix4(group.matrixWorld);
  const p2 = new THREE.Vector3(maxX, localY, maxZ).applyMatrix4(group.matrixWorld);
  if (!slope) {
    colliders.addFloor(p1.x, p2.x, p1.z, p2.z, p1.y, { group: groupName });
  } else {
    // Transform local slope direction accurately for 0, ±90, 180 rotations
    const localVec = slope.axis === 'z' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    localVec.applyQuaternion(group.quaternion);
    const worldAxis = Math.abs(localVec.x) > Math.abs(localVec.z) ? 'x' : 'z';
    const worldDir = worldAxis === 'x' ? localVec.x : localVec.z;
    const minCoord = worldAxis === 'x' ? Math.min(p1.x, p2.x) : Math.min(p1.z, p2.z);
    const sStart = worldAxis === 'x' ? p1.x : p1.z;
    const flip = (worldDir > 0 && p1[worldAxis] > p2[worldAxis]) || (worldDir < 0 && sStart === minCoord);
    const y0 = flip ? slope.y1 : slope.y0;
    const y1 = flip ? slope.y0 : slope.y1;
    colliders.addFloor(p1.x, p2.x, p1.z, p2.z, Math.max(y0, y1), {
      group: groupName,
      slope: { axis: worldAxis, y0, y1 },
    });
  }
}

export function spawnHouseInstance(opts) {
  const { styleId, plot, scene, colliders, interactables, windowGlows, onStateChange } = opts;
  const groupName = `house_${plot.id}`;
  const group = new THREE.Group();
  group.position.set(plot.x, 0.08, plot.z);
  group.rotation.y = plot.rotY;
  const cList = [];
  const doors = [];
  const interiorLights = [];
  const bulbMats = [];

  const styleMeta = HOUSE_STYLES.find((s) => s.id === styleId) || HOUSE_STYLES[0];
  let wallColor = styleMeta.defaultColor;
  let lightsOn = true;

  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: styleMeta.accent, roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6644', roughness: 0.62 });
  const floorMat = new THREE.MeshStandardMaterial({ map: getWoodFloorTexture('#d5b18c', '#b9936d'), roughness: 0.58 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
  const bedMat = new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.8 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });

  const registerBulb = (x, y, z, intensity = 9, dist = 16) => {
    const fixture = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.1, 10),
      trimMat
    );
    fixture.position.set(x, y, z);
    group.add(fixture);
    const bMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: '#fef08a',
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), bMat);
    bulb.position.set(x, y - 0.12, z);
    group.add(bulb);
    bulbMats.push(bMat);
    const pt = new THREE.PointLight('#ffe7a8', intensity, dist, 1.5);
    pt.position.set(x, y - 0.4, z);
    group.add(pt);
    interiorLights.push(pt);
  };

  const addBasicFurniture = (baseY = 0.2) => {
    // Living Sofa & Coffee Table
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 1.1), sofaMat);
    sofa.position.set(-2.9, baseY + 0.36, -0.5);
    sofa.castShadow = true;
    group.add(sofa);
    cList.push({ mesh: sofa, tag: 'furniture' });

    const table = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.44, 0.95), woodMat);
    table.position.set(-2.9, baseY + 0.22, 1.2);
    table.castShadow = true;
    group.add(table);

    // Kitchen Counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.95, 0.9), whiteMat);
    counter.position.set(2.9, baseY + 0.47, -3.6);
    counter.castShadow = true;
    group.add(counter);
    cList.push({ mesh: counter, tag: 'furniture' });
    const top = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 1.0), trimMat);
    top.position.set(2.9, baseY + 0.98, -3.6);
    group.add(top);

    // Cozy rug
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 3.2),
      new THREE.MeshStandardMaterial({ color: '#e2d5c3', roughness: 0.95 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-2.9, baseY + 0.03, 0.6);
    group.add(rug);
  };

  const addBed = (x, baseY, z) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, 2.7), woodMat);
    frame.position.set(x, baseY + 0.2, z);
    frame.castShadow = true;
    group.add(frame);
    cList.push({ mesh: frame, tag: 'furniture' });
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.3, 2.55), whiteMat);
    mattress.position.set(x, baseY + 0.55, z);
    group.add(mattress);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 1.75), bedMat);
    blanket.position.set(x, baseY + 0.66, z + 0.35);
    group.add(blanket);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 0.5), whiteMat);
    pillow.position.set(x, baseY + 0.78, z - 0.85);
    group.add(pillow);
  };

  if (styleId === 'minimalist') {
    const W = 12, D = 10, H = 4.2;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.24, D), floorMat);
    floor.position.set(0, 0.08, -0.5);
    floor.receiveShadow = true;
    group.add(floor);
    addWorldFloor(group, colliders, groupName, -W / 2, W / 2, -D / 2 - 0.5, D / 2 - 0.5, 0.2);

    // Walls
    addWall(group, W, H, 0.32, 0, H / 2, -5.5, wallMat, cList);
    addWall(group, 0.32, H, D, -6, H / 2, -0.5, wallMat, cList);
    addWall(group, 0.32, H, D, 6, H / 2, -0.5, wallMat, cList);
    // Front wall with door (-1 to +1)
    addWall(group, 5, H, 0.32, -3.5, H / 2, 4.5, wallMat, cList);
    addWall(group, 5, H, 0.32, 3.5, H / 2, 4.5, wallMat, cList);
    addWall(group, 2, H - 2.8, 0.32, 0, 2.8 + (H - 2.8) / 2, 4.5, wallMat, cList);

    // Timber accent panel
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.8, H - 0.2, 0.18), woodMat);
    slat.position.set(3.2, H / 2, 4.68);
    group.add(slat);

    // Large modern glass windows
    addWindow(group, 3.4, 2.7, 0.18, -3.6, 1.9, 4.65, windowGlows);
    addWindow(group, 4.8, 2.6, 0.18, -6.12, 1.9, -0.5, windowGlows);

    // Sleek overhanging flat roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 0.45, D + 2.4), trimMat);
    roof.position.set(0, H + 0.22, -0.1);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    // Small front deck + pool accent on side
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 2.2), woodMat);
    deck.position.set(0, 0.06, 5.6);
    deck.receiveShadow = true;
    group.add(deck);

    const door = createHingedDoor(group, {
      hingeX: -0.95, hingeY: 1.56, hingeZ: 4.5, width: 1.9, height: 2.72, thickness: 0.12,
      color: '#1e293b', openAngle: Math.PI * 0.54, name: 'Front Door',
      interactables, groupName, colliderList: cList,
      onStateChange: () => onStateChange && onStateChange(),
    });
    doors.push(door);

    addBasicFurniture(0.2);
    addBed(3.6, 0.2, 0.8);
    registerBulb(-2.2, H - 0.05, 0);
    registerBulb(2.8, H - 0.05, -1.2);
  } else if (styleId === 'suburban') {
    const W = 12, D = 10, H = 4.0;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.26, D), floorMat);
    floor.position.set(0, 0.1, -0.8);
    floor.receiveShadow = true;
    group.add(floor);
    const porch = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 2.4), woodMat);
    porch.position.set(0, 0.08, 5.4);
    porch.receiveShadow = true;
    group.add(porch);
    addWorldFloor(group, colliders, groupName, -W / 2, W / 2, -D / 2 - 0.8, 6.6, 0.22);

    // Walls
    addWall(group, W, H, 0.34, 0, H / 2, -5.8, wallMat, cList);
    addWall(group, 0.34, H, D, -6, H / 2, -0.8, wallMat, cList);
    addWall(group, 0.34, H, D, 6, H / 2, -0.8, wallMat, cList);
    addWall(group, 5.0, H, 0.34, -3.5, H / 2, 4.2, wallMat, cList);
    addWall(group, 5.0, H, 0.34, 3.5, H / 2, 4.2, wallMat, cList);
    addWall(group, 2.0, H - 2.75, 0.34, 0, 2.75 + (H - 2.75) / 2, 4.2, wallMat, cList);

    addWindow(group, 2.6, 1.8, 0.2, -3.5, 2.0, 4.35, windowGlows);
    addWindow(group, 2.6, 1.8, 0.2, 3.5, 2.0, 4.35, windowGlows);

    // Porch pillars & awning
    for (const px of [-3.1, 3.1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), whiteMat);
      col.position.set(px, 1.65, 6.3);
      col.castShadow = true;
      group.add(col);
      cList.push({ mesh: col, tag: 'column' });
    }
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 2.8), trimMat);
    porchRoof.position.set(0, 3.35, 5.4);
    porchRoof.rotation.x = 0.14;
    porchRoof.castShadow = true;
    group.add(porchRoof);

    // Pitched Gabled Roof
    const roofGeo = new THREE.ConeGeometry(8.8, 3.1, 4);
    const roof = new THREE.Mesh(roofGeo, trimMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.12, 1.0, 0.94);
    roof.position.set(0, H + 1.5, -0.8);
    roof.castShadow = true;
    group.add(roof);

    // Cute chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.1), new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.85 }));
    chimney.position.set(3.8, H + 2.1, -3.2);
    chimney.castShadow = true;
    group.add(chimney);

    const door = createHingedDoor(group, {
      hingeX: -0.95, hingeY: 1.56, hingeZ: 4.2, width: 1.9, height: 2.68, thickness: 0.14,
      color: '#b45309', openAngle: Math.PI * 0.54, name: 'Front Door',
      interactables, groupName, colliderList: cList,
      onStateChange: () => onStateChange && onStateChange(),
    });
    doors.push(door);

    addBasicFurniture(0.22);
    addBed(3.6, 0.22, 0.8);
    registerBulb(-2.2, H - 0.08, -0.2);
    registerBulb(2.8, H - 0.08, -1.2);
    registerBulb(0, 3.25, 5.4, 5, 11);
  } else {
    // TWO-STORY VILLA
    const W = 13, D = 10.6, H1 = 3.8, H2 = 3.6;
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(W, 0.26, D), floorMat);
    f1.position.set(0, 0.09, -0.6);
    f1.receiveShadow = true;
    group.add(f1);
    addWorldFloor(group, colliders, groupName, -W / 2, W / 2, -D / 2 - 0.6, D / 2 - 0.6, 0.22);

    // Ground floor walls
    addWall(group, W, H1, 0.34, 0, H1 / 2, -5.9, wallMat, cList);
    addWall(group, 0.34, H1, D, -6.5, H1 / 2, -0.6, wallMat, cList);
    addWall(group, 0.34, H1, D, 6.5, H1 / 2, -0.6, wallMat, cList);
    addWall(group, 5.4, H1, 0.34, -3.8, H1 / 2, 4.7, wallMat, cList);
    addWall(group, 5.4, H1, 0.34, 3.8, H1 / 2, 4.7, wallMat, cList);
    addWall(group, 2.2, H1 - 2.8, 0.34, 0, 2.8 + (H1 - 2.8) / 2, 4.7, wallMat, cList);

    addWindow(group, 3.6, 2.3, 0.2, -3.9, 1.85, 4.86, windowGlows);
    addWindow(group, 3.6, 2.3, 0.2, 3.9, 1.85, 4.86, windowGlows);
    addWindow(group, 0.2, 2.1, 4.2, -6.66, 1.85, -0.6, windowGlows);
    addWindow(group, 0.2, 2.1, 4.2, 6.66, 1.85, -0.6, windowGlows);

    // Second Floor Slab (with opening along right side for staircase X: 3.4..6.2, Z: -4.2..1.6)
    const slabLeft = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.34, D), floorMat);
    slabLeft.position.set(-1.7, H1, -0.6);
    slabLeft.castShadow = true;
    slabLeft.receiveShadow = true;
    group.add(slabLeft);
    const slabBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 1.8), floorMat);
    slabBack.position.set(4.8, H1, -5.0);
    group.add(slabBack);
    const slabFront = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.34, 3.2), floorMat);
    slabFront.position.set(4.8, H1, 3.1);
    group.add(slabFront);

    addWorldFloor(group, colliders, groupName, -6.5, 3.1, -5.9, 4.7, H1 + 0.17);
    addWorldFloor(group, colliders, groupName, 3.1, 6.5, -5.9, -4.1, H1 + 0.17);
    addWorldFloor(group, colliders, groupName, 3.1, 6.5, 1.5, 4.7, H1 + 0.17);

    // Walkable sloped staircase along right wall (from Z=2.0, Y=0.22 up to Z=-4.0, Y=H1+0.17)
    const stairSteps = 10;
    for (let s = 0; s < stairSteps; s++) {
      const t = (s + 0.5) / stairSteps;
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 0.62), woodMat);
      step.position.set(4.8, 0.25 + t * (H1 - 0.1), 1.6 - t * 5.6);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    addWorldFloor(group, colliders, groupName, 3.3, 6.2, -4.2, 1.8, H1 + 0.17, {
      axis: 'z',
      y0: H1 + 0.17,
      y1: 0.22,
    });

    // Upper Floor Walls
    addWall(group, W, H2, 0.34, 0, H1 + H2 / 2, -5.9, wallMat, cList);
    addWall(group, 0.34, H2, D, -6.5, H1 + H2 / 2, -0.6, wallMat, cList);
    addWall(group, 0.34, H2, D, 6.5, H1 + H2 / 2, -0.6, wallMat, cList);
    // Upper front wall with balcony sliding door opening
    addWall(group, 4.6, H2, 0.34, -4.2, H1 + H2 / 2, 4.7, wallMat, cList);
    addWall(group, 4.6, H2, 0.34, 4.2, H1 + H2 / 2, 4.7, wallMat, cList);
    addWall(group, 3.8, H2 - 2.6, 0.34, 0, H1 + 2.6 + (H2 - 2.6) / 2, 4.7, wallMat, cList);
    addWindow(group, 3.4, 2.0, 0.2, -4.1, H1 + 1.8, 4.86, windowGlows);
    addWindow(group, 3.4, 2.0, 0.2, 4.1, H1 + 1.8, 4.86, windowGlows);
    addWindow(group, 0.2, 1.9, 4.2, -6.66, H1 + 1.8, -0.6, windowGlows);
    addWindow(group, 0.2, 1.9, 4.2, 6.66, H1 + 1.8, -0.6, windowGlows);
    addWindow(group, 3.6, 1.9, 0.2, -3.4, H1 + 1.8, -6.06, windowGlows);
    addWindow(group, 3.6, 1.9, 0.2, 3.4, H1 + 1.8, -6.06, windowGlows);

    // Front Balcony Deck + Glass Railing
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.28, 2.4), trimMat);
    balcony.position.set(0, H1, 5.9);
    balcony.castShadow = true;
    balcony.receiveShadow = true;
    group.add(balcony);
    addWorldFloor(group, colliders, groupName, -4.3, 4.3, 4.7, 7.1, H1 + 0.14);

    const railMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', transparent: true, opacity: 0.55, roughness: 0.1 });
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.0, 0.12), railMat);
    railFront.position.set(0, H1 + 0.65, 7.04);
    group.add(railFront);
    cList.push({ mesh: railFront, tag: 'railing' });

    // Villa Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 1.8, 0.48, D + 1.8), trimMat);
    roof.position.set(0, H1 + H2 + 0.24, -0.6);
    roof.castShadow = true;
    group.add(roof);

    // Ground & Balcony Doors
    const frontDoor = createHingedDoor(group, {
      hingeX: -1.05, hingeY: 1.58, hingeZ: 4.7, width: 2.1, height: 2.75, thickness: 0.14,
      color: '#1e293b', openAngle: Math.PI * 0.54, name: 'Villa Door',
      interactables, groupName, colliderList: cList,
      onStateChange: () => onStateChange && onStateChange(),
    });
    const balconyDoor = createHingedDoor(group, {
      hingeX: -1.05, hingeY: H1 + 1.48, hingeZ: 4.7, width: 2.1, height: 2.55, thickness: 0.12,
      isGlass: true, openAngle: Math.PI * 0.52, name: 'Balcony Door',
      interactables, groupName, colliderList: cList,
      onStateChange: () => onStateChange && onStateChange(),
    });
    doors.push(frontDoor, balconyDoor);

    addBasicFurniture(0.22);
    addBed(-3.6, H1 + 0.17, -2.2);
    registerBulb(-2.2, H1 - 0.15, 0);
    registerBulb(-2.2, H1 + H2 - 0.15, -1.0);
    registerBulb(2.8, H1 + H2 - 0.15, 1.5);
  }

  scene.add(group);
  commitColliders(group, cList, colliders, groupName);

  function setWallColor(hex) {
    wallColor = hex;
    wallMat.color.set(hex);
    if (onStateChange) onStateChange();
  }

  function setLightsOn(val) {
    lightsOn = !!val;
    for (const l of interiorLights) l.visible = lightsOn;
    for (const bm of bulbMats) bm.emissiveIntensity = lightsOn ? 1.25 : 0.05;
    if (onStateChange) onStateChange();
  }

  function setDoorsOpen(val) {
    let blocked = false;
    for (const d of doors) {
      if (!d.setOpen(val, false)) blocked = true;
    }
    return !blocked;
  }

  function setDoorsLocked(val) {
    for (const d of doors) d.setLocked(val, false);
  }

  function getState() {
    const anyOpen = doors.some((d) => d.state.isOpen);
    const anyLocked = doors.some((d) => d.state.isLocked);
    return {
      styleId,
      styleName: styleMeta.name,
      wallColor,
      lightsOn,
      doorsOpen: anyOpen,
      doorsLocked: anyLocked,
      plotId: plot.id,
      plotName: plot.name,
    };
  }

  function isPlayerInside(pos) {
    const local = new THREE.Vector3(pos.x, pos.y, pos.z);
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert();
    local.applyMatrix4(inv);
    return Math.abs(local.x) < 9.5 && local.z > -9.2 && local.z < 12.2;
  }

  function update(dt) {
    for (const d of doors) d.update(dt);
  }

  function dispose() {
    colliders.removeGroup(groupName);
    interactables.removeGroup(groupName);
    scene.remove(group);
  }

  return {
    group,
    doors,
    setWallColor,
    setLightsOn,
    setDoorsOpen,
    setDoorsLocked,
    getState,
    isPlayerInside,
    update,
    dispose,
  };
}
