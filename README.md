# HK Spatial Mortgage Terminal

A commercial-style frontend demo for exploring Hong Kong mortgage scenarios through a spatial (3D) dashboard. Users connect a MetaMask wallet on the Sepolia testnet, pick one of Hong Kong's three major regions, inspect demo market signals, and open a mortgage application drawer.

This is a **frontend-first UI prototype and testnet simulation**. It is not a production lending product: no real underwriting, KYC/AML, collateral enforcement, or fund transfer is performed. All market figures and loan outcomes are illustrative.

## What the app does

- **Landing page (`/`)** — product intro, wallet onboarding, feature overview, and entry into the dashboard.
- **Dashboard (`/dashboard`)** — sidebar navigation, KPI cards, region selector, interactive procedural 3D Hong Kong view, market intelligence card, property trend chart, portfolio analytics, region risk snapshot, and mortgage action card.
- **Spatial page (`/spatial`)** — dedicated holographic-map view backed by a real GLB (`public/models/hk_hologram_map.glb`); region selection from the top-bar search or by clicking the map stays in sync with `RegionInfoCard` and the mortgage drawer.
- **Deploy console (`/deploy`)** — browser-only deployment of the V1 contract; MetaMask signs the transaction, no private key or secrets are stored in the repo.
- **Wallet onboarding** — Connect Wallet via MetaMask; validates and switches to Sepolia automatically, with user-facing errors for missing wallet, rejected requests, and network problems.
- **Region intelligence** — select Hong Kong Island, Kowloon, or New Territories from the region card, the top-bar search, or directly in the 3D scene; the market card, trend chart and risk snapshot update with demo average price, indicative LTV, and demand signal.
- **Mortgage drawer** — free-input loan amount, optional down payment, saleable-area slider, tenor and income inputs, live repayment/DSR/LTV, rule-based risk analytics, rate-shock scenarios, and a signed Sepolia submission receipt when a contract is configured.

Routes are `/`, `/dashboard`, `/spatial`, `/deploy`; unknown routes redirect to `/`. The sidebar also offers a `Mortgage` shortcut to `/dashboard?tab=mortgage`, which opens the drawer.

## Quick start

Requirements:
- Node.js **20.19+** or **22.12+** (Vite 8 requirement)
- npm
- MetaMask browser extension (only needed to exercise the wallet flow)

```bash
npm install
npm run dev              # start the Vite dev server
npm run typecheck        # strict type-check
npm test                 # Node tests (mortgage math + contract static checks)
npm run verify:contract  # recompile V1 and fail on ABI/bytecode drift
npm run analytics        # deterministic demo EDA/baseline analytics artifact
npm run build            # produce dist/
```

### Demo runbook
1. `npm install && npm run dev`, open `http://localhost:5173`.
2. **No-wallet path**: browse `/dashboard`, switch regions, open mortgage drawer, adjust inputs; calculations run locally.
3. **Wallet path**: connect MetaMask on Sepolia; wrong-network prompts switch/rejection UI. Use `/deploy` to deploy V1 or set `VITE_SPATIAL_MORTGAGE_ADDRESS`.
4. **On-chain submission**: submit application in drawer; receipt shows tx hash/block/app ID. V1 stores figures only - no funds/collateral/underwriting.
5. **Report packaging**: include `README.md`, `DESIGN.md`, `docs/REGULATORY.md`, `docs/ANALYTICS_ML.md`, `docs/CONTRACT_NOTES.md`, test/verification output, and screenshots/GIF of key flows.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript 7 |
| Build/dev server | Vite 8 with `@vitejs/plugin-react` and `@tailwindcss/vite` |
| Styling | Tailwind CSS 4, custom glass/aurora styles in `src/styles/globals.css` |
| Routing | React Router 7 (`BrowserRouter` / `Routes`) |
| 3D | React Three Fiber 9, `@react-three/drei`, `three`; GLB via `useGLTF` |
| Animation / icons | Framer Motion, Lucide React |
| Web3 | `ethers` v6 `BrowserProvider`, MetaMask `window.ethereum` |
| Contract source | Solidity `^0.8.24`, `contracts/SpatialMortgage.sol` (V1 registry, Sepolia simulation) |
| Tests | Node built-in test runner (`tests/mortgage.test.mjs`, `tests/contract.test.mjs`) + `npm run verify:contract` |

