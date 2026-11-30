# HK Spatial Mortgage Terminal

A commercial-style Sepolia dApp for exploring Hong Kong mortgage scenarios through a spatial (3D) dashboard. Users connect MetaMask, pick one of three regions, inspect demo market signals, submit an underwritten application, deposit ETH collateral, draw a simulated HKD loan, repay in ETH, and observe liquidation mechanics.

**Teaching simulation, not a production lender.** Market prices and the HKD/ETH rate are seeded/owner-updated demo values, the HKD loan is an internal accounting balance (no fiat or stablecoin is transferred), and no KYC/AML or legal foreclosure exists. Sepolia ETH is real testnet value and is held by the contract as collateral.

## What the app does

- **Landing (`/`)** — product intro, wallet onboarding, feature overview.
- **Dashboard (`/dashboard`)** — procedural 3D Hong Kong view, KPI/market/trend/risk cards, portfolio analytics, owner-independent mortgage drawer.
- **Spatial (`/spatial`)** — GLB hologram map (`public/models/hk_hologram_map.glb`) with region selection synced to `RegionInfoCard` and the drawer.
- **Deploy console (`/deploy`)** — browser-only deployment of `SpatialMortgageV2.sol`, plus an owner console for approvals, oracle updates, pause, liquidation and two-step ownership transfer.
- **Wallet onboarding** — MetaMask detection, Sepolia switch/add, user-facing rejection and wrong-network states, silent reconnect from authorised accounts.
- **Region intelligence** — seeded price/rate/demand data for Hong Kong Island, Kowloon and New Territories; preview LTV/DSR/health factor and +100/+200 bps stress before signing.
- **V2 DeFi flow** — oracle-derived valuation from region price × saleable area; on-chain LTV/DSR caps; owner approval; ETH collateral deposit; simulated loan draw; interest accrual; ETH repayment; payable liquidation using the contract's 120%-of-debt threshold (see Limitations).
- **Receipts** — enriched events provide app ID, gas, valuation, risk score, loan ID and Etherscan link.

Routes are `/`, `/dashboard`, `/spatial`, `/deploy`; unknown routes redirect to `/`. The sidebar `Mortgage` shortcut uses `/dashboard?tab=mortgage`.

## Quick start

Requirements: Node.js **20.19+** or **22.12+**, npm, MetaMask with Sepolia test ETH.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run verify:contract
npm run analytics
npm run build
```

After an intentional V2 contract change:

```bash
npm run generate:bindings
npm test
npm run verify:contract
```

## Demo runbook

1. `npm run dev`, open `http://localhost:5173`, connect MetaMask on Sepolia.
2. Open `/deploy` → **Deploy V2 to Sepolia** → confirm in MetaMask. The address is stored in `localStorage` under `aura.spatialMortgage.address`.
3. In `/deploy`, use **Owner Console** to verify the oracle is fresh; update `HKD/ETH` and region prices if needed.
4. On `/dashboard` or `/spatial`, open the drawer, select a region, enter loan/income/tenor/area/down payment, and submit. High LTV/DSR is rejected by the contract, not merely warned.
5. Return to `/deploy` as the owner: **Approve** the pending application. The borrower then deposits the displayed required ETH collateral and clicks **Draw Simulated Loan**.
6. Use **Repay ETH** in the drawer. With the default 20% collateral ratio the contract's `< 120% of debt` liquidation condition is already satisfied from draw; any wallet can sign **Liquidate** from `/deploy`, but the liquidator pays roughly the full debt in ETH to receive the 20% collateral (teaching simulation only).
7. Refresh `/dashboard` to recompute live portfolio metrics from paginated on-chain application rows.
8. Capture screenshots, tx hashes, CI logs and `npm run analytics` output into `docs/FINAL_REPORT.md` evidence checklist.

See `docs/DEMO_RUNBOOK.md` for the detailed, fail-safe sequence and viva script.

## Tech stack

