# White Screen Fix — Handoff Notes

Date: 2026-11-20
Scope: **white screen only**. No new features, no dependency changes, no contract/workflow work.

> Historical debug snapshot dated 2026-11-20. The current deployable contract is
> `SpatialMortgageV2.sol`; references below to `SpatialMortgage.sol`, the removed root
> `main.tsx`, the old bundle size and the pre-migration Tailwind setup describe the
> project state at the time of the incident and are retained for audit continuity.
> Current deltas are called out inline.

## 1. Symptom

Opening the app showed a blank white screen at `/`.

## 2. Root causes found

1. **Primary cause — empty React entry point.**
   `index.html` loads `/src/main.tsx`, but that file was **0 bytes**. Nothing was ever mounted into `#root`, so the page stayed blank.
   - Note: at the time there was also a stale root-level `main.tsx` containing bootstrap code with root-relative imports; `index.html` never referenced it. That duplicate file has since been removed; the canonical entry is `src/main.tsx`.

2. **Secondary cause — unresolved module in the 3D scene.**
   `src/components/map/RegionMesh.tsx` imported `motion` from `framer-motion-3d`, which is **not in `package.json`**. This made `tsc`/Vite fail to resolve the module, so even after restoring the entry point the app could still fail to load.

3. **TypeScript blockers that prevented a clean build.**
   - `RegionMesh.tsx`: unused `name` prop.
   - `SpatialCanvas.tsx`: unused `useState` import.

## 3. Files modified

### 3.1 `src/main.tsx` — restored (was empty)

Now the canonical React bootstrap, matching what `index.html` expects:

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { Web3Provider } from './context/Web3Context'
import './styles/globals.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Web3Provider>
      <App />
    </Web3Provider>
  </React.StrictMode>
)
```

Why `Web3Provider`: `src/app/App.tsx` calls `useWeb3()` via `TopBar`/`BorrowButton`/`ErrorBanner`, and that hook throws without the provider.

### 3.2 `src/components/map/RegionMesh.tsx` — removed missing dependency

Before:

```tsx
import { motion } from 'framer-motion-3d'
...
<motion.group animate={{ y: ... }} transition={{ type: 'spring', ... }}>
```

After:
- Removed the `framer-motion-3d` import.
- Uses plain R3F `<group>` plus `useFrame` from `@react-three/fiber` (already a dependency) with `THREE.MathUtils.damp` to keep the hover/select lift animation.
- Uses the previously unused `name` prop as the group's `name`, resolving the TS error without changing UI.

Key added code:

```tsx
import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const groupRef = useRef<THREE.Group>(null)

useFrame((_, delta) => {
  if (!groupRef.current) return
  const targetY = hovered || selected ? position[1] + 0.15 : position[1]
  groupRef.current.position.y = THREE.MathUtils.damp(
    groupRef.current.position.y,
    targetY,
    12,
    delta
  )
})

// ...

