import './style.css';
import * as THREE from 'three';
import { sound } from './engine/audio.js';
import { ColliderSystem } from './engine/colliders.js';
import { InteractableRegistry } from './engine/interactables.js';
import { createWorld } from './engine/world.js';
import { createAmbientNPCs } from './engine/npc.js';
import { buildBank } from './buildings/bank.js';
import { buildPoliceStation } from './buildings/police.js';
import { buildHospital } from './buildings/hospital.js';
import { buildSchool } from './buildings/school.js';
import { buildGrocery } from './buildings/grocery.js';
import { buildCafe } from './buildings/cafe.js';
import { createPlotManager } from './houses/plotManager.js';
import { createVehicleSystem } from './vehicles/vehicleSystem.js';
import { createCharacter, ROLE_PRESETS } from './player/character.js';
import { createPlayerController } from './player/controller.js';
import { createHUD } from './ui/hud.js';

const STORAGE_KEY = 'broohevan_profile_v1';

function loadProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    name: 'Qayla',
    role: 'Citizen',
    roleColor: '#2563eb',
    shirtColor: '#2563eb',
    hairColor: '#2d1b12',
    skinColor: '#f7d3b8',
  };
}

function saveProfile(p) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch {}
}

// --- Graphics Quality Auto-Detection (Low / Balanced / High) ---
const QUALITY_KEY = 'broohevan_quality_v1';
function detectDefaultQuality() {
  try {
    const saved = localStorage.getItem(QUALITY_KEY);
    if (saved === 'low' || saved === 'balanced' || saved === 'high') return saved;
  } catch {}
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (cores <= 4 || mem <= 4 || isTouch) return 'low';
  return 'balanced';
}
let currentQuality = detectDefaultQuality();

// --- Scene & Renderer ---
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: currentQuality !== 'low',
  powerPreference: 'default',
});
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

