import * as THREE from 'three';
import { getGrassTexture, getRoadTexture, getSidewalkTexture, getPlazaTexture } from './textures.js';

export const WORLD_BOUND = 108;

export function createWorld(scene, colliders) {
  const lampBulbs = [];
  const lampLights = [];
  const windowGlows = []; // registered by buildings/houses too
  const clouds = [];
  const fountainDrops = [];

  // --- Sky Dome with Smooth Day / Sunset / Night Shader ---
  const skyGeo = new THREE.SphereGeometry(290, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#3b9eff') },
      midColor: { value: new THREE.Color('#9ad7ff') },
      bottomColor: { value: new THREE.Color('#e8f6ff') },
      sunDir: { value: new THREE.Vector3(0.45, 0.72, 0.35).normalize() },
      sunColor: { value: new THREE.Color('#fff5d6') },
      sunStrength: { value: 1.0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float sunStrength;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.85, h));
        float sunDot = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunDot, 18.0) * 0.35 * sunStrength;
        col += sunColor * smoothstep(0.9965, 0.9992, sunDot) * 1.15 * sunStrength;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // --- Stars (visible at dusk/night) ---
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.15 + Math.random() * 0.85);
    const r = 240;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: '#f8fafc', size: 1.7, transparent: true, opacity: 0.0, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // --- Fluffy Low-Poly Clouds ---
  const cloudMat = new THREE.MeshLambertMaterial({
    color: '#ffffff',
    emissive: '#e6f2ff',
    emissiveIntensity: 0.42,
    flatShading: true,
  });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 4.5 + Math.random() * 3.5;
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cloudMat);
      puff.scale.set(1.3, 0.55, 0.95);
      puff.position.set((p - puffs / 2) * 5.2, Math.random() * 1.4, (Math.random() - 0.5) * 3.2);
      cg.add(puff);
    }
    const angle = (i / 16) * Math.PI * 2;
    const dist = 35 + (i % 4) * 28;
    cg.position.set(Math.cos(angle) * dist, 48 + (i % 3) * 8, Math.sin(angle) * dist);
    cg.userData.speed = 0.8 + Math.random() * 1.1;
    scene.add(cg);
    clouds.push(cg);
  }

  // --- Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#d6eeff', '#71a862', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff6e0', 1.65);
  sunLight.position.set(55, 88, 42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  const sBound = 105;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.05;
  scene.add(sunLight);

  const moonLight = new THREE.DirectionalLight('#93c5fd', 0.0);
  moonLight.position.set(-55, 70, -40);
  scene.add(moonLight);

  scene.fog = new THREE.Fog('#c8e6fb', 95, 250);

  // --- Ground / Lush Lawn ---
  const groundMat = new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.96, metalness: 0.0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  // --- Paved Road Grid ---
  const roadMat = new THREE.MeshStandardMaterial({ map: getRoadTexture(), roughness: 0.88, metalness: 0.05 });
  const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: getSidewalkTexture(), roughness: 0.86 });

  const roadCoords = [-68, -26, 26, 68];
  const roadWidth = 10;
  const roadLen = 196;

  // Horizontal & Vertical roads
  for (const z of roadCoords) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, roadWidth), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.01, z);
    r.receiveShadow = true;
    scene.add(r);

    // Sidewalks on both sides (north & south)
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(roadLen, 0.14, 3), sidewalkMat);
      sw.position.set(0, 0.05, z + side * 6.5);
      sw.receiveShadow = true;
      scene.add(sw);
    }

    // Road center dashes (skip intersections)
    for (let x = -94; x <= 94; x += 6) {
      if (roadCoords.some((rc) => Math.abs(x - rc) < 6.5)) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.24), yellowLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.022, z);
      scene.add(dash);
    }
  }

  for (const x of roadCoords) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth, roadLen), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, 0.012, 0);
    r.receiveShadow = true;
    scene.add(r);

    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(3, 0.14, roadLen), sidewalkMat);
      sw.position.set(x + side * 6.5, 0.05, 0);
      sw.receiveShadow = true;
      scene.add(sw);
    }

    for (let z = -94; z <= 94; z += 6) {
      if (roadCoords.some((rc) => Math.abs(z - rc) < 6.5)) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.0), yellowLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.024, z);
      scene.add(dash);
    }
  }

  // Smooth intersection asphalt pads & crosswalks
  for (const x of roadCoords) {
    for (const z of roadCoords) {
      const pad = new THREE.Mesh(new THREE.PlaneGeometry(roadWidth + 0.2, roadWidth + 0.2), roadMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.018, z);
      pad.receiveShadow = true;
      scene.add(pad);

      // Crosswalk zebra stripes on inner intersections
      if (Math.abs(x) < 40 || Math.abs(z) < 40) {
        for (let s = -3.4; s <= 3.4; s += 1.35) {
          for (const dir of [-1, 1]) {
            const stripeH = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.62), lineMat);
            stripeH.rotation.x = -Math.PI / 2;
            stripeH.position.set(x + dir * 6.2, 0.025, z + s);
            scene.add(stripeH);

            const stripeV = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.1), lineMat);
            stripeV.rotation.x = -Math.PI / 2;
            stripeV.position.set(x + s, 0.025, z + dir * 6.2);
            scene.add(stripeV);
          }
        }
      }
    }
  }

  // Raised sidewalk ground slabs over blocks? Keep subtle flush height = 0.08 so characters walk cleanly
  colliders.addFloor(-108, 108, -108, 108, 0.02, { group: 'ground' });
  // Town square stone plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 36), new THREE.MeshStandardMaterial({ map: getPlazaTexture(), roughness: 0.85 }));
  plaza.position.set(0, 0.04, 0);
  plaza.receiveShadow = true;
  scene.add(plaza);
  colliders.addFloor(-18, 18, -18, 18, 0.12, { group: 'plaza' });

  // Central ornamental grass quadrants inside Town Square
  const gardenMat = new THREE.MeshStandardMaterial({ color: '#69bf5c', roughness: 0.92 });
  const borderMat = new THREE.MeshStandardMaterial({ color: '#e5e0d5', roughness: 0.7 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gx = sx * 10.5;
      const gz = sz * 10.5;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 10.6), borderMat);
      curb.position.set(gx, 0.16, gz);
      curb.receiveShadow = true;
      curb.castShadow = true;
      scene.add(curb);
      const grassPatch = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.30, 9.6), gardenMat);
      grassPatch.position.set(gx, 0.16, gz);
      grassPatch.receiveShadow = true;
      scene.add(grassPatch);

      // Colorful flowerbed clusters
      addFlowerBed(scene, gx - sx * 2.2, 0.32, gz + sz * 2.2);
      addFlowerBed(scene, gx + sx * 2.2, 0.32, gz - sz * 2.2);
      // Corner tree in each quadrant
      addStylizedTree(scene, colliders, gx + sx * 1.9, 0.3, gz + sz * 1.9, 1.15);
    }
  }

  // --- Central Animated Fountain ---
  buildFountain(scene, colliders, fountainDrops, windowGlows);

  // --- Town Square Benches ---
  const benchConfigs = [
    { x: 0, z: 7.4, rot: 0 },
    { x: 0, z: -7.4, rot: Math.PI },
    { x: 7.4, z: 0, rot: -Math.PI / 2 },
    { x: -7.4, z: 0, rot: Math.PI / 2 },
    { x: -15.5, z: 4.5, rot: Math.PI / 2 },
    { x: 15.5, z: -4.5, rot: -Math.PI / 2 },
  ];
  benchConfigs.forEach((b) => addBench(scene, colliders, b.x, 0.12, b.z, b.rot));

  // --- Streetlamps around roads & Town Square ---
  const lampPositions = [
    // Town square corners
    [-16.5, -16.5], [16.5, -16.5], [-16.5, 16.5], [16.5, 16.5],
    // Inner loop avenues
    [-33, -18], [33, -18], [-33, 18], [33, 18],
    [-18, -33], [18, -33], [-18, 33], [18, 33],
    // Mid-block lamps on inner roads
    [0, -33], [0, 33], [-33, 0], [33, 0],
    // Outer avenue lamps
    [-61, -55], [-61, 0], [-61, 55],
    [61, -55], [61, 0], [61, 55],
    [-75, -26], [-75, 26], [75, -26], [75, 26],
    [-26, -61], [26, -61], [-26, 61], [26, 61],
  ];
  lampPositions.forEach(([x, z], idx) => {
    const withPointLight = idx < 4; // 4 Town Square corner lights keeps shaders fast on low-end CPUs
    addStreetLamp(scene, colliders, x, 0.12, z, lampBulbs, withPointLight ? lampLights : null);
  });

  // --- Decorative trees & perimeter bushes ---
  const outerTrees = [
    [-46, -84], [-22, -88], [0, -84], [22, -88], [46, -84], [74, -86], [-74, -86],
    [-46, 84], [-22, 88], [0, 84], [22, 88], [46, 84], [74, 86], [-74, 86],
    [-103, -64], [-103, -24], [-103, 24], [-103, 64],
    [103, -64], [103, -24], [103, 24], [103, 64],
    [-86, -82], [86, -82], [-86, 82], [86, 82],
    [-56, -2], [56, 2], [-37, -38], [37, -38],
  ];
  outerTrees.forEach(([x, z], i) => {
    if (Math.abs(x) < 62 && Math.abs(z) < 62 && Math.abs(x) > 33 && Math.abs(z) > 33) return;
    if (Math.abs(x) > 50 && Math.abs(x) < 60 && Math.abs(z) < 16) return;
    addStylizedTree(scene, colliders, x, 0, z, 0.9 + (i % 4) * 0.18, i % 3 === 0 ? 'pine' : 'round');
  });

  // Rolling hills in the distance for scenic horizon
  const hillMatA = new THREE.MeshLambertMaterial({ color: '#63b859', flatShading: true });
  const hillMatB = new THREE.MeshLambertMaterial({ color: '#52a34d', flatShading: true });
  const hillConfigs = [
    [-130, -110, 46, 20], [-60, -135, 52, 24], [35, -138, 60, 26], [125, -115, 50, 22],
    [142, -25, 42, 18], [140, 65, 50, 20], [115, 130, 48, 22], [20, 140, 58, 24],
    [-70, 135, 52, 21], [-135, 110, 46, 20], [-145, 20, 44, 17], [-140, -50, 40, 18],
  ];
  hillConfigs.forEach(([x, z, r, h], i) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), i % 2 === 0 ? hillMatA : hillMatB);
    hill.position.set(x, h / 2 - 2.5, z);
    hill.rotation.y = i * 0.7;
    scene.add(hill);
  });

  // Subtle white suburban perimeter fence at ±106
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.8 });
  const fenceBounds = 107;
  for (let p = -fenceBounds; p <= fenceBounds; p += 10) {
    const postN = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 0.45), fenceMat);
    postN.position.set(p, 0.65, -fenceBounds);
    scene.add(postN);
    const postS = postN.clone();
    postS.position.set(p, 0.65, fenceBounds);
    scene.add(postS);
    const postW = postN.clone();
    postW.position.set(-fenceBounds, 0.65, p);
    scene.add(postW);
    const postE = postN.clone();
    postE.position.set(fenceBounds, 0.65, p);
    scene.add(postE);
  }
  const railGeo = new THREE.BoxGeometry(fenceBounds * 2, 0.16, 0.16);
  for (const ry of [0.5, 1.0]) {
    const rN = new THREE.Mesh(railGeo, fenceMat); rN.position.set(0, ry, -fenceBounds); scene.add(rN);
    const rS = new THREE.Mesh(railGeo, fenceMat); rS.position.set(0, ry, fenceBounds); scene.add(rS);
    const rW = new THREE.Mesh(railGeo, fenceMat); rW.rotation.y = Math.PI / 2; rW.position.set(-fenceBounds, ry, 0); scene.add(rW);
    const rE = new THREE.Mesh(railGeo, fenceMat); rE.rotation.y = Math.PI / 2; rE.position.set(fenceBounds, ry, 0); scene.add(rE);
  }

  // --- Welcome Arch at South Square entrance ---
  buildWelcomeSign(scene, 0, 0.12, 17.5);

  // --- Time of day updater (0 = midnight, 0.25 = sunrise, 0.5 = bright noon, 0.75 = sunset) ---
  let timeOfDay = 0.48; // bright sunny late morning

  const colDayTop = new THREE.Color('#3b9eff');
  const colDayMid = new THREE.Color('#9ad7ff');
  const colDayBot = new THREE.Color('#e8f6ff');
  const colSunsetTop = new THREE.Color('#35407d');
  const colSunsetMid = new THREE.Color('#e87c65');
  const colSunsetBot = new THREE.Color('#ffd39b');
  const colNightTop = new THREE.Color('#091326');
  const colNightMid = new THREE.Color('#132445');
  const colNightBot = new THREE.Color('#1d3557');

  const tmpTop = new THREE.Color();
  const tmpMid = new THREE.Color();
  const tmpBot = new THREE.Color();
  const tmpFog = new THREE.Color();

  function applyTimeOfDay(t) {
    timeOfDay = ((t % 1) + 1) % 1;
    // sun angle: 0.5 is overhead noon
    const angle = (timeOfDay - 0.25) * Math.PI * 2;
    const elev = Math.sin(angle); // +1 noon, -1 midnight
    const sunX = Math.cos(angle) * 75;
    const sunY = elev * 88;
    const sunZ = 38;
    sunLight.position.set(sunX, Math.max(8, sunY), sunZ);
    skyMat.uniforms.sunDir.value.set(sunX, sunY, sunZ).normalize();

    const dayFactor = THREE.MathUtils.smoothstep(elev, -0.15, 0.35);
    const sunsetFactor = Math.max(0, 1 - Math.abs(elev - 0.08) / 0.28);
    const nightFactor = 1 - dayFactor;

    // Sky palette blend
    tmpTop.copy(colNightTop).lerp(colDayTop, dayFactor).lerp(colSunsetTop, sunsetFactor * 0.65);
    tmpMid.copy(colNightMid).lerp(colDayMid, dayFactor).lerp(colSunsetMid, sunsetFactor * 0.78);
    tmpBot.copy(colNightBot).lerp(colDayBot, dayFactor).lerp(colSunsetBot, sunsetFactor * 0.8);

    skyMat.uniforms.topColor.value.copy(tmpTop);
    skyMat.uniforms.midColor.value.copy(tmpMid);
    skyMat.uniforms.bottomColor.value.copy(tmpBot);
    skyMat.uniforms.sunStrength.value = THREE.MathUtils.clamp(dayFactor + sunsetFactor * 0.6, 0, 1);

    tmpFog.copy(tmpBot).lerp(tmpMid, 0.25);
    scene.fog.color.copy(tmpFog);
    scene.fog.near = THREE.MathUtils.lerp(55, 98, dayFactor);
    scene.fog.far = THREE.MathUtils.lerp(185, 255, dayFactor);

    sunLight.intensity = THREE.MathUtils.lerp(0.0, 1.7, dayFactor) + sunsetFactor * 0.45;
    sunLight.color.set('#fff6e0').lerp(new THREE.Color('#ffad66'), sunsetFactor * 0.85);
    moonLight.intensity = nightFactor * 0.48;
    moonLight.visible = nightFactor > 0.05;
    hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.96, dayFactor);
    hemiLight.color.set('#64748b').lerp(new THREE.Color('#d6eeff'), dayFactor);

    starMat.opacity = THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.85) * 0.92;
    cloudMat.emissiveIntensity = THREE.MathUtils.lerp(0.06, 0.48, dayFactor);

    const lampOn = nightFactor > 0.38;
    const lampIntensity = lampOn ? THREE.MathUtils.smoothstep(nightFactor, 0.35, 0.85) : 0;
    for (const bulb of lampBulbs) {
      bulb.material.emissiveIntensity = 0.08 + lampIntensity * 1.9;
      bulb.material.color.set(lampOn ? '#fff7cc' : '#e2e8f0');
    }
    for (const l of lampLights) {
      l.visible = lampOn;
      l.intensity = lampIntensity * 14;
    }
    for (const wm of windowGlows) {
      wm.emissiveIntensity = (wm.userData?.baseEmissive || 0.05) + lampIntensity * (wm.userData?.nightBoost ?? 0.65);
    }

    return { timeOfDay, isNight: nightFactor > 0.45, nightFactor };
  }

  applyTimeOfDay(timeOfDay);

  function update(dt, elapsed) {
    // Animate clouds drifting slowly
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 135) c.position.x = -135;
    }

    // Animate fountain water arcs
    for (let i = 0; i < fountainDrops.length; i++) {
      const d = fountainDrops[i];
      const u = d.userData;
      const t = ((elapsed * u.speed + u.phase) % 1);
      const r = u.radius * t;
      const y = u.startY + (4 * u.arcHeight * t * (1 - t)) - (u.fall * t * t);
      d.position.set(Math.cos(u.angle) * r, Math.max(0.55, y), Math.sin(u.angle) * r);
      const s = 0.7 + (1 - Math.abs(t - 0.5) * 2) * 0.5;
      d.scale.setScalar(s);
    }
  }

  return {
    skyDome,
    sunLight,
    windowGlows,
    lampBulbs,
    lampLights,
    applyTimeOfDay,
    getTimeOfDay: () => timeOfDay,
    update,
  };
}

