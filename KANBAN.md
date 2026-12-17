# KamoteView — Learning Kanban Board

A live board tracking your hands-on coding progress as you build **KamoteView** step by step.

| 📥 To Do | 🔨 Doing | ✅ Done |
| :--- | :--- | :--- |
| Vehicle Physics Overhaul (Tires, Tip-Over, Spinout & Smoke) | Ragdoll Physics Overhaul (Heavy, Rolling & Awkward Poses) | Project Scaffold & Build Setup |
| Real Car Crumple, Camera Shake & Electrics Gone Wrong | Scenario Behaviors & Presets (PH Catalog) | Starter 3D Road & Physics Loop |
| Impact Particle & Debris System | | 3D Orbit & Dashcam Toggle |
| X-Ray Bone-Break View & Slow-Mo Impact Zoom | | Add Road Entities (`simulation.ts` + `presets.ts`) |
| Voice-Acted Comedy AudioManager (`public/audio/`) | | Low-Poly PH Custom Meshes & Child Ragdoll |
| Data-Driven "Kamote" AI & Manual Takeover | | Multi-Lane Road Config & Title Screen Picker |
| PH Weather Presets, Sunlight, Potholes & Flood | | Collision Events, Braking, Crumpling & Telemetry |
| Remaining Procedural PS1 Meshes & Props | | 10-Part Bending & Breakable Ragdoll |
| Entity Spawner & Customizer | | PS1 Retro Visuals + 24 FPS Dashcam + Target POV |
| Optional `.glb` Hero Model Support | | |
| Metro Manila & Filipino Streetscape (Buildings, Poles, Wires & Life) | | |

---

## 🧭 Locked Architecture Blueprint

Settled design decisions from our architecture review:

