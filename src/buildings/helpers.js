import * as THREE from 'three';
import { createSignTexture } from '../engine/textures.js';
import { sound } from '../engine/audio.js';

// Builds a solid box attached to group, optionally adding a world-space collider after group transforms are finalized.
export function addWall(parent, w, h, d, x, y, z, mat, colliderList, opts = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (opts.collide !== false && colliderList) {
    colliderList.push({ mesh, tag: opts.tag || 'wall' });
  }
  return mesh;
}

export function addWindow(parent, w, h, d, x, y, z, glowRegistry = null) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#fde68a',
    emissiveIntensity: 0.06,
    roughness: 0.12,
    metalness: 0.42,
    transparent: true,
    opacity: 0.8,
  });
  mat.userData = { baseEmissive: 0.06, nightBoost: 0.65 };
  if (glowRegistry) glowRegistry.push(mat);
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.25 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + (w < d ? 0 : 0.18), h + 0.18, d + (d < w ? 0 : 0.18)), frameMat);
  g.add(frame);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w + (w < d ? 0.04 : 0), h, d + (d < w ? 0.04 : 0)), mat);
  g.add(glass);
  parent.add(g);
  return g;
}

export function addSign(parent, text, w, h, x, y, z, rotY, opts = {}) {
  const tex = createSignTexture(text, opts);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: opts.emissive || '#ffffff',
    emissiveMap: tex,
    emissiveIntensity: opts.emissiveIntensity ?? 0.2,
    roughness: 0.45,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  parent.add(m);
  return m;
}

export function addCeilingLamp(parent, x, y, z, targetList = null) {
  const fixture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 })
  );
  fixture.position.set(x, y, z);
  parent.add(fixture);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fef08a',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), bulbMat);
  bulb.position.set(x, y - 0.14, z);
  parent.add(bulb);
  if (targetList) targetList.push(bulbMat);
  return bulbMat;
}

// Registers all queued meshes inside a building group as world-space AABB colliders
export function commitColliders(group, colliderList, colliders, groupName) {
  group.updateMatrixWorld(true);
  for (const item of colliderList) {
    const entry = colliders.addFromMesh(item.mesh, { tag: item.tag, group: groupName });
    if (item.onCreated) item.onCreated(entry);
  }
}

