import * as THREE from 'three';
import { sound } from '../engine/audio.js';
import { WORLD_BOUND } from '../engine/world.js';

export function createPlayerController({ camera, canvas, character, colliders, vehicleSystem }) {
  const pos = new THREE.Vector3(0, 0.14, 13.2);
  let velY = 0;
  let yaw = Math.PI; // facing North toward the fountain initially
  let grounded = true;
  let currentSpeed = 0;

  // Smooth orbit third-person camera state
  let camYaw = Math.PI; // behind character looking at fountain
  let camPitch = 0.34;
  let camDist = 11.5;
  let sensitivity = 1.0;

  let isDragging = false;
  let activePointers = new Map(); // pointerId -> { x, y }
  let orbitPointerId = null;
  let pinchDist = null;
  let dragDist = 0;
  let lastPtrX = 0;
  let lastPtrY = 0;

  const targetCamPos = new THREE.Vector3();
  const targetLookAt = new THREE.Vector3();
  const smoothLookAt = new THREE.Vector3(0, 2, 0);

  // Mouse/touch drag-to-orbit & scroll/pinch zoom (works cleanly alongside virtual joystick multi-touch)
  let onWorldClick = null;

  function getPinchDistance() {
    if (activePointers.size < 2) return null;
    const pts = Array.from(activePointers.values());
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    sound.unlock();
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      orbitPointerId = e.pointerId;
      isDragging = true;
      dragDist = 0;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    } else if (activePointers.size === 2) {
      pinchDist = getPinchDistance();
      isDragging = false;
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 2) {
      const dist = getPinchDistance();
      if (pinchDist !== null && dist !== null) {
        const delta = pinchDist - dist;
        camDist = THREE.MathUtils.clamp(camDist + delta * 0.045, 4.8, 26);
      }
      pinchDist = dist;
      return;
    }

    if (!isDragging || e.pointerId !== orbitPointerId) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    dragDist += Math.hypot(dx, dy);
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;

    const sensMult = e.pointerType === 'touch' ? 1.25 : 1.0;
    camYaw -= dx * 0.0055 * sensitivity * sensMult;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * 0.0045 * sensitivity * sensMult, 0.08, 1.18);
  });

  function endPointer(e) {
    if (!activePointers.has(e.pointerId)) return;
    const wasOrbit = isDragging && e.pointerId === orbitPointerId;
    activePointers.delete(e.pointerId);

    if (activePointers.size < 2) pinchDist = null;
    if (activePointers.size === 0) {
      isDragging = false;
      orbitPointerId = null;
      if (wasOrbit && dragDist < 9 && onWorldClick && e.target === canvas) {
        onWorldClick(e.clientX, e.clientY);
      }
    } else if (e.pointerId === orbitPointerId) {
      const [nextId, nextPt] = activePointers.entries().next().value;
      orbitPointerId = nextId;
      lastPtrX = nextPt.x;
      lastPtrY = nextPt.y;
      isDragging = true;
    }
  }

  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.012, 4.8, 26);
  }, { passive: false });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function teleport(x, y, z, newYaw = null) {
    if (vehicleSystem.isDriving()) vehicleSystem.exitVehicle();
    const gy = Math.max(y, colliders.getFloorHeight(x, z, y + 0.5, 0.8));
    pos.set(x, gy, z);
    velY = 0;
    grounded = true;
    if (newYaw !== null) {
      yaw = newYaw;
      camYaw = newYaw + Math.PI;
    }
    character.root.position.copy(pos);
    character.root.rotation.y = yaw;
  }

  function update(dt, elapsed, input, cameraPreviewMode = false) {
    if (cameraPreviewMode) {
      // Gentle scenic orbit around Town Square on the welcome landing screen
      const a = elapsed * 0.14;
      const px = Math.sin(a) * 32;
      const pz = Math.cos(a) * 32;
      camera.position.set(px, 16.5, pz);
      camera.lookAt(0, 2.5, 0);
      character.root.position.copy(pos);
      character.root.rotation.y = yaw;
      character.update(dt, elapsed, { speed: 0, running: false, grounded: true, seated: false });
      return;
    }

    const driving = vehicleSystem.isDriving();

    if (driving) {
      const driverPos = vehicleSystem.getDriverWorldPosition();
      if (driverPos) {
        pos.set(driverPos.x, driverPos.y, driverPos.z);
        yaw = driverPos.yaw;
        character.root.position.set(driverPos.x, driverPos.y, driverPos.z);
        character.root.rotation.y = driverPos.yaw;
        character.update(dt, elapsed, { speed: 0, running: false, grounded: true, seated: true });

        // Softly auto-align camera behind moving vehicle unless user is actively dragging
        const vState = vehicleSystem.getState();
        if (!isDragging && vState && Math.abs(vState.speedKmh) > 4) {
          const desiredYaw = driverPos.yaw + Math.PI;
          let diff = desiredYaw - camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          camYaw += diff * Math.min(1, dt * 2.8);
        }

        const driveDist = vState?.isScooter ? Math.max(camDist, 9) : Math.max(camDist, 12.5);
        targetLookAt.set(driverPos.x, driverPos.y + 1.5, driverPos.z);
        smoothLookAt.lerp(targetLookAt, Math.min(1, dt * 10));
        targetCamPos.set(
          smoothLookAt.x + Math.sin(camYaw) * Math.cos(camPitch) * driveDist,
          Math.max(1.6, smoothLookAt.y + Math.sin(camPitch) * driveDist),
          smoothLookAt.z + Math.cos(camYaw) * Math.cos(camPitch) * driveDist
        );
        camera.position.lerp(targetCamPos, Math.min(1, dt * 9));
        camera.lookAt(smoothLookAt);
      }
      return;
    }

    // Combine keyboard WASD/Arrows with mobile virtual joystick (analogX: right +, analogY: forward +)
    let moveForward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.analogY || 0);
    let moveRight = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.analogX || 0);
    const inputMag = Math.min(1, Math.hypot(moveForward, moveRight));
    const hasMove = inputMag > 0.08;

    // Camera-relative forward & right vectors projected on XZ plane
    const camFwdX = -Math.sin(camYaw);
    const camFwdZ = -Math.cos(camYaw);
    const camRightX = Math.cos(camYaw);
    const camRightZ = -Math.sin(camYaw);

    let dirX = camFwdX * moveForward + camRightX * moveRight;
    let dirZ = camFwdZ * moveForward + camRightZ * moveRight;
    const len = Math.hypot(dirX, dirZ);
    if (len > 0.001) {
      dirX /= len;
      dirZ /= len;
    }

    const running = !!((input.run || input.touchRun) && hasMove);
    const maxSpeed = running ? 11.4 : 6.6;
    const targetSpeed = hasMove ? maxSpeed * Math.max(0.35, inputMag) : 0;
    currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 12);

    let nx = pos.x + dirX * currentSpeed * dt;
    let nz = pos.z + dirZ * currentSpeed * dt;

    // Clamp to suburban fence boundary
    const bound = WORLD_BOUND - 2.2;
    nx = THREE.MathUtils.clamp(nx, -bound, bound);
    nz = THREE.MathUtils.clamp(nz, -bound, bound);

    // Resolve horizontal collision smoothly
    const resolved = colliders.resolveCircle(nx, pos.y, nz, 0.44, 1.75);
    pos.x = resolved.x;
    pos.z = resolved.z;

    // Jumping & Gravity
    const groundY = colliders.getFloorHeight(pos.x, pos.z, pos.y, 0.72);
    if ((input.jump || input.touchJump) && grounded) {
      velY = 9.4;
      grounded = false;
      sound.playJump();
    }

    velY -= 24.5 * dt;
    pos.y += velY * dt;

    if (pos.y <= groundY) {
      if (!grounded && velY < -6) sound.playLand();
      pos.y = groundY;
      velY = 0;
      grounded = true;
    } else if (pos.y - groundY < 0.25 && velY <= 0 && grounded) {
      // Stick smoothly going down ramps/stairs
      pos.y = groundY;
    }

    // Smooth character rotation facing movement direction
    if (hasMove) {
      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      yaw += diff * Math.min(1, dt * 12);
      if (grounded && currentSpeed > 2.2) sound.playStep(running);
    }

    character.root.position.copy(pos);
    character.root.rotation.y = yaw;
    character.update(dt, elapsed, {
      speed: currentSpeed,
      running,
      grounded,
      seated: false,
    });

    // Smooth third-person camera orbit
    targetLookAt.set(pos.x, pos.y + 1.85, pos.z);
    smoothLookAt.lerp(targetLookAt, Math.min(1, dt * 14));
    targetCamPos.set(
      smoothLookAt.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      Math.max(colliders.getFloorHeight(smoothLookAt.x, smoothLookAt.z, pos.y, 0.5) + 0.85, smoothLookAt.y + Math.sin(camPitch) * camDist),
      smoothLookAt.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    );
    camera.position.lerp(targetCamPos, Math.min(1, dt * 12));
    camera.lookAt(smoothLookAt);
  }

  return {
    pos,
    getYaw: () => yaw,
    getCamYaw: () => camYaw,
    setOnWorldClick: (fn) => { onWorldClick = fn; },
    setSensitivity: (val) => { sensitivity = val; },
    teleport,
    update,
  };
}
