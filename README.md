# Broohevan RP

A stylized 3D open-world suburban town roleplay game built with **Three.js** and **Vite**.

## Features
- **Open-World Town Map**: Central Town Square with animated fountain, paved road grid with crosswalks, sidewalks, streetlamps, trees, benches, clouds, perimeter hills, and strolling ambient NPCs.
- **6 Enterable Public Buildings**:
  - **Central Bank** (teller lobby, ATM, lockable doors, spinning vault door, gold bars & cash)
  - **Police Station** (flashing siren light bar, reception, lockable holding cell)
  - **Hospital** (red cross emblem, double glass doors, reception, patient beds & monitors)
  - **School** (clock gable, flagpole, classroom chalkboard & desks, mini basketball hoop)
  - **FreshMart Grocery Store** (striped awning, stocked shelves, produce crates, checkout)
  - **Bean & Bloom Cafe** (espresso bar, pastry case, outdoor patio umbrella tables)
- **8 Residential Plots & House Customization**:
  - Click any **Claim Plot** sign (or use the **Houses** menu) to spawn **Modern Minimalist**, **Cozy Suburban**, or **Two-Story Villa** (with walkable staircase & balcony).
  - Customize **doors** (open/close & lock/unlock), **interior lights**, and **wall colors**.
- **Vehicles & Driving Physics**:
  - Spawn a **Sedan**, **Sports Car**, or **Scooter** with custom paint colors.
  - Smooth WASD/Arrow driving, steering wheels, braking lights, **headlights toggle** (`H`), horn (`B`), speedometer, and collisions.
- **Character & Roleplay Tools**:
  - Third-person character with walking, running (`Shift`), jumping (`Space`), drag-to-orbit camera, and scroll zoom.
  - **Roleplay Hotbar (`1`–`4`)**: **Phone** (teleports & remote home controls), **House Keys** (lock/unlock doors), **Flashlight** (dynamic 3D spotlight beam), and **Coffee Cup** (steam particles & sip animation).
  - **RP Profile Editor**: Default name **Qayla** — customize display name, role/job tag (`Citizen`, `Police`, `Doctor`, `Banker`, `Teacher`, `Barista`, `Shopkeeper`, `Student`, `Mayor`, or custom), and shirt/hair/skin colors.
- **Day/Night Cycle & Minimalist HUD**:
  - Instant Day/Night toggle, auto day/night cycle, time-of-day slider, glowing streetlamps & windows at night, live minimap, and procedural Web Audio SFX.

## Run Locally
```bash
npm install
npm run dev
```

Build for production:
```bash
npm run build
```

## Controls
- `WASD` / `Arrow Keys`: Walk or Drive
- `Shift`: Run
- `Space`: Jump (on foot) / Brake (driving)
- `Mouse Drag` / `Scroll`: Rotate Camera / Zoom
- `E` or Click: Interact with doors, vault, plots, vehicles
- `F`: Enter / Exit vehicle
- `H`: Toggle headlights
- `B`: Horn
- `1`–`4`: Equip / use Phone, Keys, Flashlight, Coffee Cup
