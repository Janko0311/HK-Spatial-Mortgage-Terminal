# PLAN.md — Phased Execution Roadmap

## Phase 1: Cyber HUD Shell & Sepolia Wallet Integration (COMPLETE)

- [x] Commercial-ready fintech landing page shell
- [x] Hero / wallet onboarding, KPI overview, 3D spatial, market intelligence and mortgage CTA sections
- [x] MetaMask + Sepolia validation with user-facing errors
- [x] Procedural Hong Kong 3D model for the dashboard

## Phase 2: Interactive Region Cards & Mortgage Flow (COMPLETE)

- [x] Region Intelligence Card and region selection from card, search and 3D scene
- [x] Bank-style mortgage drawer with free inputs, live repayment/DSR/LTV and stress scenarios
- [x] Browser deployment via MetaMask, no secrets in repo
- [x] Rule-based risk analytics and portfolio metrics

## Phase 3: Spatial View & Blender MCP Asset Upgrade (COMPLETE)

- [x] `/spatial` route with synced region search and selection
- [x] Blender-exported `public/models/hk_hologram_map.glb` loaded by `HologramMap.tsx`
- [x] `/dashboard` deliberately keeps the lightweight procedural map
- [x] Binding drift guard with solc 0.8.26 and CI

## Phase 4: Compliance, Testing & Documentation (COMPLETE)

- [x] `docs/REGULATORY.md`: HKMA, Cap. 163, AMLO/SFC VASP/VATP, PDPO, consumer duties, compliance register and source log
- [x] Node test suite + CI (`npm test`, typecheck, contract verification, build, analytics)
- [x] Deterministic EDA/baseline/rule-risk analytics artifact (`docs/ANALYTICS_ML.md`)
- [x] Challenge retrospective and L2/gas scalability report (`DESIGN.md`)
- [x] White-screen/dev-server incident notes and recurrence guards

## Phase 5: V2 Collateralised DeFi Mechanics (COMPLETE — pending live redeploy)

- [x] `contracts/SpatialMortgageV2.sol`: oracle-derived valuation, LTV/DSR caps, bounded inputs
- [x] Owner approval/rejection with actor and reason/event enrichment
- [x] ETH collateral deposit/withdrawal, simulated loan draw, internal debt ledger
- [x] Interest accrual, ETH repayment, collateral unlock and payable 120%-threshold liquidation (teaching economics; see `docs/CONTRACT_NOTES.md`)
- [x] Two-step ownership, oracle role, pause, bounded parameter updates, pagination
- [x] Regenerated V2 ABI/bytecode bindings and drift guard
- [x] Frontend: deploy console owner flow, drawer deposit/borrow/repay, live portfolio refresh
- [ ] User action: deploy V2 from `/deploy` with MetaMask and record the new address/tx hashes in `docs/FINAL_REPORT.md`

## Phase 6: A-Grade Evidence Pack (IN PROGRESS)

- [x] `docs/FINAL_REPORT.md` consolidates rubric evidence, challenges, regulation, analytics and scalability
- [x] `docs/DEMO_RUNBOOK.md` gives a fail-safe live demo and viva script
- [x] Docs line references and stale V1 claims corrected for the V2 build
- [ ] Capture Sepolia receipts/gas numbers into `docs/FINAL_REPORT.md`
- [ ] Attach route screenshots/GIF and CI/analytics logs before submission
- [ ] Complete legal/PIA/privacy evidence listed in `docs/REGULATORY.md`
- [ ] Add real dataset/model card if targeting an A in MILO (d)

## Explicitly not in scope / future work

- Fiat/stablecoin settlement, ERC-721 title-deed escrow and legal foreclosure
- KYC/AML, sanctions screening and production compliance controls
- Subgraph/indexer for portfolio data beyond the paginated on-chain view
- Trained ML default model with real outcomes, AUC/KS, fairness and drift monitoring
- Hardhat/Foundry runtime test harness (current tests are Node reference/static guards plus live Sepolia UAT)
