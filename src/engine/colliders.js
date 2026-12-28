// Fast AABB collision and walkable floor height registry

export class ColliderSystem {
  constructor() {
    this.boxes = []; // { id, minX, maxX, minY, maxY, minZ, maxZ, active, tag, group }
    this.floors = []; // { id, minX, maxX, minZ, maxZ, y, slope?, group }
    this.nextId = 1;
  }

  addBox(minX, maxX, minY, maxY, minZ, maxZ, opts = {}) {
    const entry = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minY: Math.min(minY, maxY),
      maxY: Math.max(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      active: opts.active !== undefined ? opts.active : true,
      tag: opts.tag || 'solid',
      group: opts.group || 'world',
    };
    this.boxes.push(entry);
    return entry;
  }

  addCenteredBox(cx, cy, cz, w, h, d, opts = {}) {
    return this.addBox(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2, opts);
  }

  // Adds a box collider computed from a mesh already positioned in world space (after updateMatrixWorld)
  addFromMesh(mesh, opts = {}) {
    mesh.updateWorldMatrix(true, false);
    const box = opts.box || mesh.geometry?.boundingBox;
    if (!box && mesh.geometry) {
      mesh.geometry.computeBoundingBox();
    }
    const b = (mesh.geometry.boundingBox).clone();
    b.applyMatrix4(mesh.matrixWorld);
    return this.addBox(b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z, opts);
  }

  // Walkable surface (optional linear slope along 'x' or 'z')
  addFloor(minX, maxX, minZ, maxZ, y, opts = {}) {
    const entry = {
      id: this.nextId++,
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      y,
      slope: opts.slope || null, // { axis: 'x'|'z', y0, y1 }
      group: opts.group || 'world',
    };
    this.floors.push(entry);
    return entry;
  }

  removeGroup(group) {
    this.boxes = this.boxes.filter((b) => b.group !== group);
    this.floors = this.floors.filter((f) => f.group !== group);
  }

  removeBox(entry) {
    const idx = this.boxes.indexOf(entry);
    if (idx !== -1) this.boxes.splice(idx, 1);
  }

  // Resolves horizontal circle (x, z, radius) against active boxes overlapping [y, y+height]
  // Returns adjusted { x, z, hit }
  resolveCircle(x, y, z, radius, height = 1.7, ignoreTags = []) {
    let rx = x;
    let rz = z;
    let hit = false;
    const minY = y + 0.18; // allow stepping up small curbs/thresholds
    const maxY = y + height;

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!b.active) continue;
        if (ignoreTags.length && ignoreTags.includes(b.tag)) continue;
        if (b.maxY <= minY || b.minY >= maxY) continue;

        const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
        const dx = rx - closestX;
        const dz = rz - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          hit = true;
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            // Center inside box: push out along shallowest axis
            const dLeft = Math.abs(rx - b.minX);
            const dRight = Math.abs(b.maxX - rx);
            const dFront = Math.abs(rz - b.minZ);
            const dBack = Math.abs(b.maxZ - rz);
            const m = Math.min(dLeft, dRight, dFront, dBack);
            if (m === dLeft) rx = b.minX - radius;
            else if (m === dRight) rx = b.maxX + radius;
            else if (m === dFront) rz = b.minZ - radius;
            else rz = b.maxZ + radius;
          }
        }
      }
    }

    return { x: rx, z: rz, hit };
  }

  // Returns highest walkable ground height below (x, z) reachable from currentY + stepUp
  getFloorHeight(x, z, currentY = 0, stepUp = 0.65) {
    let best = 0;
    for (let i = 0; i < this.floors.length; i++) {
      const f = this.floors[i];
      if (x < f.minX || x > f.maxX || z < f.minZ || z > f.maxZ) continue;
      let y = f.y;
      if (f.slope) {
        const s = f.slope;
        if (s.axis === 'z') {
          const t = Math.max(0, Math.min(1, (z - f.minZ) / Math.max(0.001, f.maxZ - f.minZ)));
          y = s.y0 + (s.y1 - s.y0) * t;
        } else {
          const t = Math.max(0, Math.min(1, (x - f.minX) / Math.max(0.001, f.maxX - f.minX)));
          y = s.y0 + (s.y1 - s.y0) * t;
        }
      }
      if (y <= currentY + stepUp && y > best) {
        best = y;
      }
    }
    return best;
  }
}
