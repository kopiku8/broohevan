import { ICONS } from './icons.js';
import { HOUSE_STYLES, WALL_COLOR_SWATCHES } from '../houses/houseStyles.js';
import { VEHICLE_DEFS, VEHICLE_COLORS } from '../vehicles/vehicleModels.js';
import { ROLE_PRESETS, SHIRT_COLORS, HAIR_COLORS, SKIN_COLORS } from '../player/character.js';

export const TELEPORT_LOCATIONS = [
  { id: 'square', name: 'Town Square', x: 0, y: 0.2, z: 13.5, yaw: Math.PI },
  { id: 'bank', name: 'Bank', x: 0, y: 0.2, z: -34.5, yaw: Math.PI },
  { id: 'police', name: 'Police Station', x: -47, y: 0.2, z: -35.5, yaw: Math.PI },
  { id: 'hospital', name: 'Hospital', x: 47, y: 0.2, z: -35.5, yaw: Math.PI },
  { id: 'school', name: 'School', x: 0, y: 0.2, z: 35.5, yaw: 0 },
  { id: 'grocery', name: 'Grocery Store', x: -35.5, y: 0.2, z: 0, yaw: Math.PI / 2 },
  { id: 'cafe', name: 'Cafe', x: 35.5, y: 0.2, z: 0, yaw: -Math.PI / 2 },
];

export const HOTBAR_ITEMS = [
  { id: 'phone', key: '1', label: 'Phone', icon: 'phone', desc: 'Teleports, remote house controls & time' },
  { id: 'keys', key: '2', label: 'Keys', icon: 'key', desc: 'Lock or unlock doors & Bank Vault' },
  { id: 'flashlight', key: '3', label: 'Light', icon: 'flashlight', desc: 'Toggle dynamic 3D flashlight beam' },
  { id: 'coffee', key: '4', label: 'Coffee', icon: 'coffee', desc: 'Steaming cup from Bean & Bloom' },
];

