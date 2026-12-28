import * as THREE from 'three';

export const VEHICLE_DEFS = [
  {
    id: 'sedan',
    name: 'Sedan',
    tagline: 'Comfortable everyday town cruiser',
    maxSpeed: 22,
    accel: 16,
    turnRate: 2.3,
    brakeForce: 28,
    radius: 1.5,
    driverOffset: { x: 0, y: 0.9, z: 0.1 },
    defaultColor: '#3b82f6',
    isScooter: false,
  },
  {
    id: 'sports',
    name: 'Sports Car',
    tagline: 'Fast coupe with spoiler & racing stripe',
    maxSpeed: 34,
    accel: 26,
    turnRate: 2.75,
    brakeForce: 38,
    radius: 1.55,
    driverOffset: { x: 0, y: 0.72, z: 0.05 },
    defaultColor: '#ef4444',
    isScooter: false,
  },
  {
    id: 'scooter',
    name: 'Scooter',
    tagline: 'Nimble electric ride for quick errands',
    maxSpeed: 18,
    accel: 20,
    turnRate: 3.3,
    brakeForce: 26,
    radius: 0.75,
    driverOffset: { x: 0, y: 0.85, z: -0.15 },
    defaultColor: '#14b8a6',
    isScooter: true,
  },
];

export const VEHICLE_COLORS = [
  { name: 'Cobalt', hex: '#3b82f6' },
  { name: 'Crimson', hex: '#ef4444' },
  { name: 'Mint', hex: '#14b8a6' },
  { name: 'Sunflower', hex: '#f59e0b' },
  { name: 'Pearl', hex: '#f1f5f9' },
  { name: 'Midnight', hex: '#1e293b' },
  { name: 'Coral', hex: '#fb7185' },
  { name: 'Emerald', hex: '#10b981' },
];