- **Core Loop (Hybrid):** Auto-pilot scenario playback by default, with an optional Manual Drive / Brake toggle (`WASD` + `Spacebar` brake) to test if a human driver could have avoided the crash.
- **3 Camera POVs + Context-Aware Audio:**
  - **3D Orbit (60 FPS)** → plays both/random voice reactions
  - **Driver Dashcam POV (24 FPS)** → plays Driver voice reactions
  - **Target / Pedestrian POV** (tracks the target's head—including ragdoll tumbling!) → plays Target voice reactions
- **Lightweight Pure-WebGL PS1 Look:** `antialias: false`, low internal `dpr` (~0.5), CSS `image-rendering: pixelated`, `flatShading`, and retro dashcam timestamp overlay (zero heavy shaders, faster on mobile).
- **Data-Driven "Kamote" AI:** Optional behavior config directly on `SimEntity` (`jaywalk`, `uturn`, `counterflow`, `suddenStop`, `swerve` + `triggerAtMeters`) so multi-entity scenarios stay clean data arrays in `roads.ts`.
- **PH Environment Presets + Hazard Toggles:** 4 one-click presets (Noon Heat Glare, Night Low-Vis, Heavy Rain, Typhoon Flood) driving `<fog>`, sunlight glare, `surfaceFriction`, and reaction time—plus Potholes & Flood Zone toggles and an optional Advanced drawer.
- **Art Direction (Procedural PS1 Low-Poly JSX):** Finish procedural low-poly meshes for all entities & PH roadside props (electric poles, jeepneys); keep `.glb` optional only for special hero assets.
- **Voice-Acted Audio Pipeline:** Drop custom `.mp3`/`.wav` recordings into `public/audio/driver/` & `public/audio/target/`, map by severity (`light`, `heavy`, `extreme`) in `src/data/audioClips.ts`, and play via a small `AudioManager` with mute + cooldown.

---

## 🔨 Doing

### Ragdoll Physics Overhaul — Heavy, Rolling & Awkward Poses (Step 4 — Scaffold Ready!)

Capsule limb colliders, rounded torso collider, bumper-height launch wiring, and standing rounded head mesh are scaffolded in `EntityBox.tsx`, `HumanMesh.tsx`, and `RagdollBody.tsx`.

**Your Turn (TODO #1–#4):**
- [ ] Tune `RAGDOLL_PHYSICS` (low air drag, high asphalt friction, low bounce) in `ragdollMath.ts` to remove the inflatable balloon feel.
- [ ] Implement bumper-height `computeLimbLaunchVelocity` in `ragdollMath.ts` so low bumpers sweep the legs and fold the body instead of a stiff T-pose.
- [ ] Implement asymmetric `computeLimbFlailSpin` in `ragdollMath.ts` so arms flail across Target POV, legs scissor/roll, and the head rolls sideways.
- [ ] Upgrade the ragdoll head to a `BallCollider` + `icosahedronGeometry` in `RagdollBody.tsx` so it rolls naturally onto its side on the asphalt.

### Scenario Behaviors & Presets (PH Accident Catalog)

- [x] Starter scenario selection (`Road` + `Vehicle` + `Target` + `Speed`) is live on `TitleScreen.tsx` via `roads.ts`.
- [ ] Next: wire data-driven behavior configs for the full 10-scenario list below (after Physics Steps 4–8!).

---

## 📋 Philippine Road Accident Scenario List

Common real-world Philippine road incidents to model with road types, entities, and physics/AI mechanics:

| # | Scenario | Typical Road Type | Entities Involved | Key Physics / AI Mechanic Needed |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Child Running Across Street | Barangay Street (2-Lane) | `sedan` / `scooter` vs `child` | Lateral (`+X` / `-X`) dash triggered by `triggerAtMeters` + swap-on-impact ragdoll |
| 2 | Blind U-Turn Across Lanes | National Highway (4-Lane) | `tricycle_commuter` / `suv` vs `scooter` | Scripted lateral + yaw rotation across center divider into oncoming/fast lane |
| 3 | Counterflow Overtaking on Blind Curve | Provincial Highway (2-Lane) | `van` / `motorcycle_tmx` vs `sedan` | Opposite `+Z` velocity (counterflow) inside the oncoming lane |
| 4 | Lane-Splitting / Blind-Spot Squeeze | Metro Avenue (6-Lane) | `scooter` between `truck` & `suv` | Narrow lateral gap traversal + side-swipe impulse & instability |
| 5 | Heavy Truck Brake Failure | National Highway (4-Lane) | `truck` (5500 kg) vs `sedan` / `tricycle_commuter` | High-mass momentum transfer & multi-vehicle domino collision chain |
| 6 | Slow E-Bike in Fast Inner Lane | National Highway / Metro Ave | `ebike` vs `suv` / `van` | Large speed differential (20 km/h vs 70 km/h) + rear-end impact |
| 7 | Unmarked Roadwork / Construction Barrier | Metro Avenue / Provincial | `suv` / `motorcycle_tmx` vs `barrier` | Low-visibility night/fog `<fog>` + sudden braking distance test |
| 8 | Stray Goat or Dog Darting Out | Provincial Highway (2-Lane) | `motorcycle_tmx` / `sedan` vs `goat` / `dog` | Small low-mass collider causing sudden swerve or rider tumble |
| 9 | Sudden Tricycle / Jeepney Passenger Stop | Barangay / National Highway | `tricycle_commuter` vs following `scooter` | Sudden target deceleration (`speed -> 0`) testing driver reaction time |
| 10 | Flooded Dip & Pothole Hydroplaning | Barangay / Metro Avenue | `sedan` / `ebike` over pothole + flood | Reduced tire friction, upward pothole impulse jolt, and water drag |

---

## 📥 To Do (Physics-First Build Order)

### Step 5 — Vehicle Physics Overhaul (Tires, Tip-Over, Spinout, Swerve & Smoke)
- [ ] Add realistic rubber-tire grip vs lateral slip so vehicles fishtail, spin out, and emit tire screech smoke on heavy impact.
- [ ] Tune narrow-base / high center-of-mass stability so tricycles (and hard-hit cars) realistically tip over and roll on side/corner collisions.
- [ ] Add reactive pre-crash evasive swerve / counter-steer behavior so vehicles visibly try to outmaneuver obstacles instead of driving on rails.

### Step 6 — Real Car Crumple, Camera Shake & Electrics Gone Wrong
- [ ] Replace the placeholder whole-box squash in `EntityMesh.tsx` with real localized front-end deformation (subdivided bumper/hood vertex denting + bent/detached bumper & popped hood scaled by impact force).
- [ ] Add impact camera shake (decaying trauma shake on collision in Dashcam, Target POV, and Orbit).
- [ ] Simulate post-crash "electrics gone wrong": spasming windshield wipers, flickering/shorting headlights & hazard lights, and brief dashcam glitch/cracked-glass overlay.

### Step 7 — Impact Particle & Debris System
- [ ] Spawn instanced low-poly sparks, shattered glass shards, dust puffs, and plastic debris bursting from the collision point (intensity scaled by `peakForceKn`).

### Step 8 — X-Ray Bone-Break Mode & Slow-Mo Impact Zoom
- [ ] Add an X-Ray / Bone-Break toggle rendering a translucent body shell with an internal skeleton that highlights & snaps at the exact `BrokenJoints` fractures.
- [ ] Add a Cinematic Slow-Mo Impact mode that temporarily slows Rapier physics time and smoothly zooms/tracks the flying target right after collision.

### Step 9 — Voice-Acted Comedy AudioManager (`public/audio/`)
- [ ] Create `public/audio/driver/` and `public/audio/target/` folders plus `src/data/audioClips.ts` mapped by crash severity (`light`, `heavy`, `extreme`).
- [ ] Trigger POV-matched funny voice clips on `onCollisionEnter` (Driver in Dashcam, Target in Target POV, both/random in Orbit) with a mute button and cooldown.

### Step 10 — Data-Driven "Kamote" AI & Manual Drive/Brake Takeover
- [ ] Add optional `behavior` (`straight`, `jaywalk`, `uturn`, `counterflow`, `suddenStop`, `swerve`) and `triggerAtMeters` onto `SimEntity` for multi-entity scenarios in `roads.ts`.
- [ ] Add an optional Manual Drive / Brake toggle (`WASD` + `Spacebar`) so players can try to dodge or brake themselves.

### Step 11 — PH Weather Presets, Sunlight, Potholes & Flood
- [ ] 4 one-click Environment Presets (Noon Heat Glare, Night Low-Vis, Heavy Rain, Typhoon Flood) controlling `<fog>`, `directionalLight` glare/shadows, rain particles, `surfaceFriction` traction, and reaction delay.
- [ ] Add Potholes (upward suspension jolt) and Flood Zones (water plane + drag/stalling) toggles plus an optional Advanced tuning drawer.

### Step 12 — Remaining Procedural PS1 Meshes & Props
- [ ] Build procedural low-poly JSX models for `ebike`, `suv`, `van`, `dog`, `goat`, `barrier`, plus PH roadside props (electric poles, parked jeepneys).

### Step 13 — Entity Spawner & Optional `.glb` Hero Models
- [ ] Add `spawnEntity(...)` / `removeEntity(id)` in `useSimStore.ts` for custom sandbox traffic, and optional `useGLTF` loading for special hero assets.

### Step 14 — Metro Manila & Filipino Streetscape (Land, Buildings, Poles, Wires & Ambient Life)
- [ ] Add surrounding ground/land, curbs, sidewalks, and crosswalk markings beyond the asphalt road.
- [ ] Build low-poly Filipino streetscape architecture: sari-sari stores, shophouses, Metro Manila buildings/towers, traffic lights, stop signs, and roadside waiting sheds.
- [ ] Add iconic dense electric poles and tangled overhead utility ("spaghetti") wires lining the street.
- [ ] Populate ambient street life: sidewalk pedestrians, curbside/side-pulling tricycles, parked jeepneys, and background traffic.

---

## ✅ Done

- [x] **Project Scaffold & Build Setup** — Vite, React 19, TypeScript, Tailwind CSS v4, R3F, Drei, Rapier, Zustand.
- [x] **Starter 3D Road & Physics Loop** — Static ground collider, dynamic lane markings, and 60 FPS `useFrame` movement in `EntityBox.tsx`.
- [x] **3D Orbit & Dashcam Toggle** — Free 3D orbit camera + windshield-mounted first-person camera in `Scene.tsx` and `Hud.tsx`.
- [x] **Add Road Entities (Exercise 1)** — All 14 `EntityKind` values and `ENTITY_PRESETS` defined in `simulation.ts` and `presets.ts`.
- [x] **Low-Poly PH Custom Meshes & Child Ragdoll** — Procedural low-poly models (`sedan`, `scooter`, `motorcycle_tmx`, `tricycle_commuter`, `tricycle_cargo`, `truck`, `child`/`pedestrian`) decoupled from Rapier `<CuboidCollider>` plus swap-on-impact `useSphericalJoint` ragdoll.
- [x] **Multi-Lane Road Config & Title Screen Picker** — Interactive Title Screen (`TitleScreen.tsx`) with road presets (2/4/6 lanes), vehicle & speed picker, target picker, quick scenarios, and live 3D preview.
- [x] **Collision Events, Braking, Crumpling & Telemetry** — Pure physics math in `collisionMath.ts`, post-impact emergency braking + crumpling in `EntityBox.tsx` and `EntityMesh.tsx`, and live `ImpactTelemetry.tsx` HUD.
- [x] **10-Part Bending & Breakable Crash-Test Ragdoll** — Per-joint breaking thresholds & scaled tumble spin in `ragdollMath.ts`, 10-part articulated Rapier ragdoll with hinge/ball-and-socket joints & separation impulses in `RagdollBody.tsx`.
- [x] **PS1 Retro Visuals + 24 FPS Dashcam + Target POV** — Pixelated `dpr={0.5}` non-antialiased PS1 canvas, `flatShading` low-poly materials, 60/24 FPS `RetroFrameLimiter` (`cameraMath.ts`), tumbling Target POV ragdoll head camera (`EntityBox.tsx` + `RagdollBody.tsx`), 3-POV HUD switcher, and live `DashcamOverlay` timestamp.
