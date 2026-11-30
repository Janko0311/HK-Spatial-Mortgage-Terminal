# REGION_DATA.md

## Spatial Layout Strategy — two deliberate maps

The project uses **two different 3D representations**, depending on the route:

| Route | Renderer | Model |
| --- | --- | --- |
| `/dashboard` | `SpatialCanvas.tsx` + `HKLandmass.tsx` + `RegionMesh.tsx` | Procedural polygon landmasses and extruded towers; the GLB is used on `/spatial` instead. Not GIS-accurate; lightweight and interactive. |
| `/spatial` | `HologramMap.tsx` | Real Blender-exported GLB at `public/models/hk_hologram_map.glb`, loaded with `useGLTF` (`HologramMap.tsx:24,33`). Named roots `Region_HongKongIsland`, `Region_Kowloon`, `Region_NewTerritories` are reorder/pick targets (`:18-22`). |

Both maps use the same region keys and stay in sync with the rest of the UI.

## Region Positioning (procedural dashboard map)
- **New Territories**: large upper landmass (`regionData.ts:32-37`)
- **Kowloon**: narrower central band between NT and HK Island (`:38-43`)
- **Hong Kong Island**: lower island mass with denser skyline towers (`:44-49`)

## Region keys and seeded data
`RegionKey` is fixed to `hong-kong-island`, `kowloon`, `new-territories`
(`regionData.ts:1`); `REGION_TO_ENUM` maps them to `0/1/2` for the V2 contract enum
(`src/lib/contract.ts`). `REGION_MARKET_DATA` (`regionData.ts:53-138`) holds the
demo price/sq.ft., mortgage rate, trend arrays and demand signals used by the market
card, trend chart and the drawer's simulated appraisal. All figures are fictional demo
data, not an external feed.

## Purpose
- feel recognizably like Hong Kong
- preserve interactivity and fast load on the main dashboard
- keep the procedural scene lightweight
- use the Blender-exported asset where visual fidelity matters (`/spatial`)

## GLB behaviour on `/spatial`
- The model is cloned, centred and oriented so New Territories reads at the top, Kowloon
  in the centre and Hong Kong Island toward the bottom (`HologramMap.tsx:42-118`).
- Selection floats and highlights a region (`:120-146`); click/selection state is
  lifted to `SpatialPage.tsx:10` and shown in `RegionInfoCard`.
- The GLB is a stylised hologram, **not** a survey-accurate GIS boundary or a legal
  property parcel map. Do not present it as authoritative spatial data.

## Future upgrade path
Optional refinements only: better coastline data, stylised district meshes, additional
Blender landmark detail or smaller/further GLB variants. None is required for the demo.
