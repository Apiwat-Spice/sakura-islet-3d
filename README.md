# Sakura Islet 3D

An interactive 3D cherry blossom bonsai islet floating in calm reflective water, built with **Three.js**, **TypeScript**, and **Vite**, using free CC0/MIT 3D assets.

## Features
- **Interactive Camera:** Smooth orbit rotation (360°) and zoom in/out with touch support and water-level clamping.
- **Realistic Day & Night Cycle:** Physically-based atmospheric sky (`Sky` shader), solar & lunar arcs, real-time soft directional shadows (`PCFSoftShadowMap`), dynamic environment lighting (PMREM), starry night sky, glowing moon, and calm mirror water reflections.
- **Auto-Hiding Bottom-Right Config Panel:** Minimal frosted-glass widget with 24-hour time slider, Dawn/Day/Sunset/Night presets, sun azimuth control, and auto-cycle toggle — automatically fades away when idle and reappears when hovering the bottom-right corner.
- **Free Bundled 3D Assets:** Poly Haven CC0 rocks, shrubs, weathered branch, and bark PBR textures + Three.js water ripple normal map (see [CREDITS.md](./CREDITS.md)).

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
