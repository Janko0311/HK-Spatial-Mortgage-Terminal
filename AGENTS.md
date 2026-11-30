# AGENTS.md

Engineering rules and architecture map for AI agents working in this repo.

## Scope & Guardrails

- **Sepolia teaching demo with real on-chain mechanics**: Commercial-style Hong Kong spatial (3D) mortgage dashboard. No backend server, API keys or secrets. All chain calls are browser-signed on Sepolia; all HKD figures and market prices are simulated.
- **Contract boundary (updated with explicit user approval)**: `contracts/SpatialMortgageV2.sol` is the sole deployable contract. The former V1 registry `contracts/SpatialMortgage.sol` was removed from the working tree in commit `86c39c6` and survives only in git history; do not reintroduce it or claim it is present. Agents may edit V2 and all frontend/docs files.
- **Current focus**:
  - **Phase 3 (Blender MCP)**: the `Spatial` link (`/spatial`) renders `public/models/hk_hologram_map.glb` via `HologramMap.tsx`; `/dashboard` deliberately keeps the procedural map.
  - **Phase 5 (DeFi mechanics)**: V2 adds oracle-derived valuations, ETH collateral, bounded LTV/DSR underwriting, owner approval, simulated loan draw, interest accrual, ETH repayment, and liquidation. It is still a testnet teaching simulation, not a production lender.

## Commands

- `npm run dev` — Start Vite dev server (Node 20.19+ or 22.12+)
- `npm run typecheck` / `npx tsc -b` — Strict type-check (`noUnusedLocals`/`noUnusedParameters`)
- `npm test` — Node tests for mortgage math, wallet helpers, frozen V2 ABI/enums and oracle/risk reference equations
- `npm run verify:contract` — Recompile V2 with solc `0.8.26 --optimize + viaIR` and fail on ABI/bytecode/runtime-hash drift
- `npm run generate:bindings` — Recompile V2 and regenerate `src/lib/contract.ts` bindings after an intentional contract change
- `npm run analytics` — Deterministic EDA/baseline report
- `npm run build` — Production bundle to `dist/` (Vite only; does not type-check; Three.js chunk warning is expected)
- *Note*: `npm run lint` is not configured; do not run it.

## Architecture Map

- `index.html` → `src/main.tsx` — Canonical entry (`StrictMode` → `Web3Provider` → `App` + `src/styles/globals.css`).
- `src/app/App.tsx` — `BrowserRouter` (`/`, `/dashboard`, `/spatial`, `/deploy`, fallback → `/`); mounts global `ErrorBanner` via `useWeb3()`.
- `src/app/pages/DashboardPage.tsx` — Owns `selectedRegion` and `drawerOpen`; procedural 3D map plus analytics cards and `MortgageDrawer`.
- `src/app/pages/SpatialPage.tsx` — `/spatial` wrapper for `HologramMap`, `RegionInfoCard` and `MortgageDrawer`.
- `src/components/map/` — R3F canvas, procedural dashboard map, GLB hologram loader and `regionData.ts` (fixed region keys).
- `src/components/dashboard/` — KPI strip, region selector, market intelligence, trend chart, portfolio analytics, risk snapshot and mortgage triggers.
- `src/components/mortgage/MortgageDrawer.tsx` — Free-input loan form; V2 calls: `submitApplication`, `depositCollateral`, `borrow`, `repayETH`; parses the enriched receipt.
- `src/components/web3/ContractDeployer.tsx` — Browser deployment of V2 and the owner console (approve/reject, oracle updates, pause, liquidation, ownership transfer). `setRiskParameters` exists on-chain but has no UI control.
- `src/context/Web3Context.tsx` — `ethers` v6 MetaMask state, Sepolia enforcement, provider/signer and shared errors.
- `src/lib/contract.ts` — Generated V2 ABI + creation bytecode, address helpers, bytecode-identity check, region→enum map.
- `src/lib/mortgage.ts` — Pure TS reference math mirroring V2 risk bands; still used for pre-signature previews and analytics.
- `src/lib/constants.ts` — Re-exports Sepolia constants from root `constants.ts`.

## Conventions & Known Traps

- **Stack**: React 19, TypeScript, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, R3F 9 + drei, `framer-motion`, `lucide-react`, `ethers` v6. Do not install extra npm packages without explicit user approval.
- **Styling**: Reuse dark glass/aurora classes in `src/styles/globals.css` before custom CSS.
- **Error Handling**: Surface wallet/form errors via `ErrorBanner` or inline UI alerts, never silent `console.error`.
- **Contract/UI sync**: After editing `contracts/SpatialMortgageV2.sol`, run `npm run generate:bindings`, then update tests and docs in the same change.
- **V1 historical only**: `contracts/SpatialMortgage.sol` is not in the working tree (removed in `86c39c6`); only its historical notes in `docs/CONTRACT_NOTES.md` and git history remain. Do not point the frontend at V1 by accident or restore V1 claims in docs.
- **Traps to Avoid**:
  - Ignore intentionally empty placeholder files under `src/`.
  - Keep `Web3Provider` wrapping `App` in `src/main.tsx`.
  - Do not call V1-style `submitApplication(region, propertyValue, ...)`. V2 takes `region, areaSqFt, downPaymentPercent, monthlyIncomeHKD, tenorYears, requestedLoanHKD`.

## Verification

Before concluding any task, run:

1. `npx tsc -b` — 0 errors.
2. `npm test` and `npm run verify:contract` — 0 failures.
3. `npm run build` — clean completion.
4. Smoke-check `/`, `/dashboard`, `/spatial`, `/deploy`; on `/deploy` verify owner console, oracle update, approval, collateral deposit, borrow, repay and portfolio refresh.

## Reference Docs

`PLAN.md` | `DESIGN.md` | `docs/FINAL_REPORT.md` | `docs/DEMO_RUNBOOK.md` | `docs/WEB3.md` | `docs/REGION_DATA.md` | `docs/UI_STATES.md` | `docs/CONTRACT_NOTES.md` | `docs/REGULATORY.md` | `docs/ANALYTICS_ML.md`
