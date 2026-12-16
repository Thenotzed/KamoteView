# KamoteView

A lightweight, browser-based 3D Philippine road traffic & accident simulator featuring **3D Orbit** and **first-person Dashcam** perspectives. Designed as a clean, readable codebase targeting **60 FPS** on both PC and mobile.

---

## Features (Current)

- **3D Orbit & Dashcam View:** Switch between a free 3D overview camera and a windshield-mounted dashcam (`REC • DASHCAM` overlay).
- **Decoupled Physics & Visuals:** Each entity uses one lightweight Rapier `<CuboidCollider>` paired with a swappable visual `<EntityMesh>` for fast performance.
- **Procedural Low-Poly PH Lineup:**
  - **Everyday Sedan** (Vios-style)
  - **Scooter** (Click-style step-through fairing)
  - **Standard Motorcycle** (TMX-style tank & bench seat)
  - **Commuter Tricycle** (Toda-style bike + roofed sidecar cab)
  - **Cargo Tricycle** (Kolong-kolong flatbed & side rails)
  - **Medium Cargo Truck** (Cab-over-engine + closed-van "kaha")
- **Swap-on-Impact Ragdoll:** `child` and `pedestrian` entities stay a single stable box until impact, then swap into a 6-limb `useSphericalJoint` ragdoll inheriting crash momentum.
- **14 Entity Presets:** Real-world meter dimensions, masses (kg), and speeds for `sedan`, `scooter`, `motorcycle_tmx`, `tricycle_commuter`, `tricycle_cargo`, `ebike`, `suv`, `van`, `truck`, `pedestrian`, `child`, `dog`, `goat`, and `barrier`.

---

## Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| Build Tool | Vite | Fast local dev server and production bundler |
| UI & Types | React 19 + TypeScript | HUD overlay and compile-time type safety |
| 3D Engine | Three.js + React Three Fiber + Drei | Declarative 3D scene, lighting, and camera controls |
| Physics | `@react-three/rapier` | WASM rigid-body physics, colliders, and spherical joints |
| State | Zustand | Transient 60 FPS reads (`getState()`) without React re-renders |
| Styling | Tailwind CSS v4 | HUD controls and dashcam overlay |

---

## Folder Structure

```text
src/
├── types/          # TypeScript unions & interfaces (simulation.ts)
├── data/           # Static real-world entity presets (presets.ts)
├── store/          # Zustand simulation store (useSimStore.ts)
├── scene/          # 3D world, road, physics loop & ragdoll
│   └── models/     # Pure visual low-poly meshes (zero physics imports)
└── components/     # 2D HUD overlay (Hud.tsx)
```

---

## Getting Started

```powershell
# Install dependencies
npm install

# Start the local 3D dev server
npm run dev

# Type-check TypeScript
npx tsc --noEmit

# Build for production
npm run build
```

---

## Roadmap

- [ ] Multi-lane road configuration (2 / 4 / 6 lanes, one-way vs. two-way markings)
- [ ] Entity spawner & customizer in the HUD (pick type, lane, Z-position, speed)
- [ ] Collision event logging & post-impact braking/coasting
- [ ] "Kamote" movement behaviors (`straight`, `swerve`, `counterflow`, `jaywalk`)
- [ ] Dashcam HUD telemetry (live km/h speed, timestamp, switchable camera host)
- [ ] Weather, visibility (`<fog>`), sunlight glare, and heat index modifiers
- [ ] Road hazards: surface traction/friction, potholes, and flood zones
- [ ] Optional `.glb` 3D model swaps via `useGLTF`