// Creates a hinged animated door with optional lock state and interactable registration
export function createHingedDoor(parent, opts) {
  const {
    hingeX, hingeY, hingeZ,
    width = 1.6, height = 2.9, thickness = 0.14,
    rotY = 0,
    openAngle = Math.PI * 0.52,
    color = '#7c4d2f',
    isGlass = false,
    isBarred = false,
    isVault = false,
    locked = false,
    lockable = true,
    name = 'Door',
    interactables,
    groupName = 'building',
    colliderList,
    onStateChange,
  } = opts;

  const pivot = new THREE.Group();
  pivot.position.set(hingeX, hingeY, hingeZ);
  pivot.rotation.y = rotY;
  parent.add(pivot);

  let doorMat;
  if (isVault) {
    doorMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.28, metalness: 0.88 });
  } else if (isGlass) {
    doorMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.62 });
  } else {
    doorMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  }

  let wheelMesh = null;
  const hitMeshes = [];

  if (isBarred) {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.35 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, thickness), frameMat);
    top.position.set(width / 2, height / 2 - 0.07, 0);
    const bot = top.clone();
    bot.position.y = -height / 2 + 0.07;
    pivot.add(top, bot);
    hitMeshes.push(top, bot);
    for (let i = 0; i < 6; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, height, 6), frameMat);
      bar.position.set((width / 6) * (i + 0.5), 0, 0);
      pivot.add(bar);
      hitMeshes.push(bar);
    }
  } else {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), doorMat);
    panel.position.set(width / 2, 0, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    pivot.add(panel);
    hitMeshes.push(panel);

    if (isVault) {
      // Heavy round vault trim & spinning wheel
      const rimMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.2 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(width * 0.32, 0.1, 8, 20), rimMat);
      ring.position.set(width / 2, 0, thickness / 2 + 0.07);
      pivot.add(ring);

      wheelMesh = new THREE.Group();
      wheelMesh.position.set(width / 2, 0, thickness / 2 + 0.16);
      const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 16), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.9, roughness: 0.18 }));
      wheelMesh.add(wheelRing);
      for (let i = 0; i < 4; i++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), rimMat);
        spoke.rotation.z = (i * Math.PI) / 4;
        wheelMesh.add(spoke);
      }
      pivot.add(wheelMesh);
    } else {
      // Handle + lock indicator dot
      const handleMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.85, roughness: 0.25 });
      const handle = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), handleMat);
      handle.position.set(width - 0.24, -0.05, thickness / 2 + 0.09);
      const handleBack = handle.clone();
      handleBack.position.z = -(thickness / 2 + 0.09);
      pivot.add(handle, handleBack);
    }
  }

  // Lock status LED badge
  const statusMat = new THREE.MeshBasicMaterial({ color: locked ? '#ef4444' : '#22c55e' });
  const statusDot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), statusMat);
  statusDot.position.set(width - 0.24, 0.28, thickness / 2 + 0.08);
  const statusDotBack = statusDot.clone();
  statusDotBack.position.z = -(thickness / 2 + 0.08);
  if (lockable) pivot.add(statusDot, statusDotBack);

  const state = {
    name,
    isOpen: false,
    isLocked: locked,
    lockable,
    currentAngle: 0,
    collider: null,
    wheelSpin: 0,
  };

  // Collider proxy box covering the closed doorway
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness + 0.08));
  proxy.position.set(width / 2, 0, 0);
  proxy.visible = false;
  pivot.add(proxy);

  colliderList.push({
    mesh: proxy,
    tag: 'door',
    onCreated: (entry) => {
      state.collider = entry;
      entry.active = !state.isOpen;
    },
  });

  function setOpen(val, silent = false) {
    if (val && state.isLocked) {
      if (!silent) sound.playDenied();
      return false;
    }
    state.isOpen = !!val;
    if (state.collider) state.collider.active = !state.isOpen;
    if (isVault) {
      state.wheelSpin = val ? Math.PI * 1.5 : 0;
      if (!silent) sound.playVault(val);
    } else if (!silent) {
      sound.playDoor(val);
    }
    if (onStateChange) onStateChange(state);
    return true;
  }

  function setLocked(val, silent = false) {
    if (!lockable) return;
    state.isLocked = !!val;
    if (state.isLocked && state.isOpen) {
      setOpen(false, true);
    }
    statusMat.color.set(state.isLocked ? '#ef4444' : '#22c55e');
    if (!silent) sound.playLock(state.isLocked);
    if (onStateChange) onStateChange(state);
  }

  function toggle(ctx) {
    // If player is holding House Keys and uses interact on a lockable door, or right/shift-click
    if (ctx?.usingKeys && lockable) {
      setLocked(!state.isLocked);
      return { action: state.isLocked ? 'locked' : 'unlocked' };
    }
    if (state.isLocked) {
      sound.playDenied();
      return { action: 'denied' };
    }
    setOpen(!state.isOpen);
    return { action: state.isOpen ? 'opened' : 'closed' };
  }

  const worldPos = new THREE.Vector3();
  const interactable = interactables.add({
    meshes: [pivot],
    radius: isVault ? 4.2 : 3.6,
    group: groupName,
    priority: isVault ? 1.5 : 1.2,
    getPosition: () => {
      pivot.updateWorldMatrix(true, false);
      worldPos.set(width / 2, 0, 0).applyMatrix4(pivot.matrixWorld);
      return worldPos;
    },
    getLabel: (ctx) => {
      if (ctx?.usingKeys && lockable) {
        return state.isLocked ? `[E] Unlock ${name}` : `[E] Lock ${name}`;
      }
      if (state.isLocked) return `${name} (Locked — use Keys)`;
      return state.isOpen ? `[E] Close ${name}` : `[E] Open ${name}`;
    },
    onInteract: (ctx) => toggle(ctx),
  });

  function update(dt) {
    const target = state.isOpen ? openAngle : 0;
    state.currentAngle += (target - state.currentAngle) * Math.min(1, dt * 6.5);
    pivot.rotation.y = rotY + state.currentAngle;
    if (wheelMesh) {
      wheelMesh.rotation.z += (state.wheelSpin - wheelMesh.rotation.z) * Math.min(1, dt * 5.0);
    }
  }

  return { pivot, state, setOpen, setLocked, toggle, update, interactable };
}