export function buildVehicleModel(typeId, colorHex) {
  const def = VEHICLE_DEFS.find((v) => v.id === typeId) || VEHICLE_DEFS[0];
  const root = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex || def.defaultColor, roughness: 0.32, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 0.15, roughness: 0.15 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.25, roughness: 0.25 });

  const wheels = [];
  const frontPivots = [];
  const headlightBeams = [];
  let handlebarPivot = null;

  const makeWheel = (r, w) => {
    const pivot = new THREE.Group();
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.03, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);
    pivot.add(spinGroup);
    wheels.push(spinGroup);
    return pivot;
  };

  if (typeId === 'sedan') {
    // Lower chassis (faces +Z)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.3), bodyMat);
    chassis.position.set(0, 0.74, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    root.add(chassis);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.7, 2.25), bodyMat);
    cabin.position.set(0, 1.42, -0.22);
    cabin.castShadow = true;
    root.add(cabin);

    // Windows
    const windFront = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.55, 0.14), glassMat);
    windFront.position.set(0, 1.4, 0.9);
    windFront.rotation.x = -0.25;
    root.add(windFront);
    const windBack = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.52, 0.14), glassMat);
    windBack.position.set(0, 1.4, -1.32);
    windBack.rotation.x = 0.25;
    root.add(windBack);
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 1.7), glassMat);
    sideGlass.position.set(0, 1.44, -0.22);
    root.add(sideGlass);

    // Bumper & Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 0.08), tireMat);
    grille.position.set(0, 0.62, 2.16);
    root.add(grille);

    // Headlights & Taillights
    for (const sx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.1), headMat);
      hl.position.set(sx, 0.78, 2.15);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.1), tailMat);
      tl.position.set(sx, 0.8, -2.15);
      root.add(tl);
    }

    // Wheels
    const wheelCoords = [
      [-1.02, 0.4, 1.32, true],
      [1.02, 0.4, 1.32, true],
      [-1.02, 0.4, -1.32, false],
      [1.02, 0.4, -1.32, false],
    ];
    wheelCoords.forEach(([x, y, z, isFront]) => {
      const w = makeWheel(0.4, 0.3);
      w.position.set(x, y, z);
      root.add(w);
      if (isFront) frontPivots.push(w);
    });
  } else if (typeId === 'sports') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.58, 4.55), bodyMat);
    body.position.set(0, 0.6, 0);
    body.castShadow = true;
    root.add(body);

    // Racing stripe
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.6, 4.57), stripeMat);
    stripe.position.set(0, 0.61, 0);
    root.add(stripe);

    // Low sleek cockpit
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.54, 1.95), glassMat);
    cockpit.position.set(0, 1.12, -0.15);
    cockpit.castShadow = true;
    root.add(cockpit);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 1.25), bodyMat);
    roofCap.position.set(0, 1.4, -0.2);
    root.add(roofCap);

    // Rear spoiler wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.1, 0.42), tireMat);
    wing.position.set(0, 1.26, -2.05);
    wing.castShadow = true;
    root.add(wing);
    for (const sx of [-0.72, 0.72]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.24), tireMat);
      strut.position.set(sx, 1.04, -2.02);
      root.add(strut);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.1), headMat);
      hl.position.set(sx, 0.68, 2.28);
      root.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.1), tailMat);
      tl.position.set(sx, 0.72, -2.28);
      root.add(tl);
    }

    const wheelCoords = [
      [-1.08, 0.38, 1.42, true],
      [1.08, 0.38, 1.42, true],
      [-1.08, 0.38, -1.42, false],
      [1.08, 0.38, -1.42, false],
    ];
    wheelCoords.forEach(([x, y, z, isFront]) => {
      const w = makeWheel(0.38, 0.34);
      w.position.set(x, y, z);
      root.add(w);
      if (isFront) frontPivots.push(w);
    });
  } else {
    // SCOOTER
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 1.5), tireMat);
    deck.position.set(0, 0.34, -0.05);
    deck.castShadow = true;
    root.add(deck);

    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.88), bodyMat);
    rearBody.position.set(0, 0.64, -0.48);
    rearBody.castShadow = true;
    root.add(rearBody);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.72), tireMat);
    seat.position.set(0, 0.96, -0.45);
    root.add(seat);

    // Steering column + fairing + handlebars
    handlebarPivot = new THREE.Group();
    handlebarPivot.position.set(0, 0.36, 0.62);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), rimMat);
    stem.position.set(0, 0.45, -0.08);
    stem.rotation.x = -0.18;
    handlebarPivot.add(stem);

    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.65, 0.24), bodyMat);
    fairing.position.set(0, 0.4, 0.04);
    fairing.rotation.x = -0.18;
    fairing.castShadow = true;
    handlebarPivot.add(fairing);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.96, 8), tireMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.9, -0.16);
    handlebarPivot.add(bar);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), headMat);
    hl.position.set(0, 0.76, 0.1);
    handlebarPivot.add(hl);

    const fw = makeWheel(0.28, 0.16);
    fw.position.set(0, -0.08, 0.12);
    handlebarPivot.add(fw);
    root.add(handlebarPivot);

    const rw = makeWheel(0.28, 0.16);
    rw.position.set(0, 0.28, -0.68);
    root.add(rw);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), tailMat);
    tl.position.set(0, 0.72, -0.94);
    root.add(tl);
  }

  // Real dynamic headlight SpotLight cones (shared softly in front of vehicle)
  const spotOffsets = def.isScooter ? [0] : [-0.68, 0.68];
  for (const ox of spotOffsets) {
    const spot = new THREE.SpotLight('#fff6cc', 0, 28, Math.PI * 0.22, 0.48, 1.3);
    spot.position.set(ox, 0.85, def.isScooter ? 0.9 : 2.15);
    const target = new THREE.Object3D();
    target.position.set(ox * 1.1, 0.15, 16);
    root.add(target);
    spot.target = target;
    root.add(spot);
    headlightBeams.push(spot);
  }

  return {
    root,
    def,
    wheels,
    frontPivots,
    handlebarPivot,
    headMat,
    tailMat,
    headlightBeams,
    setColor(hex) {
      bodyMat.color.set(hex);
    },
    setHeadlights(on) {
      headMat.emissiveIntensity = on ? 2.2 : 0.12;
      for (const s of headlightBeams) s.intensity = on ? 18 : 0;
    },
    setBraking(braking) {
      tailMat.emissiveIntensity = braking ? 2.4 : 0.28;
    },
  };
}