function applyRendererQuality(q) {
  currentQuality = q;
  try { localStorage.setItem(QUALITY_KEY, q); } catch {}
  const rawDpr = window.devicePixelRatio || 1;
  if (q === 'low') {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
  } else if (q === 'balanced') {
    renderer.setPixelRatio(Math.min(rawDpr, 1.25));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.needsUpdate = true;
  } else {
    renderer.setPixelRatio(Math.min(rawDpr, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.needsUpdate = true;
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
}
applyRendererQuality(currentQuality);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 380);

// --- Core Systems ---
const colliders = new ColliderSystem();
const interactables = new InteractableRegistry();
const animatedDoors = [];
const world = createWorld(scene, colliders);
const npcs = createAmbientNPCs(scene);

// --- Public Town Buildings ---
buildBank(scene, colliders, interactables, world.windowGlows, animatedDoors);
const police = buildPoliceStation(scene, colliders, interactables, world.windowGlows, animatedDoors);
buildHospital(scene, colliders, interactables, world.windowGlows, animatedDoors);
buildSchool(scene, colliders, interactables, world.windowGlows, animatedDoors);
buildGrocery(scene, colliders, interactables, world.windowGlows, animatedDoors);
buildCafe(scene, colliders, interactables, world.windowGlows, animatedDoors);

// --- Player Profile & Character ---
let profile = loadProfile();
const character = createCharacter(scene, profile);
let gameStarted = false;
let equippedItem = null; // null | 'phone' | 'keys' | 'flashlight' | 'coffee'
let isNight = false;
let autoCycle = false;

// --- Forward-declared HUD ref ---
let hud = null;

// --- Plot & House Spawning System ---
const plotManager = createPlotManager({
  scene,
  colliders,
  interactables,
  windowGlows: world.windowGlows,
  onRequestPlotSelect: (plot) => {
    hud.selectPlotForBuild(plot.id, plotManager.plots, plotManager.getHouseState()?.plotId || null);
  },
  onHouseChange: (state) => {
    hud.updateHouseUI(state, plotManager.plots);
  },
});

// --- Vehicle System ---
const vehicleSystem = createVehicleSystem({
  scene,
  colliders,
  interactables,
  onVehicleChange: (vState) => {
    hud.updateVehicleUI(vState);
  },
});

// --- Player Controller ---
const controller = createPlayerController({ camera, canvas, character, colliders, vehicleSystem });

// --- Keyboard Input ---
const input = { forward: false, backward: false, left: false, right: false, run: false, jump: false, brake: false };

function setKeyState(code, down) {
  if (code === 'KeyW' || code === 'ArrowUp') input.forward = down;
  if (code === 'KeyS' || code === 'ArrowDown') input.backward = down;
  if (code === 'KeyA' || code === 'ArrowLeft') input.left = down;
  if (code === 'KeyD' || code === 'ArrowRight') input.right = down;
  if (code === 'ShiftLeft' || code === 'ShiftRight') input.run = down;
  if (code === 'Space') {
    input.jump = down;
    input.brake = down;
  }
}

window.addEventListener('keydown', (e) => {
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (hud && hud.isTyping())) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  setKeyState(e.code, true);
  if (!gameStarted || e.repeat) return;

  if (e.code === 'KeyE') triggerInteract();
  if (e.code === 'KeyF') toggleEnterExitVehicle();
  if (e.code === 'KeyH' && vehicleSystem.hasVehicle()) {
    const on = vehicleSystem.toggleHeadlights();
    hud.toast(on ? 'Headlights On' : 'Headlights Off');
  }
  if (e.code === 'KeyB' && vehicleSystem.isDriving()) {
    vehicleSystem.honk();
  }
  if (e.code === 'Digit1') equipOrUseItem('phone');
  if (e.code === 'Digit2') equipOrUseItem('keys');
  if (e.code === 'Digit3') equipOrUseItem('flashlight');
  if (e.code === 'Digit4') equipOrUseItem('coffee');
});

window.addEventListener('keyup', (e) => {
  setKeyState(e.code, false);
});

// --- Raycasting for direct clicks on plots/doors/vault/vehicles (only checks interactables!) ---
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

controller.setOnWorldClick((clientX, clientY) => {
  if (!gameStarted) return;
  ndc.x = (clientX / window.innerWidth) * 2 - 1;
  ndc.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  const targets = [];
  for (let i = 0; i < interactables.items.length; i++) {
    const ms = interactables.items[i].meshes;
    if (ms) {
      for (let j = 0; j < ms.length; j++) targets.push(ms[j]);
    }
  }
  const hits = raycaster.intersectObjects(targets, true);
  for (let i = 0; i < Math.min(hits.length, 6); i++) {
    let obj = hits[i].object;
    while (obj) {
      if (obj.userData?.interactableId) {
        const entry = interactables.getById(obj.userData.interactableId);
        if (entry) {
          const pos = entry.getPosition();
          const dist = pos.distanceTo(controller.pos);
          // Allow clicking plots from slightly further away for convenience!
          const maxClickDist = entry.group.startsWith('plot_') ? 55 : 14;
          if (dist <= maxClickDist) {
            const res = entry.onInteract({ usingKeys: equippedItem === 'keys' });
            handleInteractResult(res);
          } else {
            hud.toast('Move closer to interact');
          }
          return;
        }
      }
      obj = obj.parent;
    }
  }
});

function handleInteractResult(res) {
  if (!res) return;
  if (res.action === 'locked') hud.toast('Locked');
  else if (res.action === 'unlocked') hud.toast('Unlocked');
  else if (res.action === 'denied') hud.toast('Door is locked! Equip Keys (2) to unlock.');
}

let nearestInteractable = null;

function triggerInteract() {
  if (!nearestInteractable) return;
  const res = nearestInteractable.onInteract({ usingKeys: equippedItem === 'keys' });
  handleInteractResult(res);
}

function toggleEnterExitVehicle() {
  if (!vehicleSystem.hasVehicle()) {
    hud.toast('Spawn a vehicle first');
    return;
  }
  if (vehicleSystem.isDriving()) {
    const exitPos = vehicleSystem.exitVehicle();
    if (exitPos) controller.teleport(exitPos.x, exitPos.y, exitPos.z);
    hud.toast('Exited vehicle');
  } else {
    const vPos = vehicleSystem.getState().position;
    if (vPos.distanceTo(controller.pos) > 7) {
      hud.toast('Walk closer to your vehicle');
      return;
    }
    vehicleSystem.enterVehicle();
    hud.toast('Driving — WASD, H Lights, Space Brake, F Exit');
  }
}

function equipOrUseItem(itemId) {
  if (equippedItem === itemId) {
    // Re-click active item triggers its fun action!
    useItem(itemId);
    return;
  }
  equippedItem = itemId;
  character.setEquippedItem(itemId);
  hud.updateEquippedUI(equippedItem);
  sound.playClick();
  if (itemId === 'phone') {
    hud.setPhoneOpen(true);
  } else {
    hud.setPhoneOpen(false);
    if (itemId === 'flashlight') {
      character.setFlashlightOn(true);
      hud.toast('Flashlight On (press 3 to toggle)');
    } else if (itemId === 'keys') {
      hud.toast('Keys equipped — press E on doors to Lock/Unlock');
    } else if (itemId === 'coffee') {
      hud.toast('Coffee equipped — click slot 4 to sip');
    }
  }
}

function useItem(itemId) {
  if (itemId === 'phone') {
    hud.setPhoneOpen(!hud.isPhoneOpen());
    sound.playClick();
  } else if (itemId === 'flashlight') {
    const next = !character.isFlashlightOn();
    character.setFlashlightOn(next);
    sound.playLight(next);
    hud.toast(next ? 'Flashlight On' : 'Flashlight Off');
  } else if (itemId === 'coffee') {
    character.triggerSip();
    sound.playSip();
    hud.toast('Sip! Fresh Bean & Bloom coffee');
  } else if (itemId === 'keys') {
    const house = plotManager.getMyHouse();
    if (!house) {
      hud.toast('Claim a house first, or use near Bank Vault');
      return;
    }
    const nextLock = !house.getState().doorsLocked;
    house.setDoorsLocked(nextLock);
    hud.toast(nextLock ? 'House Locked' : 'House Unlocked');
  }
}

function applyDayNightState(t) {
  const res = world.applyTimeOfDay(t);
  isNight = res.isNight;
  hud.updateTimeUI(res.timeOfDay, isNight);
}

function detectLocation(pos) {
  const { x, z } = pos;
  const myHouse = plotManager.getMyHouse();
  if (myHouse && myHouse.isPlayerInside(pos)) return myHouse.getState().styleName;
  if (Math.abs(x) <= 18 && Math.abs(z) <= 18) return 'Town Square';
  if (x >= -14 && x <= 14 && z >= -56 && z <= -38) return 'Central Bank';
  if (x >= -58 && x <= -36 && z >= -56 && z <= -38) return 'Police Station';
  if (x >= 36 && x <= 58 && z >= -56 && z <= -38) return 'Hospital';
  if (x >= -13 && x <= 13 && z >= 38 && z <= 56) return 'School';
  if (x >= -56 && x <= -38 && z >= -12 && z <= 12) return 'Grocery Store';
  if (x >= 38 && x <= 56 && z >= -10 && z <= 10) return 'Bean & Bloom Cafe';
  for (const p of plotManager.plots) {
    if (Math.abs(x - p.x) < 11 && Math.abs(z - p.z) < 10) return p.name;
  }
  return 'Broohevan Roads';
}

// --- Instantiate HUD ---
hud = createHUD(document.getElementById('ui-root'), {
  onClickSound: () => sound.playClick(),
  onStartGame: ({ name, role }) => {
    sound.unlock();
    sound.playClick();
    if (name) profile.name = name;
    if (role) {
      profile.role = role;
      const match = ROLE_PRESETS.find((r) => r.name.toLowerCase() === role.toLowerCase());
      if (match) profile.roleColor = match.color;
    }
    saveProfile(profile);
    character.setProfile(profile);
    hud.updateProfileDisplay(profile);
    hud.hideWelcome();
    gameStarted = true;
    hud.toast(`Welcome to Broohevan, ${profile.name}!`);
  },
  onOpenProfile: () => hud.openProfileModal(profile),
  onSaveProfile: (next) => {
    profile = { ...profile, ...next };
    saveProfile(profile);
    character.setProfile(profile);
    hud.updateProfileDisplay(profile);
    sound.playClick();
    hud.toast(`Profile updated: ${profile.name} (${profile.role})`);
  },
  onToggleDayNight: () => {
    autoCycle = false;
    document.getElementById('chk-auto-cycle').checked = false;
    const target = isNight ? 0.48 : 0.04;
    applyDayNightState(target);
    sound.playClick();
    hud.toast(isNight ? 'Night Mode' : 'Bright Daytime');
  },
  onAutoCycleChange: (val) => { autoCycle = val; },
  onTimeSlider: (val) => {
    autoCycle = false;
    document.getElementById('chk-auto-cycle').checked = false;
    applyDayNightState(val);
  },
  onSfxToggle: (val) => sound.setEnabled(val),
  onSensitivityChange: (val) => controller.setSensitivity(val),
  onTeleport: (x, y, z, yaw, label) => {
    controller.teleport(x, y, z, yaw);
    sound.playClick();
    if (label) hud.toast(`Teleported to ${label}`);
  },
  onSpawnHouse: (plotId, styleId) => {
    const h = plotManager.spawnHouse(plotId, styleId);
    if (h) {
      hud.updateHouseUI(h.getState(), plotManager.plots);
      hud.toast(`Built ${h.getState().styleName} on ${h.getState().plotName}!`);
    }
  },
  onHouseWallColor: (hex) => {
    const h = plotManager.getMyHouse();
    if (h) { h.setWallColor(hex); sound.playClick(); }
  },
  onToggleHouseDoors: () => {
    const h = plotManager.getMyHouse();
    if (!h) return;
    const nextOpen = !h.getState().doorsOpen;
    if (!h.setDoorsOpen(nextOpen)) hud.toast('Unlock your doors first');
  },
  onToggleHouseLock: () => {
    const h = plotManager.getMyHouse();
    if (!h) return hud.toast('Claim a house first');
    const next = !h.getState().doorsLocked;
    h.setDoorsLocked(next);
    hud.toast(next ? 'Doors Locked' : 'Doors Unlocked');
  },
  onToggleHouseLights: () => {
    const h = plotManager.getMyHouse();
    if (!h) return hud.toast('Claim a house first');
    const next = !h.getState().lightsOn;
    h.setLightsOn(next);
    sound.playLight(next);
  },
  onTeleportHome: () => {
    const tp = plotManager.getHouseTeleportPos();
    if (!tp) return hud.toast('Build a house on a plot first');
    controller.teleport(tp.x, tp.y, tp.z, tp.yaw);
    sound.playClick();
    hud.toast('Teleported to your house');
  },
  onTeleportPlot: (plotId) => {
    const tp = plotManager.getPlotTeleportPos(plotId);
    if (tp) {
      controller.teleport(tp.x, tp.y, tp.z, tp.yaw);
      sound.playClick();
      hud.toast(`Visited Lot #${plotId}`);
    }
  },
  onRemoveHouse: () => {
    plotManager.removeHouse();
    hud.toast('House removed');
  },
  onSpawnVehicle: (typeId, color) => {
    let spawnX;
    let spawnZ;
    let spawnYaw = controller.getYaw();
    if (plotManager.isPlayerNearOrInsideHouse(controller.pos)) {
      const drive = plotManager.getHouseDrivewayPos();
      if (drive) {
        spawnX = drive.x;
        spawnZ = drive.z;
        spawnYaw = drive.yaw;
      }
    }
    if (spawnX === undefined) {
      const dist = 4.6;
      const baseYaw = controller.getYaw();
      const offsets = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
      let picked = null;
      for (const off of offsets) {
        const candX = controller.pos.x + Math.sin(baseYaw + off) * dist;
        const candZ = controller.pos.z + Math.cos(baseYaw + off) * dist;
        const check = colliders.resolveCircle(candX, 0.1, candZ, 2.0, 1.9, ['bench']);
        if (!check.hit) {
          picked = { x: candX, z: candZ };
          break;
        }
      }
      if (picked) {
        spawnX = picked.x;
        spawnZ = picked.z;
      } else {
        const fallback = colliders.resolveCircle(
          controller.pos.x + Math.sin(baseYaw) * dist,
          0.1,
          controller.pos.z + Math.cos(baseYaw) * dist,
          2.2,
          1.9,
          ['bench']
        );
        spawnX = fallback.x;
        spawnZ = fallback.z;
      }
    }
    vehicleSystem.spawnVehicle(typeId, color, { x: spawnX, z: spawnZ }, spawnYaw);
    if (isNight) vehicleSystem.toggleHeadlights(true);
    hud.toast(`Spawned ${vehicleSystem.getState().name} — press F to drive`);
  },
  onVehicleColor: (hex) => vehicleSystem.setColor(hex),
  onToggleEnterVehicle: () => toggleEnterExitVehicle(),
  onToggleHeadlights: () => {
    if (!vehicleSystem.hasVehicle()) return;
    const on = vehicleSystem.toggleHeadlights();
    hud.toast(on ? 'Headlights On' : 'Headlights Off');
  },
  onHonk: () => vehicleSystem.honk(),
  onRemoveVehicle: () => {
    vehicleSystem.clearVehicle();
    hud.toast('Vehicle despawned');
  },
  onEquipOrUseItem: (id) => equipOrUseItem(id),
  onUseItem: (id) => {
    equippedItem = id;
    character.setEquippedItem(id);
    hud.updateEquippedUI(id);
    useItem(id);
  },
  onInteract: () => triggerInteract(),
  onTouchAnalog: (x, y) => {
    input.analogX = x;
    input.analogY = y;
  },
  onTouchJump: (down) => {
    input.touchJump = down;
  },
  onTouchBrake: (down) => {
    input.touchBrake = down;
  },
  onTouchRun: (active) => {
    input.touchRun = active;
  },
  onQualityChange: (q) => {
    applyRendererQuality(q);
    hud.setQualityDisplay(q);
    hud.toast(`Graphics: ${q.charAt(0).toUpperCase() + q.slice(1)}`);
  },
});

// Sync initial HUD state
hud.updateProfileDisplay(profile);
hud.updateHouseUI(null, plotManager.plots);
hud.updateVehicleUI(null);
hud.setQualityDisplay(currentQuality);
applyDayNightState(0.48);
renderer.shadowMap.needsUpdate = true;

// Handle responsive viewport resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main Animation Loop ---
let lastTime = performance.now();
let elapsed = 0;
let hudTick = 0;
let shadowTick = 0;
let lastMapKey = '';

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;

  if (autoCycle) {
    applyDayNightState(world.getTimeOfDay() + dt * 0.012);
  }

  world.update(dt, elapsed);
  npcs.update(dt);
  police.update(elapsed);
  plotManager.update(dt, elapsed);
  for (const d of animatedDoors) d.update(dt);
  vehicleSystem.update(dt, input);
  controller.update(dt, elapsed, input, !gameStarted);

  // Refresh shadow map periodically when enabled (instead of every single frame)
  if (renderer.shadowMap.enabled) {
    shadowTick += dt;
    const interval = currentQuality === 'high' ? 0.16 : 0.4;
    if (shadowTick >= interval) {
      shadowTick = 0;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  // Throttled HUD updates (even lighter on Low quality)
  hudTick += dt;
  const hudInterval = currentQuality === 'low' ? 0.18 : 0.09;
  if (gameStarted && hudTick >= hudInterval) {
    hudTick = 0;
    hud.setLocationText(detectLocation(controller.pos));
    hud.setHouseQuickbarVisible(plotManager.isPlayerNearOrInsideHouse(controller.pos));

    const vState = vehicleSystem.getState();
    if (vState && vState.isDriving) {
      hud.updateVehicleUI(vState);
      hud.setInteractPrompt(null);
      nearestInteractable = null;
    } else {
      nearestInteractable = interactables.findNearest(controller.pos);
      if (nearestInteractable) {
        hud.setInteractPrompt(nearestInteractable.getLabel({ usingKeys: equippedItem === 'keys' }));
      } else {
        hud.setInteractPrompt(null);
      }
    }

    const ownedId = plotManager.getHouseState()?.plotId || 0;
    const mapKey = `${Math.round(controller.pos.x)}_${Math.round(controller.pos.z)}_${Math.round(controller.getYaw() * 8)}_${ownedId}_${isNight ? 1 : 0}_${vState ? Math.round(vState.position.x) + '_' + Math.round(vState.position.z) : 'n'}`;
    if (mapKey !== lastMapKey) {
      lastMapKey = mapKey;
      hud.drawMinimap(
        controller.pos,
        controller.getYaw(),
        plotManager.plots,
        ownedId || null,
        vState,
        isNight
      );
    }
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