const sharedTreeTrunkMat = new THREE.MeshLambertMaterial({ color: '#7c5338' });
const sharedPineMat = new THREE.MeshLambertMaterial({ color: '#2f855a', flatShading: true });
const sharedLeafMats = [
  new THREE.MeshLambertMaterial({ color: '#3da35d', flatShading: true }),
  new THREE.MeshLambertMaterial({ color: '#4cb866', flatShading: true }),
  new THREE.MeshLambertMaterial({ color: '#2f9152', flatShading: true }),
];
const sharedFlowerStemMat = new THREE.MeshLambertMaterial({ color: '#22c55e' });
const sharedFlowerBushGeo = new THREE.SphereGeometry(0.28, 5, 4);
const sharedFlowerPetalGeo = new THREE.SphereGeometry(0.16, 5, 4);
const sharedFlowerPetalMats = ['#f43f5e', '#fbbf24', '#a855f7', '#fb7185', '#fef08a', '#38bdf8'].map(
  (c) => new THREE.MeshLambertMaterial({ color: c })
);

function addStylizedTree(scene, colliders, x, y, z, scale = 1, kind = 'round') {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.4 * scale, 2.4 * scale, 6), sharedTreeTrunkMat);
  trunk.position.y = 1.2 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  if (kind === 'pine') {
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry((1.85 - i * 0.42) * scale, 2.4 * scale, 6), sharedPineMat);
      cone.position.y = (2.7 + i * 1.3) * scale;
      cone.castShadow = true;
      g.add(cone);
    }
  } else {
    const cMat = sharedLeafMats[Math.abs(Math.floor(x + z)) % sharedLeafMats.length];
    const main = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75 * scale, 0), cMat);
    main.position.y = 3.2 * scale;
    main.castShadow = true;
    g.add(main);

    const side1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15 * scale, 0), cMat);
    side1.position.set(0.95 * scale, 2.85 * scale, 0.55 * scale);
    g.add(side1);

    const side2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * scale, 0), cMat);
    side2.position.set(-0.85 * scale, 3.0 * scale, -0.5 * scale);
    g.add(side2);
  }

  g.position.set(x, y, z);
  scene.add(g);
  colliders.addCenteredBox(x, y + 1.4 * scale, z, 0.9 * scale, 2.8 * scale, 0.9 * scale, { tag: 'tree' });
}