export function createHUD(rootEl, callbacks) {
  let activeDrawer = null; // null | 'houses' | 'vehicles' | 'inventory' | 'settings'
  let selectedPlotId = 1;
  let selectedVehicleColor = VEHICLE_COLORS[0].hex;
  let phoneOpen = false;
  let profileModalOpen = false;

  rootEl.innerHTML = `
    <!-- Welcome Landing Overlay -->
    <div id="welcome-overlay" class="welcome-overlay">
      <div class="welcome-card glass-strong">
        <div class="welcome-brand">Broohevan RP</div>
        <p class="welcome-sub">Explore the town square, claim a plot to build your house, drive around, and roleplay your way.</p>
        <div class="welcome-form">
          <div>
            <label class="field-label" for="welcome-name">Display Name</label>
            <input id="welcome-name" class="text-input" type="text" maxlength="20" placeholder="Enter your name..." />
          </div>
          <div>
            <label class="field-label" for="welcome-role">Role / Job Tag</label>
            <input id="welcome-role" class="text-input" type="text" maxlength="18" placeholder="Citizen, Police, Doctor..." />
          </div>
          <button id="btn-play" class="btn btn-primary btn-lg" type="button">Enter Town</button>
        </div>
        <div class="welcome-hints">
          <span>WASD Move</span>
          <span>Shift Run</span>
          <span>Space Jump</span>
          <span>Drag Orbit</span>
          <span>E Interact</span>
        </div>
      </div>
    </div>

    <!-- Main Gameplay HUD -->
    <div id="hud-layer" class="hidden-ui">
      <!-- Top Left Profile + Location -->
      <div class="hud-top-left">
        <button id="btn-profile-pill" class="profile-pill glass" type="button" title="Edit RP Profile">
          <div id="hud-avatar" class="profile-avatar" style="background:#2563eb">P</div>
          <div class="profile-meta">
            <span id="hud-name" class="profile-name">Player</span>
            <span id="hud-role" class="profile-role">Citizen</span>
          </div>
        </button>
        <div class="location-row">
          <div class="status-chip glass">
            ${ICONS.pin}
            <span id="hud-location">Town Square</span>
          </div>
          <div class="status-chip glass" id="hud-time-chip">11:30 AM</div>
        </div>
      </div>

      <!-- Top Right Minimap -->
      <div class="hud-top-right">
        <div class="minimap-wrap glass">
          <canvas id="minimap-canvas" width="220" height="220"></canvas>
        </div>
      </div>

      <!-- Left Minimalist Side Dock -->
      <nav class="hud-side-dock" aria-label="Town tools">
        <button id="dock-houses" class="dock-btn glass" data-drawer="houses" type="button">
          ${ICONS.house}<span>Houses</span>
        </button>
        <button id="dock-vehicles" class="dock-btn glass" data-drawer="vehicles" type="button">
          ${ICONS.car}<span>Vehicles</span>
        </button>
        <button id="dock-inventory" class="dock-btn glass" data-drawer="inventory" type="button">
          ${ICONS.bag}<span>Items</span>
        </button>
        <button id="dock-settings" class="dock-btn glass" data-drawer="settings" type="button">
          ${ICONS.settings}<span>Settings</span>
        </button>
        <button id="dock-daynight" class="dock-btn glass" type="button" title="Toggle Day / Night">
          <span id="daynight-icon">${ICONS.moon}</span>
          <span id="daynight-label">Night</span>
        </button>
      </nav>

      <!-- Side Drawer: Houses -->
      <aside id="drawer-houses" class="side-drawer glass-strong" aria-label="House spawner and customization">
        <div class="drawer-header">
          <span class="drawer-title">Houses & Plots</span>
          <button class="icon-close" data-close-drawer type="button">${ICONS.close}</button>
        </div>
        <div>
          <div class="section-label">Select Residential Plot</div>
          <div id="plot-chips" class="plot-chips"></div>
        </div>
        <div>
          <div class="section-label">Choose Starter House</div>
          <div id="house-styles-list" class="choice-grid"></div>
        </div>
        <div id="house-controls-section" style="display:none; flex-direction:column; gap:10px;">
          <div class="divider"></div>
          <div class="section-label" id="my-house-label">My House Controls</div>
          <div class="btn-row">
            <button id="btn-house-doors" class="btn" type="button">${ICONS.door}<span>Open Doors</span></button>
            <button id="btn-house-lock" class="btn" type="button">${ICONS.unlock}<span>Lock</span></button>
          </div>
          <div class="btn-row">
            <button id="btn-house-lights" class="btn" type="button">${ICONS.bulb}<span>Lights On</span></button>
            <button id="btn-house-tp" class="btn btn-primary" type="button">${ICONS.pin}<span>Go Home</span></button>
          </div>
          <div>
            <div class="section-label">Wall Color</div>
            <div id="house-swatches" class="swatch-row"></div>
          </div>
          <button id="btn-house-remove" class="btn btn-danger" type="button">Remove House</button>
        </div>
        <button id="btn-visit-plot" class="btn" type="button">${ICONS.pin}<span>Teleport to Selected Plot</span></button>
      </aside>

      <!-- Side Drawer: Vehicles -->
      <aside id="drawer-vehicles" class="side-drawer glass-strong" aria-label="Vehicle spawner">
        <div class="drawer-header">
          <span class="drawer-title">Vehicles</span>
          <button class="icon-close" data-close-drawer type="button">${ICONS.close}</button>
        </div>
        <div>
          <div class="section-label">Paint Color</div>
          <div id="vehicle-swatches" class="swatch-row"></div>
        </div>
        <div>
          <div class="section-label">Summon a Vehicle</div>
          <div id="vehicle-list" class="choice-grid"></div>
        </div>
        <div id="active-vehicle-controls" style="display:none; flex-direction:column; gap:8px;">
          <div class="divider"></div>
          <div class="section-label" id="active-vehicle-name">Active Vehicle</div>
          <div class="btn-row">
            <button id="btn-veh-enter" class="btn btn-primary" type="button">Enter / Exit</button>
            <button id="btn-veh-lights" class="btn" type="button">${ICONS.bulb}<span>Headlights</span></button>
          </div>
          <button id="btn-veh-remove" class="btn btn-danger" type="button">Despawn Vehicle</button>
        </div>
      </aside>

      <!-- Side Drawer: Inventory -->
      <aside id="drawer-inventory" class="side-drawer glass-strong" aria-label="Roleplay inventory">
        <div class="drawer-header">
          <span class="drawer-title">Roleplay Inventory</span>
          <button class="icon-close" data-close-drawer type="button">${ICONS.close}</button>
        </div>
        <div id="inventory-list" class="choice-grid"></div>
      </aside>

      <!-- Side Drawer: Settings -->
      <aside id="drawer-settings" class="side-drawer glass-strong" aria-label="Game settings">
        <div class="drawer-header">
          <span class="drawer-title">Settings</span>
          <button class="icon-close" data-close-drawer type="button">${ICONS.close}</button>
        </div>
        <div class="toggle-row">
          <span>Night Mode</span>
          <button id="btn-settings-daynight" class="btn" type="button" style="padding:6px 12px;">Switch</button>
        </div>
        <div class="toggle-row">
          <span>Auto Day/Night Cycle</span>
          <input id="chk-auto-cycle" type="checkbox" />
        </div>
        <div>
          <div class="section-label">Time of Day</div>
          <input id="slider-time" class="range-input" type="range" min="0" max="1" step="0.005" value="0.48" />
        </div>
        <div class="toggle-row">
          <span>Sound Effects</span>
          <input id="chk-sfx" type="checkbox" checked />
        </div>
        <div class="toggle-row">
          <span>Touch Controls (Mobile)</span>
          <input id="chk-touch-ui" type="checkbox" />
        </div>
        <div class="toggle-row">
          <span>Graphics Quality</span>
          <select id="sel-quality" class="quality-select" aria-label="Graphics quality">
            <option value="low">Low (Fast CPU)</option>
            <option value="balanced" selected>Balanced</option>
            <option value="high">High</option>
          </select>
        </div>
        <div>
          <div class="section-label">Camera Sensitivity</div>
          <input id="slider-sens" class="range-input" type="range" min="0.4" max="2.0" step="0.1" value="1.0" />
        </div>
        <button id="btn-settings-profile" class="btn" type="button">Edit RP Profile</button>
        <button id="btn-reset-pos" class="btn" type="button">Reset to Town Square</button>
        <div class="divider"></div>
        <div class="section-label">Controls</div>
        <div class="controls-list">
          <kbd>WASD</kbd><span>Walk / Drive</span>
          <kbd>Shift</kbd><span>Run</span>
          <kbd>Space</kbd><span>Jump / Brake</span>
          <kbd>Drag</kbd><span>Rotate Camera</span>
          <kbd>Scroll</kbd><span>Zoom</span>
          <kbd>E</kbd><span>Interact / Doors / Plots</span>
          <kbd>F</kbd><span>Enter / Exit Vehicle</span>
          <kbd>H</kbd><span>Headlights</span>
          <kbd>1 – 4</kbd><span>Equip RP Items</span>
        </div>
      </aside>

      <!-- Compact House Controls when inside your house -->
      <div id="house-quickbar" class="house-quickbar glass-strong">
        <div class="quickbar-title">
          <span id="qb-house-name">My House</span>
          <button id="qb-open-full" class="btn" type="button" style="padding:3px 8px;font-size:10.5px;">Style</button>
        </div>
        <div class="btn-row">
          <button id="qb-doors" class="btn" type="button" style="padding:7px 8px;font-size:11.5px;">Doors</button>
          <button id="qb-lock" class="btn" type="button" style="padding:7px 8px;font-size:11.5px;">Lock</button>
        </div>
        <button id="qb-lights" class="btn" type="button" style="padding:7px 8px;font-size:11.5px;">${ICONS.bulb}<span>Toggle Lights</span></button>
      </div>

      <!-- Context Interact Prompt -->
      <button id="interact-prompt" class="interact-prompt glass-strong" type="button"></button>

      <!-- Driving Speedometer HUD -->
      <div id="driving-hud" class="driving-hud glass-strong">
        <div class="speed-readout">
          <span id="speed-num" class="speed-num">0</span>
          <span class="speed-unit">KM/H</span>
        </div>
        <button id="btn-drive-lights" class="btn" type="button" style="padding:7px 11px;">${ICONS.bulb}<span>H</span></button>
        <button id="btn-drive-horn" class="btn" type="button" style="padding:7px 11px;">Horn</button>
        <button id="btn-drive-exit" class="btn btn-danger" type="button" style="padding:7px 11px;">Exit (F)</button>
      </div>

      <!-- Floating RP Phone -->
      <div id="rp-phone" class="rp-phone glass-strong" aria-label="In-game RP phone">
        <div class="phone-notch"></div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:0 4px;">
          <strong style="font-size:13px;">Broohevan OS</strong>
          <button id="btn-close-phone" class="icon-close" type="button" style="width:24px;height:24px;">${ICONS.close}</button>
        </div>
        <div class="section-label" style="margin:2px 0 0;">Quick Teleport</div>
        <div id="phone-tp-grid" class="phone-grid"></div>
        <div class="divider"></div>
        <div class="section-label" style="margin:0;">Quick Actions</div>
        <div class="phone-grid">
          <button id="phone-home-tp" class="btn" type="button" style="font-size:11.5px;">My House</button>
          <button id="phone-daynight" class="btn" type="button" style="font-size:11.5px;">Day / Night</button>
          <button id="phone-lock" class="btn" type="button" style="font-size:11.5px;">Lock Home</button>
          <button id="phone-lights" class="btn" type="button" style="font-size:11.5px;">Home Lights</button>
        </div>
      </div>

      <!-- Bottom Center Roleplay Hotbar -->
      <div class="hotbar glass" role="toolbar" aria-label="Roleplay hotbar">
        ${HOTBAR_ITEMS.map((it) => `
          <button class="hotbar-slot" id="slot-${it.id}" data-item="${it.id}" type="button" title="${it.label} (${it.key})">
            <span class="key-num">${it.key}</span>
            ${ICONS[it.icon]}
            <span>${it.label}</span>
          </button>
        `).join('')}
      </div>

      <!-- Mobile Touch Controls (Joystick + Action Buttons) -->
      <div id="touch-controls" class="touch-controls" aria-label="Mobile touch controls">
        <div id="touch-joystick" class="touch-joystick glass" role="application" aria-label="Move joystick">
          <span class="joy-tick joy-up"></span>
          <span class="joy-tick joy-down"></span>
          <span class="joy-tick joy-left"></span>
          <span class="joy-tick joy-right"></span>
          <div id="touch-knob" class="touch-knob"></div>
        </div>

        <div id="touch-actions-foot" class="touch-actions">
          <div class="touch-actions-row">
            <button id="btn-touch-interact" class="touch-btn touch-btn-sm glass touch-btn-interact" type="button" aria-label="Interact">
              <span class="touch-btn-label">Use</span>
            </button>
            <button id="btn-touch-run" class="touch-btn touch-btn-sm glass" type="button" aria-label="Toggle run">
              <span class="touch-btn-label">Run</span>
            </button>
          </div>
          <button id="btn-touch-jump" class="touch-btn touch-btn-lg glass" type="button" aria-label="Jump">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></svg>
            <span class="touch-btn-label">Jump</span>
          </button>
        </div>

        <div id="touch-actions-drive" class="touch-actions" style="display:none;">
          <button id="btn-touch-exit" class="touch-btn touch-btn-sm glass touch-btn-danger" type="button" aria-label="Exit vehicle">
            <span class="touch-btn-label">Exit</span>
          </button>
          <button id="btn-touch-brake" class="touch-btn touch-btn-lg glass touch-btn-warn" type="button" aria-label="Brake">
            <span class="touch-btn-label">Brake</span>
          </button>
        </div>
      </div>
    </div>

    <!-- RP Profile Editor Modal -->
    <div id="profile-modal" class="modal-backdrop">
      <div class="modal-card glass-strong">
        <div class="drawer-header">
          <span class="drawer-title">RP Profile</span>
          <button id="btn-close-profile" class="icon-close" type="button">${ICONS.close}</button>
        </div>
        <div>
          <label class="field-label" for="prof-name">Display Name</label>
          <input id="prof-name" class="text-input" type="text" maxlength="20" />
        </div>
        <div>
          <label class="field-label" for="prof-role">Role / Job Tag</label>
          <input id="prof-role" class="text-input" type="text" maxlength="18" />
          <div id="role-presets" class="chip-wrap" style="margin-top:8px;"></div>
        </div>
        <div>
          <div class="section-label">Shirt Color</div>
          <div id="shirt-swatches" class="swatch-row"></div>
        </div>
        <div>
          <div class="section-label">Hair Color</div>
          <div id="hair-swatches" class="swatch-row"></div>
        </div>
        <div>
          <div class="section-label">Skin Tone</div>
          <div id="skin-swatches" class="swatch-row"></div>
        </div>
        <button id="btn-save-profile" class="btn btn-primary" type="button">Save Profile</button>
      </div>
    </div>

    <div id="toast-container" class="toast-container"></div>
  `;

  // --- Wire Elements ---
  const welcomeOverlay = rootEl.querySelector('#welcome-overlay');
  const welcomeName = rootEl.querySelector('#welcome-name');
  const welcomeRole = rootEl.querySelector('#welcome-role');
  const hudLayer = rootEl.querySelector('#hud-layer');
  const minimapCanvas = rootEl.querySelector('#minimap-canvas');
  const mmCtx = minimapCanvas.getContext('2d');

  // Populate Plot Chips
  const plotChipsEl = rootEl.querySelector('#plot-chips');
  const renderPlotChips = (plots, ownedId) => {
    plotChipsEl.innerHTML = '';
    plots.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'plot-chip' + (p.id === selectedPlotId ? ' selected' : '') + (p.id === ownedId ? ' owned' : '');
      btn.textContent = p.id === ownedId ? `#${p.id} ★` : `Lot ${p.id}`;
      btn.addEventListener('click', () => {
        selectedPlotId = p.id;
        renderPlotChips(plots, ownedId);
      });
      plotChipsEl.appendChild(btn);
    });
  };

  // Populate House Styles
  const houseListEl = rootEl.querySelector('#house-styles-list');
  HOUSE_STYLES.forEach((style) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'choice-card';
    card.dataset.styleId = style.id;
    card.innerHTML = `
      <div class="choice-thumb" style="background:${style.previewGradient}">${ICONS.house}</div>
      <div class="choice-info">
        <strong>${style.name}</strong>
        <span>${style.tagline}</span>
      </div>
    `;
    card.addEventListener('click', () => callbacks.onSpawnHouse(selectedPlotId, style.id));
    houseListEl.appendChild(card);
  });

  // House Wall Color Swatches
  const houseSwatchesEl = rootEl.querySelector('#house-swatches');
  WALL_COLOR_SWATCHES.forEach((sw) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.title = sw.name;
    btn.style.background = sw.hex;
    btn.dataset.hex = sw.hex;
    btn.addEventListener('click', () => callbacks.onHouseWallColor(sw.hex));
    houseSwatchesEl.appendChild(btn);
  });

  // Vehicle Paint Swatches
  const vehSwatchesEl = rootEl.querySelector('#vehicle-swatches');
  VEHICLE_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch' + (c.hex === selectedVehicleColor ? ' active' : '');
    btn.title = c.name;
    btn.style.background = c.hex;
    btn.addEventListener('click', () => {
      selectedVehicleColor = c.hex;
      vehSwatchesEl.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
      callbacks.onVehicleColor(c.hex);
    });
    vehSwatchesEl.appendChild(btn);
  });

  // Vehicle Spawn Cards
  const vehListEl = rootEl.querySelector('#vehicle-list');
  VEHICLE_DEFS.forEach((v) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'choice-card';
    const iconSvg = v.id === 'scooter' ? ICONS.scooter : (v.id === 'sports' ? ICONS.sports : ICONS.car);
    card.innerHTML = `
      <div class="choice-thumb" style="background:linear-gradient(135deg,#334155,#0f172a)">${iconSvg}</div>
      <div class="choice-info">
        <strong>${v.name}</strong>
        <span>${v.tagline}</span>
      </div>
    `;
    card.addEventListener('click', () => callbacks.onSpawnVehicle(v.id, selectedVehicleColor));
    vehListEl.appendChild(card);
  });

  // Inventory List
  const invListEl = rootEl.querySelector('#inventory-list');
  HOTBAR_ITEMS.forEach((it) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'choice-card';
    card.dataset.invItem = it.id;
    card.innerHTML = `
      <div class="choice-thumb" style="background:linear-gradient(135deg,#3b82f6,#1d4ed8)">${ICONS[it.icon]}</div>
      <div class="choice-info">
        <strong>${it.label} (${it.key})</strong>
        <span>${it.desc}</span>
      </div>
    `;
    card.addEventListener('click', () => callbacks.onUseItem(it.id));
    invListEl.appendChild(card);
  });

  // RP Phone Teleports
  const phoneTpGrid = rootEl.querySelector('#phone-tp-grid');
  TELEPORT_LOCATIONS.forEach((loc) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.style.fontSize = '11.5px';
    btn.textContent = loc.name;
    btn.addEventListener('click', () => {
      callbacks.onTeleport(loc.x, loc.y, loc.z, loc.yaw, loc.name);
      setPhoneOpen(false);
    });
    phoneTpGrid.appendChild(btn);
  });

  // Profile Editor Draft State
  let profileDraft = { name: 'Player', role: 'Citizen', roleColor: '#2563eb', shirtColor: '#2563eb', hairColor: '#2d1b12', skinColor: '#f7d3b8' };
  const rolePresetsEl = rootEl.querySelector('#role-presets');
  ROLE_PRESETS.forEach((rp) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'role-chip';
    chip.textContent = rp.name;
    chip.addEventListener('click', () => {
      rootEl.querySelector('#prof-role').value = rp.name;
      profileDraft.roleColor = rp.color;
      updateRoleChips();
    });
    rolePresetsEl.appendChild(chip);
  });

  function updateRoleChips() {
    const val = rootEl.querySelector('#prof-role').value.trim().toLowerCase();
    rolePresetsEl.querySelectorAll('.role-chip').forEach((c) => {
      c.classList.toggle('active', c.textContent.toLowerCase() === val);
    });
  }

  function buildProfileSwatches(containerId, colors, key) {
    const el = rootEl.querySelector(containerId);
    colors.forEach((hex) => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'swatch';
      sw.style.background = hex;
      sw.dataset.hex = hex;
      sw.addEventListener('click', () => {
        profileDraft[key] = hex;
        el.querySelectorAll('.swatch').forEach((s) => s.classList.toggle('active', s.dataset.hex === hex));
      });
      el.appendChild(sw);
    });
  }
  buildProfileSwatches('#shirt-swatches', SHIRT_COLORS, 'shirtColor');
  buildProfileSwatches('#hair-swatches', HAIR_COLORS, 'hairColor');
  buildProfileSwatches('#skin-swatches', SKIN_COLORS, 'skinColor');

  function setDrawer(name) {
    activeDrawer = activeDrawer === name ? null : name;
    rootEl.querySelectorAll('.side-drawer').forEach((d) => {
      d.classList.toggle('open', d.id === `drawer-${activeDrawer}`);
    });
    rootEl.querySelectorAll('.dock-btn[data-drawer]').forEach((b) => {
      b.classList.toggle('active', b.dataset.drawer === activeDrawer);
    });
    if (activeDrawer) callbacks.onClickSound();
  }

  function setPhoneOpen(open) {
    phoneOpen = !!open;
    rootEl.querySelector('#rp-phone').classList.toggle('open', phoneOpen);
  }

  function openProfileModal(currentProfile) {
    profileDraft = { ...currentProfile };
    rootEl.querySelector('#prof-name').value = profileDraft.name;
    rootEl.querySelector('#prof-role').value = profileDraft.role;
    updateRoleChips();
    const sync = (sel, val) => {
      rootEl.querySelectorAll(`${sel} .swatch`).forEach((s) => s.classList.toggle('active', s.dataset.hex === val));
    };
    sync('#shirt-swatches', profileDraft.shirtColor);
    sync('#hair-swatches', profileDraft.hairColor);
    sync('#skin-swatches', profileDraft.skinColor);
    profileModalOpen = true;
    rootEl.querySelector('#profile-modal').classList.add('open');
  }

  // Dock buttons
  rootEl.querySelectorAll('.dock-btn[data-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => setDrawer(btn.dataset.drawer));
  });
  rootEl.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => setDrawer(null));
  });
  rootEl.querySelector('#dock-daynight').addEventListener('click', () => callbacks.onToggleDayNight());
  rootEl.querySelector('#btn-settings-daynight').addEventListener('click', () => callbacks.onToggleDayNight());
  rootEl.querySelector('#chk-auto-cycle').addEventListener('change', (e) => callbacks.onAutoCycleChange(e.target.checked));
  rootEl.querySelector('#slider-time').addEventListener('input', (e) => callbacks.onTimeSlider(parseFloat(e.target.value)));
  rootEl.querySelector('#chk-sfx').addEventListener('change', (e) => callbacks.onSfxToggle(e.target.checked));
  const chkTouchUi = rootEl.querySelector('#chk-touch-ui');
  let touchOverride = null; // null = auto, true/false = manual
  function isAutoTouchDevice() {
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 900
    );
  }
  function applyTouchMode() {
    const enabled = touchOverride !== null ? touchOverride : isAutoTouchDevice();
    document.body.classList.toggle('touch-mode', enabled);
    chkTouchUi.checked = enabled;
  }
  chkTouchUi.addEventListener('change', (e) => {
    touchOverride = e.target.checked;
    applyTouchMode();
    callbacks.onClickSound();
  });
  const selQuality = rootEl.querySelector('#sel-quality');
  selQuality.addEventListener('change', (e) => {
    if (callbacks.onQualityChange) callbacks.onQualityChange(e.target.value);
    callbacks.onClickSound();
  });
  window.addEventListener('resize', () => {
    if (touchOverride === null) applyTouchMode();
  });
  applyTouchMode();

  // Virtual Analog Move Stick (multi-touch safe via pointerId capture)
  const joyBase = rootEl.querySelector('#touch-joystick');
  const joyKnob = rootEl.querySelector('#touch-knob');
  let joyPointerId = null;
  let joyCenterX = 0;
  let joyCenterY = 0;
  const joyMaxRadius = 38;

  function updateJoystickFromPoint(clientX, clientY) {
    let dx = clientX - joyCenterX;
    let dy = clientY - joyCenterY;
    const dist = Math.hypot(dx, dy);
    if (dist > joyMaxRadius) {
      dx = (dx / dist) * joyMaxRadius;
      dy = (dy / dist) * joyMaxRadius;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / joyMaxRadius;
    const ny = -dy / joyMaxRadius; // screen up = forward (+1)
    if (callbacks.onTouchAnalog) callbacks.onTouchAnalog(nx, ny);
  }

  function resetJoystick() {
    joyPointerId = null;
    joyBase.classList.remove('active');
    joyKnob.style.transform = 'translate(0px, 0px)';
    if (callbacks.onTouchAnalog) callbacks.onTouchAnalog(0, 0);
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = joyBase.getBoundingClientRect();
    joyCenterX = rect.left + rect.width / 2;
    joyCenterY = rect.top + rect.height / 2;
    joyPointerId = e.pointerId;
    joyBase.classList.add('active');
    try { joyBase.setPointerCapture(e.pointerId); } catch {}
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateJoystickFromPoint(e.clientX, e.clientY);
  });

  function endJoy(e) {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    e.stopPropagation();
    resetJoystick();
  }
  joyBase.addEventListener('pointerup', endJoy);
  joyBase.addEventListener('pointercancel', endJoy);

  // Right-thumb touch action buttons
  const btnTouchJump = rootEl.querySelector('#btn-touch-jump');
  const btnTouchRun = rootEl.querySelector('#btn-touch-run');
  const btnTouchInteract = rootEl.querySelector('#btn-touch-interact');
  const btnTouchBrake = rootEl.querySelector('#btn-touch-brake');
  const btnTouchExit = rootEl.querySelector('#btn-touch-exit');
  let touchRunActive = false;

  const bindHold = (btn, cb) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.add('pressed');
      cb(true);
    });
    const release = (e) => {
      e.preventDefault();
      e.stopPropagation();
      btn.classList.remove('pressed');
      cb(false);
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  };

  bindHold(btnTouchJump, (down) => callbacks.onTouchJump && callbacks.onTouchJump(down));
  bindHold(btnTouchBrake, (down) => callbacks.onTouchBrake && callbacks.onTouchBrake(down));

  btnTouchRun.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    touchRunActive = !touchRunActive;
    btnTouchRun.classList.toggle('active', touchRunActive);
    if (callbacks.onTouchRun) callbacks.onTouchRun(touchRunActive);
  });

  btnTouchInteract.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    callbacks.onInteract();
  });

  btnTouchExit.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    callbacks.onToggleEnterVehicle();
  });

  rootEl.querySelector('#slider-sens').addEventListener('input', (e) => callbacks.onSensitivityChange(parseFloat(e.target.value)));
  rootEl.querySelector('#btn-reset-pos').addEventListener('click', () => {
    callbacks.onTeleport(0, 0.2, 13.5, Math.PI, 'Town Square');
    setDrawer(null);
  });

  // House controls
  rootEl.querySelector('#btn-house-doors').addEventListener('click', () => callbacks.onToggleHouseDoors());
  rootEl.querySelector('#btn-house-lock').addEventListener('click', () => callbacks.onToggleHouseLock());
  rootEl.querySelector('#btn-house-lights').addEventListener('click', () => callbacks.onToggleHouseLights());
  rootEl.querySelector('#btn-house-tp').addEventListener('click', () => { callbacks.onTeleportHome(); setDrawer(null); });
  rootEl.querySelector('#btn-house-remove').addEventListener('click', () => callbacks.onRemoveHouse());
  rootEl.querySelector('#btn-visit-plot').addEventListener('click', () => { callbacks.onTeleportPlot(selectedPlotId); setDrawer(null); });

  rootEl.querySelector('#qb-doors').addEventListener('click', () => callbacks.onToggleHouseDoors());
  rootEl.querySelector('#qb-lock').addEventListener('click', () => callbacks.onToggleHouseLock());
  rootEl.querySelector('#qb-lights').addEventListener('click', () => callbacks.onToggleHouseLights());
  rootEl.querySelector('#qb-open-full').addEventListener('click', () => { activeDrawer = null; setDrawer('houses'); });

  // Vehicle controls
  rootEl.querySelector('#btn-veh-enter').addEventListener('click', () => callbacks.onToggleEnterVehicle());
  rootEl.querySelector('#btn-veh-lights').addEventListener('click', () => callbacks.onToggleHeadlights());
  rootEl.querySelector('#btn-veh-remove').addEventListener('click', () => callbacks.onRemoveVehicle());
  rootEl.querySelector('#btn-drive-lights').addEventListener('click', () => callbacks.onToggleHeadlights());
  rootEl.querySelector('#btn-drive-horn').addEventListener('click', () => callbacks.onHonk());
  rootEl.querySelector('#btn-drive-exit').addEventListener('click', () => callbacks.onToggleEnterVehicle());

  // Phone controls
  rootEl.querySelector('#btn-close-phone').addEventListener('click', () => setPhoneOpen(false));
  rootEl.querySelector('#phone-home-tp').addEventListener('click', () => { callbacks.onTeleportHome(); setPhoneOpen(false); });
  rootEl.querySelector('#phone-daynight').addEventListener('click', () => callbacks.onToggleDayNight());
  rootEl.querySelector('#phone-lock').addEventListener('click', () => callbacks.onToggleHouseLock());
  rootEl.querySelector('#phone-lights').addEventListener('click', () => callbacks.onToggleHouseLights());

  // Hotbar
  rootEl.querySelectorAll('.hotbar-slot').forEach((slot) => {
    slot.addEventListener('click', () => callbacks.onEquipOrUseItem(slot.dataset.item));
  });

  // Interact prompt click
  rootEl.querySelector('#interact-prompt').addEventListener('click', () => callbacks.onInteract());

  // Profile modal
  rootEl.querySelector('#btn-profile-pill').addEventListener('click', () => callbacks.onOpenProfile());
  rootEl.querySelector('#btn-settings-profile').addEventListener('click', () => { setDrawer(null); callbacks.onOpenProfile(); });
  rootEl.querySelector('#btn-close-profile').addEventListener('click', () => {
    profileModalOpen = false;
    rootEl.querySelector('#profile-modal').classList.remove('open');
  });
  rootEl.querySelector('#prof-role').addEventListener('input', () => {
    const val = rootEl.querySelector('#prof-role').value.trim().toLowerCase();
    const match = ROLE_PRESETS.find((r) => r.name.toLowerCase() === val);
    if (match) profileDraft.roleColor = match.color;
    updateRoleChips();
  });
  rootEl.querySelector('#btn-save-profile').addEventListener('click', () => {
    profileDraft.name = rootEl.querySelector('#prof-name').value.trim() || 'Citizen';
    profileDraft.role = rootEl.querySelector('#prof-role').value.trim() || 'Citizen';
    const match = ROLE_PRESETS.find((r) => r.name.toLowerCase() === profileDraft.role.toLowerCase());
    if (match) profileDraft.roleColor = match.color;
    callbacks.onSaveProfile({ ...profileDraft });
    profileModalOpen = false;
    rootEl.querySelector('#profile-modal').classList.remove('open');
  });

  // Welcome Start
  rootEl.querySelector('#btn-play').addEventListener('click', () => {
    callbacks.onStartGame({
      name: welcomeName.value.trim() || undefined,
      role: welcomeRole.value.trim() || undefined,
    });
  });

  // Toast helper
  function toast(msg) {
    const container = rootEl.querySelector('#toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }

  function updateProfileDisplay(profile) {
    welcomeName.value = profile.name;
    welcomeRole.value = profile.role;
    rootEl.querySelector('#hud-name').textContent = profile.name;
    const roleEl = rootEl.querySelector('#hud-role');
    roleEl.textContent = profile.role;
    roleEl.style.color = profile.roleColor || '#2563eb';
    const av = rootEl.querySelector('#hud-avatar');
    av.style.background = profile.shirtColor || '#2563eb';
    av.textContent = (profile.name || 'P').charAt(0).toUpperCase();
  }

  function updateHouseUI(state, plots) {
    renderPlotChips(plots, state ? state.plotId : null);
    const sec = rootEl.querySelector('#house-controls-section');
    if (!state) {
      sec.style.display = 'none';
      return;
    }
    sec.style.display = 'flex';
    rootEl.querySelector('#my-house-label').textContent = `${state.styleName} (${state.plotName})`;
    rootEl.querySelector('#qb-house-name').textContent = state.styleName;
    rootEl.querySelector('#btn-house-doors span').textContent = state.doorsOpen ? 'Close Doors' : 'Open Doors';
    rootEl.querySelector('#btn-house-lock span').textContent = state.doorsLocked ? 'Unlock' : 'Lock';
    rootEl.querySelector('#btn-house-lights span').textContent = state.lightsOn ? 'Lights Off' : 'Lights On';
    rootEl.querySelector('#qb-doors').textContent = state.doorsOpen ? 'Close Doors' : 'Open Doors';
    rootEl.querySelector('#qb-lock').textContent = state.doorsLocked ? 'Unlock' : 'Lock';
    rootEl.querySelector('#qb-lights span').textContent = state.lightsOn ? 'Lights Off' : 'Lights On';
    houseSwatchesEl.querySelectorAll('.swatch').forEach((s) => {
      s.classList.toggle('active', s.dataset.hex.toLowerCase() === state.wallColor.toLowerCase());
    });
  }

  function updateVehicleUI(vState) {
    const ctrl = rootEl.querySelector('#active-vehicle-controls');
    const drivingHud = rootEl.querySelector('#driving-hud');
    const footActions = rootEl.querySelector('#touch-actions-foot');
    const driveActions = rootEl.querySelector('#touch-actions-drive');
    if (!vState) {
      ctrl.style.display = 'none';
      drivingHud.classList.remove('visible');
      footActions.style.display = 'flex';
      driveActions.style.display = 'none';
      return;
    }
    ctrl.style.display = 'flex';
    rootEl.querySelector('#active-vehicle-name').textContent = `Active: ${vState.name}`;
    rootEl.querySelector('#btn-veh-lights span').textContent = vState.headlightsOn ? 'Lights Off' : 'Headlights';
    rootEl.querySelector('#btn-drive-lights').classList.toggle('btn-primary', vState.headlightsOn);
    drivingHud.classList.toggle('visible', vState.isDriving);
    footActions.style.display = vState.isDriving ? 'none' : 'flex';
    driveActions.style.display = vState.isDriving ? 'flex' : 'none';
    rootEl.querySelector('#speed-num').textContent = String(vState.speedKmh);
  }

  function updateEquippedUI(itemId) {
    rootEl.querySelectorAll('.hotbar-slot').forEach((s) => {
      s.classList.toggle('active', s.dataset.item === itemId);
    });
    invListEl.querySelectorAll('.choice-card').forEach((c) => {
      c.classList.toggle('selected', c.dataset.invItem === itemId);
    });
  }

  function updateTimeUI(timeOfDay, isNight) {
    document.body.classList.toggle('theme-night', isNight);
    rootEl.querySelector('#daynight-icon').innerHTML = isNight ? ICONS.sun : ICONS.moon;
    rootEl.querySelector('#daynight-label').textContent = isNight ? 'Day' : 'Night';
    const totalHours = Math.floor(timeOfDay * 24) % 24;
    const mins = Math.floor((timeOfDay * 24 - Math.floor(timeOfDay * 24)) * 60);
    const h12 = totalHours % 12 || 12;
    const ampm = totalHours >= 12 ? 'PM' : 'AM';
    rootEl.querySelector('#hud-time-chip').textContent = `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
    rootEl.querySelector('#slider-time').value = String(timeOfDay);
  }

  function drawMinimap(playerPos, playerYaw, plots, ownedPlotId, vState, isNight) {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const scale = w / 220;
    const toMap = (x, z) => [w / 2 + x * scale, h / 2 + z * scale];

    mmCtx.fillStyle = isNight ? '#1e3228' : '#7ac76f';
    mmCtx.fillRect(0, 0, w, h);

    // Roads
    mmCtx.fillStyle = isNight ? '#334155' : '#4b5563';
    [-68, -26, 26, 68].forEach((c) => {
      const [rx] = toMap(c, 0);
      mmCtx.fillRect(rx - 5 * scale, 10 * scale, 10 * scale, 200 * scale);
      const [, rz] = toMap(0, c);
      mmCtx.fillRect(10 * scale, rz - 5 * scale, 200 * scale, 10 * scale);
    });

    // Town Square Plaza
    const [sqx, sqz] = toMap(0, 0);
    mmCtx.fillStyle = isNight ? '#475569' : '#e7e2d7';
    mmCtx.fillRect(sqx - 18 * scale, sqz - 18 * scale, 36 * scale, 36 * scale);
    mmCtx.fillStyle = '#38bdf8';
    mmCtx.beginPath();
    mmCtx.arc(sqx, sqz, 4 * scale, 0, Math.PI * 2);
    mmCtx.fill();

    // Public Buildings
    const bldgs = [
      { x: 0, z: -47, w: 26, d: 16, c: '#1e3a8a', label: 'B' },
      { x: -47, z: -47, w: 20, d: 15, c: '#2563eb', label: 'P' },
      { x: 47, z: -47, w: 20, d: 15, c: '#0d9488', label: 'H' },
      { x: 0, z: 47, w: 24, d: 15, c: '#c2410c', label: 'S' },
      { x: -47, z: 0, w: 14, d: 22, c: '#16a34a', label: 'G' },
      { x: 47, z: 0, w: 14, d: 18, c: '#92400e', label: 'C' },
    ];
    mmCtx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
    mmCtx.textAlign = 'center';
    mmCtx.textBaseline = 'middle';
    bldgs.forEach((b) => {
      const [bx, bz] = toMap(b.x, b.z);
      mmCtx.fillStyle = b.c;
      mmCtx.fillRect(bx - (b.w / 2) * scale, bz - (b.d / 2) * scale, b.w * scale, b.d * scale);
      mmCtx.fillStyle = '#fff';
      mmCtx.fillText(b.label, bx, bz + 1);
    });

    // Residential Plots
    plots.forEach((p) => {
      const [px, pz] = toMap(p.x, p.z);
      const isOwned = p.id === ownedPlotId;
      mmCtx.fillStyle = isOwned ? '#10b981' : 'rgba(255,255,255,0.55)';
      mmCtx.fillRect(px - 8 * scale, pz - 8 * scale, 16 * scale, 16 * scale);
      mmCtx.strokeStyle = isOwned ? '#064e3b' : '#38bdf8';
      mmCtx.lineWidth = 1.5;
      mmCtx.strokeRect(px - 8 * scale, pz - 8 * scale, 16 * scale, 16 * scale);
    });

    // Active Vehicle marker
    if (vState && !vState.isDriving) {
      const [vx, vz] = toMap(vState.position.x, vState.position.z);
      mmCtx.fillStyle = vState.color || '#ef4444';
      mmCtx.beginPath();
      mmCtx.arc(vx, vz, 4.5, 0, Math.PI * 2);
      mmCtx.fill();
      mmCtx.strokeStyle = '#fff';
      mmCtx.lineWidth = 1.5;
      mmCtx.stroke();
    }

    // Player Direction Arrow
    const [px, pz] = toMap(playerPos.x, playerPos.z);
    mmCtx.save();
    mmCtx.translate(px, pz);
    mmCtx.rotate(-playerYaw + Math.PI);
    mmCtx.fillStyle = '#ef4444';
    mmCtx.strokeStyle = '#ffffff';
    mmCtx.lineWidth = 2;
    mmCtx.beginPath();
    mmCtx.moveTo(0, -7);
    mmCtx.lineTo(5.5, 5.5);
    mmCtx.lineTo(0, 2.5);
    mmCtx.lineTo(-5.5, 5.5);
    mmCtx.closePath();
    mmCtx.fill();
    mmCtx.stroke();
    mmCtx.restore();
  }

  return {
    hideWelcome() {
      welcomeOverlay.classList.add('hidden');
      hudLayer.classList.remove('hidden-ui');
    },
    selectPlotForBuild(plotId, plots, ownedId) {
      selectedPlotId = plotId;
      renderPlotChips(plots, ownedId);
      activeDrawer = null;
      setDrawer('houses');
    },
    setLocationText(txt) {
      rootEl.querySelector('#hud-location').textContent = txt;
    },
    setInteractPrompt(label) {
      const el = rootEl.querySelector('#interact-prompt');
      if (label) {
        el.textContent = label;
        el.classList.add('visible');
        btnTouchInteract.classList.add('available');
      } else {
        el.classList.remove('visible');
        btnTouchInteract.classList.remove('available');
      }
    },
    setHouseQuickbarVisible(show) {
      rootEl.querySelector('#house-quickbar').classList.toggle('visible', !!show);
    },
    isTyping: () => {
      const a = document.activeElement;
      return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
    },
    isModalOpen: () => profileModalOpen,
    setPhoneOpen,
    isPhoneOpen: () => phoneOpen,
    openProfileModal,
    updateProfileDisplay,
    updateHouseUI,
    updateVehicleUI,
    updateEquippedUI,
    updateTimeUI,
    setQualityDisplay(q) {
      selQuality.value = q;
      document.body.classList.toggle('perf-low', q === 'low');
    },
    drawMinimap,
    toast,
  };
}