## Project layout

```text
index.html                  Vite entry; mounts #root via /src/main.tsx
vite.config.ts              React + Tailwind plugins
constants.ts                Shared Sepolia constants and region IDs (re-exported via src/lib/constants.ts)
contracts/
  SpatialMortgage.sol       185-line testnet mortgage-application registry (simulation)
public/models/
  hk_hologram_map.glb       Blender-exported Hong Kong hologram map loaded on /spatial
docs/                       Product, contract and regulatory notes (see below)
tests/mortgage.test.mjs     7 pure-math unit tests
tests/contract.test.mjs     3 offline ABI/bytecode/enum checks
scripts/verify-contract.mjs solc 0.8.26 binding-drift guard
src/
  main.tsx                  React bootstrap: StrictMode -> Web3Provider -> App
  app/
    App.tsx                 BrowserRouter, global error banner, route table
    pages/
      LandingPage.tsx       Marketing/onboarding page
      DashboardPage.tsx     Card-based product layout with procedural 3D map
      SpatialPage.tsx       GLB hologram map + RegionInfoCard + drawer
      DeployPage.tsx        Route wrapper for ContractDeployer
  components/
    dashboard/              KpiGrid, RegionControlCard, MarketIntelligenceCard,
                            PropertyTrendChart, PortfolioAnalyticsCard,
                            RegionRiskSnapshot, MortgageActionCard, RiskAnalyticsPanel
    layout/                 Sidebar and DashboardTopBar (search + borrow trigger)
    hud/                    Error banner
    map/                    SpatialCanvas, HKLandmass, RegionMesh, HologramMap,
                            RegionInfoCard, regionData.ts
    mortgage/               MortgageDrawer
    web3/                   ConnectWalletButton, BorrowButton, ContractDeployer
  context/
    Web3Context.tsx         MetaMask connect, Sepolia switching, account/chain events
  lib/                      contract ABI/bytecode + validation, constants, mortgage math, formatting
  styles/globals.css        Dark theme base and reusable glass/aurora classes
DESIGN.md                   Architecture, retrospective, scalability and threat analysis
```

## Web3 behaviour

- Network target: **Ethereum Sepolia** — chain ID `11155111` / `0xaa36a7`.
- Connection flow: detect `window.ethereum` → request accounts → check chain → switch/add Sepolia if needed → read address, chain ID, and ETH balance with `ethers` v6.
- **Reconnect on load (Web3 layer contract):** the Web3 layer re-attempts a silent reconnect from previously authorised accounts, so a refresh restores the connected state without a new signature prompt.
- **Continuous Sepolia enforcement (Web3 layer contract):** `chainChanged` re-runs the network check (and re-switch where permitted) instead of merely re-reading state; `accountsChanged` refreshes address and balance. `isConnected` is true only when an address is present **and** the chain ID is Sepolia, so a wrong-network session keeps `Apply Mortgage (借錢)` disabled and shows a protected-state banner. Verify the wiring in `src/context/Web3Context.tsx` when auditing a specific build.
- **Contract address validation:** before a configured address is trusted, `validateDeployedContractAddress` (`src/lib/contract.ts:356-385`) checks the address format, the Sepolia chain ID, and that `getCode` returns contract bytecode; wrong-network or empty-code addresses are rejected with a user-facing reason.
- Submission calls `submitApplication(region, propertyValue, downPaymentPercent, monthlyIncome, tenorYears, requestedLoan)` and parses the application ID from the `ApplicationSubmitted` event in the receipt.
- Errors are shown in the shared `ErrorBanner` or inline in the drawer rather than the browser console, for example: MetaMask missing, request rejected, wrong network, or network switch failure.