<group ref={groupRef} name={name} position={position} onClick={...} ...>
```

Rendering logic (terrain box, 80 buildings, selection ring, emissive hover state) is unchanged.

### 3.3 `src/components/map/SpatialCanvas.tsx` — cleanup only

Removed the unused `import { useState } from 'react'`. No JSX changes.

## 4. Verification performed

```bash
npm run build
```

Result before fix: failed with 3 TypeScript errors (`framer-motion-3d`, unused `name`, unused `useState`).

Result after fix: **passes** (`tsc -b && vite build`). Output includes `dist/index.html`, CSS, and JS bundle. Only remaining message is Vite's non-blocking chunk-size warning; the current build is `dist/assets/index-*.js` ~1.75 MB / ~514 kB gzip (Three.js), up from ~1.57 MB at the time of the incident.

Dev-server smoke test:

```bash
npm run dev -- --port 5199
curl -I http://localhost:5199/src/main.tsx          # 200
curl -I http://localhost:5199/src/components/map/RegionMesh.tsx  # 200
```

No Vite transform/resolve errors in the dev log after the fix.

No lint script is configured in `package.json`; `npx tsc -b` and `npm run build` are the authoritative checks for the white-screen issue.

## 5. Project structure

```
spatial-mortgage-terminal/
├── index.html                  # Vite HTML; loads /src/main.tsx  ← real entry
├── package.json                # React 19, Vite 8, Tailwind 4, R3F 9, three, ethers 6, framer-motion; no lint script
├── vite.config.ts              # react() + @tailwindcss/vite plugins
├── tailwind.config.js          # legacy v3-style theme config; Tailwind 4 is loaded by @tailwindcss/vite (see §6)
├── tsconfig*.json              # app / node TS configs; strict unused checks
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── assets/                     # static design assets (hero.png, react.svg, vite.svg)
├── contracts/
│   └── SpatialMortgage.sol     # Solidity contract at the time; removed in `86c39c6`, current file is `SpatialMortgageV2.sol`
├── docs/
│   ├── CONTRACT_NOTES.md
│   ├── REGION_DATA.md
│   ├── UI_STATES.md
│   ├── WEB3.md
│   └── WHITE_SCREEN_FIX_HANDOFF.md  ← this file
├── src/
│   ├── main.tsx                # ✅ FIXED: React root + Web3Provider + globals.css
│   ├── vite-env.d.ts
│   ├── styles/globals.css      # Tailwind import + dark glass/aurora theme
│   ├── app/
│   │   ├── App.tsx             # BrowserRouter: `/`, `/dashboard`, `/spatial`, `/deploy` + global ErrorBanner
│   │   └── providers.tsx       # empty placeholder (unused)
│   ├── styles/
│   │   └── globals.css         # Tailwind directives + dark #090b14 base + .glass-panel / .mono
│   ├── context/
│   │   ├── Web3Context.tsx     # MetaMask connect, Sepolia switch, accounts/chain event handling
│   │   └── UIContext.tsx       # empty placeholder (unused)
│   ├── lib/
│   │   ├── constants.ts        # Sepolia chain id/params, region ids
│   │   ├── format.ts
│   │   ├── mortgage.ts
│   │   └── cn.ts
│   ├── components/
│   │   ├── hud/
│   │   │   ├── TopBar.tsx      # brand + network label + wallet/borrow controls
│   │   │   ├── ErrorBanner.tsx # framer-motion error toast
│   │   │   ├── GlassPanel.tsx  # empty placeholder (unused)
│   │   │   └── NetworkPill.tsx # empty placeholder (unused)
│   │   ├── map/
│   │   │   ├── SpatialCanvas.tsx  # ✅ FIXED: removed unused useState
│   │   │   ├── RegionMesh.tsx     # ✅ FIXED: no framer-motion-3d; useFrame hover lift
│   │   │   ├── regionData.ts      # region keys, positions, colors
│   │   │   ├── TerrainBase.tsx    # empty placeholder (unused)
│   │   │   ├── WaterPlane.tsx     # empty placeholder (unused)
│   │   │   └── SceneLights.tsx    # empty placeholder (unused)
│   │   ├── mortgage/
│   │   │   ├── MortgageDrawer.tsx # right-side drawer shell
│   │   │   ├── MortgageForm.tsx   # empty placeholder (unused)
│   │   │   └── MortgageStats.tsx  # empty placeholder (unused)
│   │   ├── ui/
│   │   │   ├── Badge.tsx          # empty placeholder (unused)
│   │   │   ├── Button.tsx         # empty placeholder (unused)
│   │   │   └── ToastHost.tsx      # empty placeholder (unused)
│   │   └── web3/
│   │       ├── ConnectWalletButton.tsx
│   │       ├── BorrowButton.tsx   # enabled only when connected to Sepolia
│   │       └── WalletInfoPill.tsx # empty placeholder (unused)
│   └── ... (see tree above)
└── dist/                       # build output generated during verification
```

## 6. Deliberately NOT changed (out of scope)

These are observations for the next agent, not white-screen blockers:

- **Duplicate entry file (resolved):** root `main.tsx` was removed after the incident. `index.html` correctly uses `src/main.tsx`; do not recreate a root bootstrap.
- **Empty placeholder files:** `src/app/providers.tsx`, `src/context/UIContext.tsx`, and several `components/**` files are 0 bytes but are not imported anywhere, so they do not affect rendering.
- **Tailwind v4 config (migrated):** `src/styles/globals.css` now uses `@import "tailwindcss";` with `@tailwindcss/vite`; the legacy `@tailwind base/components/utilities` note applied only at the time of the incident. The dark aurora background comes from `globals.css`, so this did not cause the white screen. `tailwind.config.js` remains as a legacy artifact and is not required for the current build.
- **Bundle size warning:** Three.js makes the JS chunk >500 kB. Not a rendering failure.
- **No wallet connected:** `Apply Mortgage (借錢)` starts disabled by design until MetaMask connects on Sepolia.