| Area | Choice |
| --- | --- |
| UI | React 19, TypeScript 7 |
| Build/dev server | Vite 8 with `@vitejs/plugin-react` and `@tailwindcss/vite` |
| Styling | Tailwind CSS 4, custom glass/aurora styles |
| Routing | React Router 7 (`BrowserRouter`) |
| 3D | React Three Fiber 9, `@react-three/drei`, `three`; GLB via `useGLTF` |
| Web3 | `ethers` v6 `BrowserProvider`, MetaMask `window.ethereum` |
| Contract | `contracts/SpatialMortgageV2.sol`, solc `0.8.26 --optimize + viaIR` |
| Tests | Node built-in runner: math, wallet, ABI/selector/oracle reference checks, binding drift guard |

## Smart contract

`contracts/SpatialMortgageV2.sol` is a collateralised application/vault simulation:

- `submitApplication(region, areaSqFt, downPaymentPercent, monthlyIncomeHKD, tenorYears, requestedLoanHKD)` derives property value from the owner-updated region price oracle; enforces area, loan, income, tenor, 70% LTV and 50% DSR caps.
- `approveApplication(appId)` stores `requestedLoanHKD`; LTV/DSR were validated on the amount remaining after down payment, so a 100%-down-payment application can pass while still borrowing the full requested amount (teaching limitation).
- `depositCollateral()` accepts Sepolia ETH; `requiredCollateralWei(appId)` returns the amount needed for a drawn loan.
- `borrow(appId)` locks collateral and opens an internal HKD debt balance; `repayETH(loanId)` reduces debt and unlocks collateral on full repayment.
- `liquidate(loanId)` is payable when collateral value < `liquidationThresholdBps` of debt (default 12,000 = 120%). With the default 20% collateral ratio this holds at draw, so the economics are teaching-only and inverted; see `docs/CONTRACT_NOTES.md`.
- Owner controls: two-step ownership transfer, separate oracle role, pause, bounded parameter updates, enriched events, paginated reads.

`contracts/SpatialMortgage.sol` was the V1 registry; it was removed from the working tree in commit `86c39c6` and is **not** deployed by the current frontend. Its historical scope and limitations are recorded in `docs/CONTRACT_NOTES.md`; V1 source, ABI and bytecode remain in git history only.

## Limitations

- HKD debt is an internal ledger: no fiat, stablecoin, ERC-20 or title-deed NFT is transferred.
- Oracle prices are seeded/owner-updated integers with a freshness window, not an external market feed.
- Monthly payment uses a simple-interest approximation on chain; the TS `calculateRepayment` amortisation is the pre-signature preview reference.
- No KYC/AML, sanctions screening, PIA, legal memo, APR disclosure or complaint channel is implemented (see `docs/REGULATORY.md`).
- Liquidation is a teaching mechanism for testnet ETH collateral, not legal foreclosure on a Hong Kong property; with the default 20% collateral ratio the `< 120% of debt` check is already true at draw and the liquidator pays more ETH than the collateral received.
- `setRiskParameters`, `accrueInterest`, `withdrawCollateral`, `getLoan` and `loanHealthFactorBps` exist on-chain but have no UI control in this build.
- The owner console ships with 20,000 HKD/ETH and 120,000/110,000/90,000 HKD/sq.ft. defaults, while the demo script and `regionData.ts` assume 200,000 HKD/ETH and 19,850/16,420/12,640 HKD/sq.ft.; set the oracle explicitly before a demo.
- Three.js produces a large JS chunk warning; it is expected and non-blocking.

## Documentation

- `PLAN.md` — phased roadmap
- `DESIGN.md` — architecture, challenges, scalability, threat model
- `docs/FINAL_REPORT.md` — graded report and evidence index
- `docs/DEMO_RUNBOOK.md` — step-by-step live demonstration
- `docs/WEB3.md` — wallet/network and V2 call flow
- `docs/REGION_DATA.md` — procedural map vs GLB
- `docs/UI_STATES.md` — wallet and transaction states
- `docs/CONTRACT_NOTES.md` — V1 history + V2 specification and threat table
- `docs/REGULATORY.md` — Hong Kong regulatory mapping and compliance register
- `docs/ANALYTICS_ML.md` — deterministic EDA/baseline analytics
