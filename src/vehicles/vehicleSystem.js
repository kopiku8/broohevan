import * as THREE from 'three';
import { buildVehicleModel, VEHICLE_DEFS } from './vehicleModels.js';
import { sound } from '../engine/audio.js';
import { WORLD_BOUND } from '../engine/world.js';

export function createVehicleSystem({ scene, colliders, interactables, onVehicleChange }) {
  let active = null; // { model, typeId, color, pos, yaw, speed, steer, headlightsOn, braking }
  let isDriving = false;

  const vehicleInteractable = { entry: null };

  function clearVehicle() {
    if (isDriving) exitVehicle();
    if (active) {
      interactables.removeGroup('player_vehicle');
      scene.remove(active.model.root);
      active = null;
      if (onVehicleChange) onVehicleChange(null);
    }
  }

  function spawnVehicle(typeId, colorHex, spawnPos, spawnYaw) {
    clearVehicle();
    const model = buildVehicleModel(typeId, colorHex);
    const groundY = colliders.getFloorHeight(spawnPos.x, spawnPos.z, 0.2, 0.5);
    model.root.position.set(spawnPos.x, groundY, spawnPos.z);
    model.root.rotation.y = spawnYaw;
    scene.add(model.root);

    active = {
      model,
      typeId,
      color: colorHex || model.def.defaultColor,
      speed: 0,
      steer: 0,
      headlightsOn: false,
      braking: false,
    };

    const wp = new THREE.Vector3();
    vehicleInteractable.entry = interactables.add({
      meshes: [model.root],
      radius: model.def.isScooter ? 3.2 : 4.1,
      group: 'player_vehicle',
      priority: 1.4,
      getPosition: () => {
        wp.copy(model.root.position);
        return wp;
      },
      getLabel: () => (isDriving ? `[F] Exit ${model.def.name}` : `[F] Drive ${model.def.name}`),
      onInteract: () => {
        if (isDriving) exitVehicle();
        else enterVehicle();
      },
    });

    sound.playClick();
    if (onVehicleChange) onVehicleChange(getState());
    return active;
  }

  function enterVehicle() {
    if (!active || isDriving) return false;
    isDriving = true;
    sound.playDoor(true);
    if (onVehicleChange) onVehicleChange(getState());
    return true;
  }

  function exitVehicle() {
    if (!isDriving || !active) return null;
    isDriving = false;
    active.speed *= 0.2;
    sound.stopEngine();
    sound.playDoor(false);
    // Calculate safe side exit position next to vehicle
    const sideOffset = new THREE.Vector3(- (active.model.def.isScooter ? 1.15 : 2.15), 0.2, 0);
    sideOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), active.model.root.rotation.y);
    const ex = active.model.root.position.x + sideOffset.x;
    const ez = active.model.root.position.z + sideOffset.z;
    const res = colliders.resolveCircle(ex, 0.1, ez, 0.48, 1.7);
    if (onVehicleChange) onVehicleChange(getState());
    return { x: res.x, y: colliders.getFloorHeight(res.x, res.z, 0.2, 0.5), z: res.z };
  }

  function toggleHeadlights(forceVal = null) {
    if (!active) return false;
    active.headlightsOn = forceVal !== null ? !!forceVal : !active.headlightsOn;
    active.model.setHeadlights(active.headlightsOn);
    sound.playLight(active.headlightsOn);
    if (onVehicleChange) onVehicleChange(getState());
    return active.headlightsOn;
  }

  function setColor(hex) {
    if (!active) return;
    active.color = hex;
    active.model.setColor(hex);
  }

  function honk() {
    if (!active) return;
    sound.playHorn();
  }

  function update(dt, input) {
    if (!active) return;
    const def = active.model.def;
    const root = active.model.root;

    let throttle = 0;
    let steerInput = 0;
    let braking = false;

    if (isDriving) {
      if (input.forward) throttle += 1;
      if (input.backward) throttle -= 1;
      if (input.left) steerInput += 1;
      if (input.right) steerInput -= 1;
      if (input.analogY) throttle += input.analogY;
      if (input.analogX) steerInput -= input.analogX;
      throttle = THREE.MathUtils.clamp(throttle, -1, 1);
      steerInput = THREE.MathUtils.clamp(steerInput, -1, 1);
      braking = !!(input.brake || input.touchBrake);
    }

    // Smooth steering angle
    active.steer += (steerInput * 0.52 - active.steer) * Math.min(1, dt * 9);

    // Acceleration, reversing & braking
    if (braking) {
      const sign = Math.sign(active.speed);
      active.speed -= sign * def.brakeForce * dt;
      if (Math.sign(active.speed) !== sign) active.speed = 0;
    } else if (throttle > 0.08) {
      active.speed += def.accel * throttle * dt;
    } else if (throttle < -0.08) {
      if (active.speed > 1.0) {
        active.speed -= def.brakeForce * 0.9 * Math.abs(throttle) * dt;
        braking = true;
      } else {
        active.speed += def.accel * 0.65 * throttle * dt;
      }
    } else {
      // Natural rolling friction
      const drag = Math.pow(0.24, dt);
      active.speed *= drag;
      if (Math.abs(active.speed) < 0.08) active.speed = 0;
    }

    active.speed = THREE.MathUtils.clamp(active.speed, -def.maxSpeed * 0.45, def.maxSpeed);
    active.braking = braking;
    active.model.setBraking(braking);

    // Turning scales cleanly with forward/reverse speed
    if (Math.abs(active.speed) > 0.25) {
      const speedFactor = THREE.MathUtils.clamp(Math.abs(active.speed) / 8, 0.28, 1.0);
      const dir = active.speed >= 0 ? 1 : -1;
      root.rotation.y += steerInput * def.turnRate * speedFactor * dir * dt;
    }

    // Move along forward vector (+Z local)
    const fwdX = Math.sin(root.rotation.y);
    const fwdZ = Math.cos(root.rotation.y);
    let nx = root.position.x + fwdX * active.speed * dt;
    let nz = root.position.z + fwdZ * active.speed * dt;

    // World bounds clamp
    const bound = WORLD_BOUND - 4;
    if (nx < -bound || nx > bound) { nx = THREE.MathUtils.clamp(nx, -bound, bound); active.speed *= 0.2; }
    if (nz < -bound || nz > bound) { nz = THREE.MathUtils.clamp(nz, -bound, bound); active.speed *= 0.2; }

    // Collide against buildings/trees/fences
    const col = colliders.resolveCircle(nx, root.position.y, nz, def.radius, 2.0, ['bench']);
    if (col.hit && Math.abs(active.speed) > 2) {
      active.speed *= -0.25;
    }
    root.position.x = col.x;
    root.position.z = col.z;
    root.position.y = colliders.getFloorHeight(col.x, col.z, 0.2, 0.5);

    // Spin wheels & pivot front wheels / scooter handlebars
    const spinDelta = (active.speed * dt) / (def.isScooter ? 0.28 : 0.4);
    for (const w of active.model.wheels) w.rotation.x += spinDelta;
    for (const fp of active.model.frontPivots) fp.rotation.y = active.steer;
    if (active.model.handlebarPivot) active.model.handlebarPivot.rotation.y = active.steer * 0.85;

    // Engine hum audio while driving
    if (isDriving) {
      sound.updateEngine(active.speed / def.maxSpeed, def.isScooter);
    }
  }

  function getState() {
    if (!active) return null;
    return {
      typeId: active.typeId,
      name: active.model.def.name,
      color: active.color,
      isDriving,
      speedKmh: Math.round(Math.abs(active.speed) * 3.4),
      headlightsOn: active.headlightsOn,
      braking: active.braking,
      position: active.model.root.position.clone(),
      yaw: active.model.root.rotation.y,
      isScooter: active.model.def.isScooter,
    };
  }

  function getDriverWorldPosition() {
    if (!active) return null;
    const off = active.model.def.driverOffset;
    const v = new THREE.Vector3(off.x, off.y, off.z);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), active.model.root.rotation.y);
    return {
      x: active.model.root.position.x + v.x,
      y: active.model.root.position.y + v.y,
      z: active.model.root.position.z + v.z,
      yaw: active.model.root.rotation.y,
    };
  }

  return {
    defs: VEHICLE_DEFS,
    spawnVehicle,
    clearVehicle,
    enterVehicle,
    exitVehicle,
    toggleHeadlights,
    setColor,
    honk,
    update,
    isDriving: () => isDriving,
    hasVehicle: () => !!active,
    getState,
    getDriverWorldPosition,
    getRoot: () => (active ? active.model.root : null),
  };
}