function addFlowerBed(scene, x, y, z) {
  for (let i = 0; i < 6; i++) {
    const fx = x + (i % 3 - 1) * 0.8 + (Math.random() - 0.5) * 0.25;
    const fz = z + (Math.floor(i / 3) - 0.5) * 0.8 + (Math.random() - 0.5) * 0.25;
    const bush = new THREE.Mesh(sharedFlowerBushGeo, sharedFlowerStemMat);
    bush.position.set(fx, y + 0.14, fz);
    scene.add(bush);
    const petal = new THREE.Mesh(
      sharedFlowerPetalGeo,
      sharedFlowerPetalMats[(i + Math.floor(Math.abs(x + z))) % sharedFlowerPetalMats.length]
    );
    petal.position.set(fx, y + 0.36, fz);
    scene.add(petal);
  }
}

function addBench(scene, colliders, x, y, z, rot) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b47449', roughness: 0.75 });
  const iron = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.4 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.75), wood);
  seat.position.y = 0.52;
  seat.castShadow = true;
  g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 0.12), wood);
  back.position.set(0, 0.92, -0.32);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(back);
  for (const lx of [-1.0, 1.0]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.65), iron);
    leg.position.set(lx, 0.26, 0);
    g.add(leg);
  }
  g.position.set(x, y, z);
  g.rotation.y = rot;
  scene.add(g);
  const isRotated = Math.abs(Math.sin(rot)) > 0.7;
  colliders.addCenteredBox(x, y + 0.5, z, isRotated ? 0.8 : 2.5, 1.0, isRotated ? 2.5 : 0.8, { tag: 'bench' });
}

