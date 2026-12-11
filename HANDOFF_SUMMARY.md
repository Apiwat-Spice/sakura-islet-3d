# Project Handoff & Chat Summary — Sakura Islet 3D Portfolio

> Share this `.md` file at the start of any new AI chat session to continue building or customizing **Sakura Islet 3D Portfolio** with full context.

## 1. Repository, Live URL & Local Path
- **Live Website:** https://apiwat-spice.github.io/sakura-islet-3d/
- **GitHub Repository:** https://github.com/Apiwat-Spice/sakura-islet-3d (`main` branch, auto-deployed via `.github/workflows/deploy.yml` using GitHub Actions Pages)
- **Local Workspace:** `C:\Users\xkhun\.gemini\antigravity\scratch\sakura-islet-3d`
- **Stack:** Vite 8 + TypeScript + Three.js (vanilla, no heavy UI framework)
- **Build & Dev Commands:**
  - `npm run dev` — Local dev server
  - `npm run build` — TypeScript check (`tsc`) + Vite production bundle (`dist/`, `base: './'`)
  - `npm run preview` — Local production preview server

---

## 2. Architecture & File Map

```text
sakura-islet-3d/
├── .github/workflows/deploy.yml      # Auto-build & deploy to GitHub Pages on push to main
├── public/assets/
│   ├── images/
│   │   ├── ku-cs-kps.png             # Kasetsart University CS Kamphaeng Saen logo
│   │   └── sirindhorn-school.png     # Sirindhorn Ratchawittayalai School logo
│   ├── models/
│   │   ├── rock_moss_set_01/         # Poly Haven CC0 mossy rocks
│   │   ├── rock_moss_set_02/         # Poly Haven CC0 mossy rocks
│   │   ├── shrub_02/                 # Poly Haven CC0 foliage shrubs
│   │   ├── shrub_03/                 # Poly Haven CC0 foliage shrubs
│   │   ├── dead_quiver_branch_01/    # Poly Haven CC0 weathered driftwood branch
│   │   └── japanese_lantern/         # Sketchfab CC BY 4.0 "japanese latern" by Latte113
│   └── textures/
│       ├── bark/                     # Poly Haven CC0 bark_willow PBR maps
│       └── water/waternormals.jpg    # Three.js MIT water ripple normal map
├── src/
│   ├── main.ts                       # Bootstrap, OrbitControls, 6-stage scroll loop, raycasting
│   ├── data/portfolioData.ts         # All real portfolio data (About, Contact, Experience, Projects, Education, Skills)
│   ├── scene/
│   │   ├── sakuraTree.ts             # Procedural S-curve bonsai, instanced 4-season canopy, rear "I Love You" heart carving DecalGeometry
│   │   ├── loadAssets.ts             # Poly Haven rocks, bushes, driftwood + seasonal tint & winter snow shader
│   │   ├── lantern.ts                # Sketchfab Japanese lantern (left of tree), hover/click-to-toggle warm glow (castShadow=false)
│   │   ├── yellowBird.ts             # Animated yellow songbird perched on right inner branch beneath canopy
│   │   ├── water.ts                  # Reflective Three.js Water, seamless Winter ice crust overlay, soft Moon-only ShadowMaterial plane
│   │   ├── dayNight.ts               # Physically-based Sky, twinkling stars, visible full Moon, Sun/Moon shadows, seasonal lighting & PMREM
│   │   ├── particles.ts              # Drifting sakura petals, autumn leaves, winter snowfall, and night fireflies
│   │   ├── seasons.ts                # Season types & smooth interpolation weights (spring, summer, autumn, winter)
│   │   └── cameraTour.ts             # Piecewise Catmull-Rom 6-stage camera choreography (progress 0.0..1.0)
│   └── ui/
│       ├── controlPanel.ts           # Bottom-right auto-hiding Day/Night, Shadow Angle, 4-Season icons, and Free Camera panel
│       ├── portfolioOverlay.ts       # Top timeline map, clip-revealed draggable & 8-edge resizable cards, portal Skills filter, full-screen Skill modal
│       └── styles.css                # Frosted-glass Day/Night adaptive styling & responsive breakpoints
├── CREDITS.md                        # Full CC0 / CC BY 4.0 / MIT asset attribution
├── README.md                         # Public repo overview
└── HANDOFF_SUMMARY.md                # This handoff document
```

---

## 3. Implemented 3D Scene Features
1. **Sakura Bonsai Islet:**
   - Gnarled S-curved trunk & branches textured with Poly Haven `bark_willow` PBR maps and 7 tiered cloud-pruned foliage pads (~2,200 instanced crossed botanical sprays with wind sway and dappled shadows).
   - Hand-scratched `"I Love You"` heart wood carving (`DecalGeometry` + recessed bump map) on the rear unobstructed curve of the trunk `(-0.42, 1.24)`, revealed in Stage 4 (behind the tree).
   - Low mossy rock islet, bushes, left water-edge tuft, and right driftwood branch built from Poly Haven CC0 glTF models.
   - **Japanese Lantern** (`japanese_latern.glb` by Latte113, CC BY 4.0) seated flush via downward raycast on the left of the tree `(-1.14, y, 0.44)`. Clicking it toggles warm emissive paper glow, halo sprite, and soft `PointLight` (`castShadow = false` so no black lantern shadow appears).
   - **Yellow Songbird** perched on the right inner branch `(1.34, y, 0.09)` tucked beneath the pink canopy with breathing, head tilts, and tail flick animations.
