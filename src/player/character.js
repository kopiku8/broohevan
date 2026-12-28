import * as THREE from 'three';
import { createNametagTexture } from '../engine/textures.js';

export const ROLE_PRESETS = [
  { name: 'Citizen', color: '#2563eb' },
  { name: 'Police', color: '#1d4ed8' },
  { name: 'Doctor', color: '#0d9488' },
  { name: 'Banker', color: '#b45309' },
  { name: 'Teacher', color: '#7c3aed' },
  { name: 'Barista', color: '#9a3412' },
  { name: 'Shopkeeper', color: '#16a34a' },
  { name: 'Student', color: '#db2777' },
  { name: 'Mayor', color: '#475569' },
];

export const SHIRT_COLORS = ['#2563eb', '#ef4444', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#1e293b', '#f8fafc'];
export const HAIR_COLORS = ['#2d1b12', '#5c3a21', '#111827', '#b45309', '#d4a373', '#991b1b', '#64748b'];
export const SKIN_COLORS = ['#f7d3b8', '#eac09e', '#d89d6f', '#b87a4e', '#8d5524'];

export function createCharacter(scene, initialProfile) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({ color: initialProfile.skinColor || '#f7d3b8', roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: initialProfile.shirtColor || '#2563eb', roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.76 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.55 });
  const hairMat = new THREE.MeshStandardMaterial({ color: initialProfile.hairColor || '#2d1b12', roughness: 0.78 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.82, 0.4), shirtMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  body.add(torso);

  // Cute Backpack accent
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.16), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.7 }));
  pack.position.set(0, 1.18, -0.26);
  pack.castShadow = true;
  body.add(pack);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.54), skinMat);
  head.position.y = 1.86;
  head.castShadow = true;
  body.add(head);

  // Hair cap + bangs
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.6), hairMat);
  hairTop.position.set(0, 2.1, -0.02);
  hairTop.castShadow = true;
  body.add(hairTop);
  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.18), hairMat);
  hairBack.position.set(0, 1.9, -0.23);
  body.add(hairBack);

  // Eyes + cheerful smile
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.04), eyeMat);
  eyeL.position.set(-0.12, 1.86, 0.27);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.12;
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: '#7c2d12' }));
  smile.position.set(0, 1.72, 0.27);
  body.add(eyeL, eyeR, smile);

  const makeLimb = (w, h, d, mat, ox, oy, withShoe = false) => {
    const pivot = new THREE.Group();
    pivot.position.set(ox, oy, 0);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = -h / 2;
    mesh.castShadow = true;
    pivot.add(mesh);
    if (withShoe) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.16, d + 0.14), shoeMat);
      shoe.position.set(0, -h + 0.06, 0.06);
      shoe.castShadow = true;
      pivot.add(shoe);
    }
    body.add(pivot);
    return pivot;
  };

  const armL = makeLimb(0.24, 0.72, 0.24, shirtMat, -0.5, 1.48);
  const armR = makeLimb(0.24, 0.72, 0.24, shirtMat, 0.5, 1.48);
  // Hand nubs
  const handL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), skinMat);
  handL.position.y = -0.68;
  armL.add(handL);
  const handR = handL.clone();
  armR.add(handR);

  const legL = makeLimb(0.28, 0.76, 0.28, pantsMat, -0.19, 0.76, true);
  const legR = makeLimb(0.28, 0.76, 0.28, pantsMat, 0.19, 0.76, true);

  // Soft contact shadow blob underneath character
  const blobShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 16),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false })
  );
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.04;
  root.add(blobShadow);

  // --- Held Roleplay Items (attached to Right Hand) ---
  const itemAnchor = new THREE.Group();
  itemAnchor.position.set(0, -0.7, 0.16);
  armR.add(itemAnchor);

  // 1. Phone
  const phoneMesh = new THREE.Group();
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.04), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.3, metalness: 0.6 }));
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.28), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  phoneScreen.position.z = 0.022;
  phoneMesh.add(phoneBody, phoneScreen);
  phoneMesh.rotation.x = -0.4;
  phoneMesh.visible = false;
  itemAnchor.add(phoneMesh);

  // 2. House Keys
  const keysMesh = new THREE.Group();
  const fob = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.25 }));
  fob.rotation.x = Math.PI / 2;
  const keyBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.02), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 }));
  keyBlade.position.set(0.06, -0.1, 0);
  const keyBlade2 = keyBlade.clone();
  keyBlade2.position.set(-0.05, -0.08, 0);
  keyBlade2.rotation.z = 0.3;
  keysMesh.add(fob, keyBlade, keyBlade2);
  keysMesh.visible = false;
  itemAnchor.add(keysMesh);

  // 3. Flashlight with REAL 3D SpotLight beam!
  const flashMesh = new THREE.Group();
  const flashTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.38, 10), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 }));
  flashTube.rotation.x = Math.PI / 2;
  const flashLensMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 0.2 });
  const flashLens = new THREE.Mesh(new THREE.CircleGeometry(0.062, 10), flashLensMat);
  flashLens.position.z = 0.195;
  flashMesh.add(flashTube, flashLens);

  const flashLight = new THREE.SpotLight('#fff9d6', 0, 30, Math.PI * 0.2, 0.42, 1.2);
  flashLight.position.set(0, 0, 0.22);
  const flashTarget = new THREE.Object3D();
  flashTarget.position.set(0, -0.4, 14);
  flashMesh.add(flashTarget);
  flashLight.target = flashTarget;
  flashMesh.add(flashLight);
  flashMesh.visible = false;
  itemAnchor.add(flashMesh);

  // 4. Coffee Cup with cute steam puff
  const coffeeMesh = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.24, 10), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.6 }));
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.1, 10), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 }));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.095, 0.04, 10), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  lid.position.y = 0.13;
  coffeeMesh.add(cup, sleeve, lid);

  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 });
  const steams = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), steamMat);
    p.position.set(0, 0.2 + i * 0.12, 0);
    coffeeMesh.add(p);
    steams.push(p);
  }
  coffeeMesh.visible = false;
  itemAnchor.add(coffeeMesh);

  // --- Overhead 3D Nametag Sprite ---
  let tagTexture = createNametagTexture(initialProfile.name, initialProfile.role, initialProfile.roleColor || '#2563eb');
  const tagMat = new THREE.SpriteMaterial({ map: tagTexture, transparent: true, depthTest: true });
  const tagSprite = new THREE.Sprite(tagMat);
  tagSprite.scale.set(2.8, 0.88, 1);
  tagSprite.position.set(0, 2.75, 0);
  root.add(tagSprite);

  let animPhase = 0;
  let equippedItem = null; // null | 'phone' | 'keys' | 'flashlight' | 'coffee'
  let flashlightOn = false;
  let sipTimer = 0;

  function setProfile(profile) {
    if (profile.shirtColor) shirtMat.color.set(profile.shirtColor);
    if (profile.hairColor) hairMat.color.set(profile.hairColor);
    if (profile.skinColor) skinMat.color.set(profile.skinColor);
    if (tagTexture) tagTexture.dispose();
    tagTexture = createNametagTexture(profile.name, profile.role, profile.roleColor || '#2563eb');
    tagMat.map = tagTexture;
    tagMat.needsUpdate = true;
  }

  function setEquippedItem(itemId) {
    equippedItem = itemId || null;
    phoneMesh.visible = equippedItem === 'phone';
    keysMesh.visible = equippedItem === 'keys';
    flashMesh.visible = equippedItem === 'flashlight';
    coffeeMesh.visible = equippedItem === 'coffee';
    if (equippedItem !== 'flashlight') {
      flashLight.intensity = 0;
      flashLensMat.emissiveIntensity = 0.2;
    } else if (flashlightOn) {
      flashLight.intensity = 24;
      flashLensMat.emissiveIntensity = 2.5;
    }
  }

  function setFlashlightOn(val) {
    flashlightOn = !!val;
    const showBeam = flashlightOn && equippedItem === 'flashlight';
    flashLight.intensity = showBeam ? 24 : 0;
    flashLensMat.emissiveIntensity = showBeam ? 2.5 : 0.2;
  }

  function triggerSip() {
    sipTimer = 0.9;
  }

  function update(dt, elapsed, motion) {
    // motion: { speed, running, grounded, seated }
    if (sipTimer > 0) sipTimer = Math.max(0, sipTimer - dt);

    if (motion.seated) {
      // Seated neatly inside vehicle
      body.position.y = -0.35;
      legL.rotation.x = -1.35;
      legR.rotation.x = -1.35;
      armL.rotation.x = -0.75;
      armR.rotation.x = -0.75;
      body.rotation.x = 0;
      blobShadow.visible = false;
      tagSprite.position.y = 2.55;
      return;
    }

    blobShadow.visible = true;
    tagSprite.position.y = 2.75;

    const moving = motion.speed > 0.35;
    if (!motion.grounded) {
      // Crisp airborne jump pose
      body.position.y = 0;
      body.rotation.x = 0.08;
      armL.rotation.x = -0.6;
      armR.rotation.x = equippedItem ? -1.1 : -0.6;
      legL.rotation.x = 0.45;
      legR.rotation.x = -0.45;
    } else if (moving) {
      const rate = motion.running ? 12.5 : 8.2;
      animPhase += dt * rate;
      const amp = motion.running ? 0.78 : 0.5;
      const swing = Math.sin(animPhase) * amp;
      legL.rotation.x = swing;
      legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.9;
      if (equippedItem) {
        armR.rotation.x = equippedItem === 'flashlight' ? -1.4 : -1.05;
      } else {
        armR.rotation.x = swing * 0.9;
      }
      body.position.y = Math.abs(Math.sin(animPhase)) * (motion.running ? 0.1 : 0.05);
      body.rotation.x = motion.running ? 0.12 : 0.04;
    } else {
      // Gentle idle breathing
      animPhase += dt * 2.2;
      const breath = Math.sin(animPhase) * 0.025;
      body.position.y = breath;
      body.rotation.x = 0;
      legL.rotation.x *= Math.pow(0.01, dt);
      legR.rotation.x *= Math.pow(0.01, dt);
      armL.rotation.x = Math.sin(animPhase * 0.8) * 0.05;
      if (equippedItem === 'flashlight') {
        armR.rotation.x = -1.42;
      } else if (equippedItem === 'phone') {
        armR.rotation.x = -1.18;
      } else if (equippedItem === 'coffee') {
        armR.rotation.x = sipTimer > 0 ? -1.95 : -1.05;
      } else if (equippedItem === 'keys') {
        armR.rotation.x = -1.1;
      } else {
        armR.rotation.x = -Math.sin(animPhase * 0.8) * 0.05;
      }
    }

    // Coffee steam particles
    if (coffeeMesh.visible) {
      steams.forEach((p, i) => {
        const t = (elapsed * 1.1 + i * 0.33) % 1;
        p.position.y = 0.2 + t * 0.42;
        p.position.x = Math.sin(elapsed * 3 + i) * 0.04;
        p.scale.setScalar(0.6 + t * 0.9);
      });
    }
  }

  scene.add(root);

  return {
    root,
    setProfile,
    setEquippedItem,
    setFlashlightOn,
    isFlashlightOn: () => flashlightOn,
    triggerSip,
    update,
  };
}