See `docs/WEB3.md` for the full flow and `docs/UI_STATES.md` for the expected UI states.

## Smart contract

`contracts/SpatialMortgage.sol` is a **testnet-only simulation** of a mortgage application registry. It stores applications (region, property value, down payment, income, tenor, requested/approved loan), tracks `Pending / Approved / Rejected / Cancelled` status, emits events, and exposes owner-only approve/reject plus applicant cancel. It performs no real lending logic: no funds are held, no underwriting is enforced, and `propertyValueHKD` is optional context. The drawer calls it when a deployed address is available and validated; otherwise the same calculations run in simulation-only mode.

`SpatialMortgageV2.sol` does **not** exist. Oracle valuation, title-NFT escrow, foreclosure and production controls are **roadmap ideas only, not implemented** and not wired into the UI. The V1 ABI and bytecode remain frozen so existing deployed addresses keep working. See `docs/CONTRACT_NOTES.md` and `DESIGN.md` before integrating anything.

## Roadmap

From `PLAN.md`:

1. **Phase 1 (complete)** — commercial HUD shell, landing/dashboard split, wallet onboarding, KPI/3D/market/mortgage sections, procedural Hong Kong model, Sepolia validation.
2. **Phase 2 (complete)** — region intelligence card, bank-style mortgage drawer, browser deployment, and rule-based risk analytics.
3. **Phase 3 (in progress)** — `/spatial` holographic-map route is live and loads a real Blender-exported GLB; further asset refinement is optional.
4. **Phase 4 (complete)** — regulatory analysis, Node test suite + CI, and documentation refresh. A V2 collateralised contract was *considered* but is roadmap-only and not implemented.

## Current limitations

- V1 is an uncollateralised application registry; no funds are lent, escrowed or recovered (`docs/CONTRACT_NOTES.md`). Owner approval/rejection is centralized demo admin control.
- The V2 collateralised contract is roadmap-only and not implemented; V1 ABI and bytecode remain frozen.
- Market figures are seeded demo data in `regionData.ts`; portfolio metrics are read live from the deployed V1 registry when configured, but there is no external price feed.
- The dashboard map uses procedural polygons/towers, not GIS-accurate boundaries; the `/spatial` page uses a Blender-exported GLB with named region roots, also not a survey-accurate geospatial model (see `docs/REGION_DATA.md`).
- The 70% LTV figure matches the HKMA headline limit standardised on 16 Oct 2024, but is used here only as a **demo reference threshold** and is not enforced on chain (`docs/REGULATORY.md`).
- No Solidity runtime test framework (Hardhat/Foundry) is installed; Node tests cover pure mortgage math and static contract/ABI guardrails, and `npm run verify:contract` guards against binding drift (`DESIGN.md` section 7).
- Analytics/ML artifact is deterministic and demo-only, with a naive-vs-linear holdout and rule-risk validation (`docs/ANALYTICS_ML.md`); no robust predictive claim.
- Some placeholder files under `src/` are intentionally empty and unused.
- A Vite chunk-size warning from Three.js is expected during build and does not block rendering.

## Documentation

- `PLAN.md` — phased roadmap and current phase
- `DESIGN.md` — architecture, data flow, retrospective, scalability and threat model
- `docs/WEB3.md` — wallet/network contract
- `docs/REGION_DATA.md` — procedural dashboard map vs the `/spatial` GLB
- `docs/UI_STATES.md` — expected UI states for wallet and region interactions
- `docs/CONTRACT_NOTES.md` — V1 scope, threat table and roadmap proposals
- `docs/REGULATORY.md` — Hong Kong regulatory mapping, enforcement and compliance register
- `docs/ANALYTICS_ML.md` — deterministic demo EDA/baseline analytics, limitations
- `docs/WHITE_SCREEN_FIX_HANDOFF.md` — notes from a prior white-screen investigation