2. **Real-Time Day/Night & Reflections:**
   - 24-hour continuous time slider + Dawn / Day / Sunset / Night presets + Auto-Cycle play/pause + Shadow Angle (azimuth) slider.
   - Visible full Moon in the night sky (~12° elevation at `22:30`) casting soft moonlight shadows on the water (`opacity: 0.36` at night via `ShadowMaterial`) while preserving clear planar mirror reflections of the tree, lantern, bird, and moon.
3. **Four Seasons (Smooth Cross-Fade):**
   - **Summer (default):** Crisp bright daylight, vibrant pink sakura blossoms, drifting petals, liquid reflective water.
   - **Spring:** Softer/paler sunlight, misty pastel sky, pale blush blossoms.
   - **Autumn:** Pointed autumn leaf clusters in marigold-orange, terracotta rust, deep burgundy underside, and parchment-cream accents, with drifting autumn leaves and bronze shrubs.
   - **Winter:** Falling snowfall (340 flakes), accumulated snow on upper canopy/branches/rocks, and seamless cracked frozen ice over mirror-clear tree reflections (`distortionScale: 0.018`, ripple time frozen).

---

## 4. Implemented Portfolio & UX Features
1. **6-Stage Scroll Camera Sequence (`src/scene/cameraTour.ts`):**
   - `0.0` **Overview:** Distant low-angle view capturing tree + reflections/shadows (compact original hero badge).
   - `0.2` **About Me:** Zooms left of the Japanese lantern (lantern left, About Me + Contact links on right). Email uses a **Copy** button (`Copied!` feedback) instead of `mailto:`.
   - `0.4` **Experience:** Curved zoom to the yellow bird on the right, Experience card on the left (**National Telecom**, `23 Nov 2026 – 27 March 2027 (4 months)`, Research Assistant Intern — satellite imagery streaming).
   - `0.6` **Projects:** Transitions behind the tree (revealing trunk heart carving) with all 7 real GitHub projects (`PetHealthRecord`, `QrCode Book Physical`, `StudySync`, `Event Ticket Website`, `WebNovel Platform`, `POS Cashier Desktop App`, `Sakura Islet 3D Portfolio`), featuring **Image 2 pagination (`« First ‹ Back 1 2 3 … 7 Next › Last »`)**, **Image 1 bold external-link SVG icons**, summary first without heading, and bulleted Problem & Solution.
   - `0.8` **Education:** Climbs up the trunk near the upper branches with KU CS Kamphaeng Saen (`ku-cs-kps.png`, GPAX 3.29, Expected March 2027) and Sirindhorn Ratchawittayalai School (`sirindhorn-school.png`, GPAX 3.64).
   - `1.0` **Skills:** Spirals upward into a bird's-eye view over the crown with 26 categorized skills, defaulting to **All Categories**, multi-select portal filter dropdown (`Select All` / `Clear`), strict `overflow: hidden` cropping when resized small, and full-screen detail modal on icon click.
2. **Navigation, Scroll Loop & Window Interactions:**
   - Top horizontal timeline map with 6 nodes, enlarged active dot, and smooth progress bar fill.
   - **Scroll Loop:** Scrolling down past `Skills` loops back to `Overview` and sets `hasCompletedCycle = true`. On initial page load (`!hasCompletedCycle`), scrolling up at `Overview` is locked; after completing a cycle, `Overview` can scroll backward into `Skills`.
   - **Free Camera:** Checkbox in the bottom-right auto-hiding panel toggles `OrbitControls` (`Free`) vs. Scroll Tour (`Scroll`). Clicking any station on the top nav map while in Free Camera automatically exits Free Camera and zooms to that stage.
   - **Draggable & Resizable Windows:** Every portfolio card can be dragged and resized from all 8 edges/corners like a desktop window (automatically pinned to explicit `left`/`top` pixel coordinates on first interaction so zero drift or inversion occurs), with a Reset (`↺`) button. Mouse wheel scrolling is dedicated exclusively to 3D camera movement.

---

## 5. Quick Notes for Continuing in a New Chat
- To edit bio, experience, projects, education, or skills: modify **`src/data/portfolioData.ts`**.
- To adjust camera angles or add new stages: modify **`src/scene/cameraTour.ts`** and stage progress values in **`src/data/portfolioData.ts`**.
- To deploy updates: commit and `git push origin main` — GitHub Actions automatically builds and publishes to https://apiwat-spice.github.io/sakura-islet-3d/.
- Portable GitHub CLI is installed locally at `%LOCALAPPDATA%\Programs\gh\bin\gh.exe` (logged in as `Apiwat-Spice`).
