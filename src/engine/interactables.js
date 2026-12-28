// Unified registry for clickable / proximity-interactable 3D objects

export class InteractableRegistry {
  constructor() {
    this.items = []; // { id, mesh, positionFn, radius, getLabel, onInteract, group }
    this.nextId = 1;
  }

  add(item) {
    const entry = {
      id: this.nextId++,
      mesh: item.mesh || null,
      meshes: item.meshes || (item.mesh ? [item.mesh] : []),
      getPosition: item.getPosition,
      radius: item.radius || 3.4,
      getLabel: item.getLabel,
      onInteract: item.onInteract,
      group: item.group || 'world',
      priority: item.priority || 1,
    };
    // Tag meshes for fast raycasting lookup
    for (const m of entry.meshes) {
      m.traverse((child) => {
        if (child.isMesh) child.userData.interactableId = entry.id;
      });
    }
    this.items.push(entry);
    return entry;
  }

  removeGroup(group) {
    this.items = this.items.filter((it) => it.group !== group);
  }

  getById(id) {
    return this.items.find((it) => it.id === id) || null;
  }

  findNearest(pos, maxDistOverride = null) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const p = it.getPosition();
      const dx = p.x - pos.x;
      const dy = (p.y - pos.y) * 0.6;
      const dz = p.z - pos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const r = maxDistOverride || it.radius;
      if (dist <= r) {
        const score = dist / (it.priority || 1);
        if (score < bestScore) {
          bestScore = score;
          best = { item: it, dist };
        }
      }
    }
    return best ? best.item : null;
  }
}