function addStreetLamp(scene, colliders, x, y, z, lampBulbs, lampLights) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2c3744', roughness: 0.45, metalness: 0.55 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.6, 8), poleMat);
  base.position.y = 0.3;
  base.castShadow = true;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.8, 8), poleMat);
  pole.position.y = 2.7;
  pole.castShadow = true;
  g.add(pole);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.25, 8), poleMat);
  cap.position.y = 5.42;
  g.add(cap);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: '#ffde8a',
    emissiveIntensity: 0.08,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), bulbMat);
  bulb.position.y = 5.15;
  g.add(bulb);
  lampBulbs.push(bulb);

  if (lampLights) {
    const pt = new THREE.PointLight('#ffd98a', 0, 18, 1.5);
    pt.position.set(x, y + 4.9, z);
    scene.add(pt);
    lampLights.push(pt);
  }

  g.position.set(x, y, z);
  scene.add(g);
  colliders.addCenteredBox(x, y + 2.5, z, 0.42, 5.0, 0.42, { tag: 'lamp' });
}

function buildFountain(scene, colliders, fountainDrops, windowGlows) {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#e7e5e0', roughness: 0.65 });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.3, 0.72, 20), stoneMat);
  rim.position.y = 0.46;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  waterMat.userData = { baseEmissive: 0.08, nightBoost: 0.45 };
  windowGlows.push(waterMat);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.55, 0.18, 20), waterMat);
  water.position.y = 0.78;
  g.add(water);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 1.85, 12), stoneMat);
  pillar.position.y = 1.45;
  pillar.castShadow = true;
  g.add(pillar);

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 0.9, 0.42, 16), stoneMat);
  basin.position.y = 2.18;
  basin.castShadow = true;
  g.add(basin);

  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 16), waterMat);
  basinWater.position.y = 2.38;
  g.add(basinWater);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.1, 10), stoneMat);
  spire.position.y = 2.8;
  g.add(spire);

  const dropMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.85 });
  const dropGeo = new THREE.SphereGeometry(0.14, 6, 5);
  // Top jet arcs
  for (let i = 0; i < 24; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.userData = {
      angle: (i / 24) * Math.PI * 2,
      radius: 1.4,
      startY: 3.35,
      arcHeight: 1.05,
      fall: 1.1,
      speed: 0.95,
      phase: (i % 6) / 6,
    };
    g.add(drop);
    fountainDrops.push(drop);
  }
  // Outer gentle arcs
  for (let i = 0; i < 20; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.userData = {
      angle: (i / 20) * Math.PI * 2 + 0.15,
      radius: 2.95,
      startY: 2.32,
      arcHeight: 0.55,
      fall: 1.5,
      speed: 0.82,
      phase: (i % 5) / 5,
    };
    g.add(drop);
    fountainDrops.push(drop);
  }

  scene.add(g);
  colliders.addCenteredBox(0, 1.0, 0, 7.6, 2.0, 7.6, { tag: 'fountain' });
}

function buildWelcomeSign(scene, x, y, z) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
  const blueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.4 });
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, 0.55), whiteMat);
    col.position.set(side * 3.1, 1.8, 0);
    col.castShadow = true;
    g.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.75), blueMat);
    cap.position.set(side * 3.1, 3.7, 0);
    g.add(cap);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.95, 0.28), blueMat);
  board.position.set(0, 3.1, 0);
  board.castShadow = true;
  g.add(board);

  // Use crisp canvas texture on both sides
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 88);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('TOWN SQUARE', 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshBasicMaterial({ map: tex });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 0.85), faceMat);
  front.position.set(0, 3.1, 0.15);
  g.add(front);
  const back = front.clone();
  back.rotation.y = Math.PI;
  back.position.z = -0.15;
  g.add(back);

  g.position.set(x, y, z);
  scene.add(g);
}
