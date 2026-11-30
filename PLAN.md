# plan.md - Phased Execution Roadmap

## Phase 1: Cyber HUD Shell & Sepolia Wallet Integration (COMPLETE)

- [x] Build a commercial-ready fintech landing page shell
- [x] Separate the UI into:
  - [x] Hero / wallet onboarding section
  - [x] KPI / overview section
  - [x] 3D spatial visualization section
  - [x] Market intelligence section
  - [x] Mortgage CTA / drawer section
- [x] Keep MetaMask + Sepolia validation with user-facing errors
- [x] Keep procedural Hong Kong 3D model for Phase 1

---

## Phase 2: Interactive Region Cards & Bank-Grade Mortgage Flow (COMPLETE)

- [x] **2.1 Region Intelligence Card**
- [x] **2.2 Bank-Style Mortgage Application Drawer/Modal** (free-input loan, live repayment/DSR, on-chain receipt)
- [x] **2.3 Sepolia Contract Deployment** (browser deploy via MetaMask, no secrets; user-authorized override of the previous locked boundary)
- [x] **2.4 Rule-Based Risk Analytics** (LTV, health factor, amortisation, +100/+200 bps shocks, portfolio metrics)

---

## Phase 3: Spatial View & Blender MCP Asset Upgrade (IN PROGRESS)

- [x] **3.0 Spatial route (`/spatial`)** — dedicated holographic-map page with synced region search and selection
- [x] **3.1 Terrain & Landmark Modeling** — Blender-exported `public/models/hk_hologram_map.glb` is present and loaded on `/spatial` via `HologramMap.tsx` (`useGLTF`, named region roots)
- [x] **3.2 Export & Replace** — `/spatial` uses the GLB instead of the procedural landmass/towers; `/dashboard` deliberately keeps the lightweight procedural map
- [ ] **3.3 Optional asset polish** — further Blender refinement of terrain/landmarks is not required for the demo
- [x] **3.4 Binding drift guard** — `npm run verify:contract` recompiles V1 with solc 0.8.26 `--optimize` and fails on ABI/bytecode mismatch; wired into CI (`scripts/verify-contract.mjs`)

---

## Phase 4: A-Grade Compliance, Testing & Documentation (COMPLETE)

- [x] **4.1 Regulatory analysis** — `docs/REGULATORY.md` maps HKMA, Cap. 163, AMLO/SFC VASP/VATP, PDPO, consumer duties, enforcement, and an owned compliance register
- [x] **4.2 Node test suite + CI** — `npm test` (18 tests: 7 in `tests/mortgage.test.mjs`, 6 in `tests/contract.test.mjs`, 5 in `tests/wallet.test.mjs`) plus `npm run verify:contract` in `.github/workflows/ci.yml`
- [x] **4.3 V2 concepts documented as roadmap, not implemented** — there is **no** `contracts/SpatialMortgageV2.sol`; oracle, title-NFT escrow, foreclosure and production controls are labelled proposals in `docs/CONTRACT_NOTES.md`
- [x] **4.4 Documentation refresh (this change)** — README, PLAN, AGENTS, DESIGN, CONTRACT_NOTES, WEB3, UI_STATES, REGION_DATA and REGULATORY match the shipped code
- [x] **4.5 Post-audit hardening** — error boundary, lazy `/spatial`, GLB preload removal, Web3 session lifecycle, input/address guards, deterministic region mesh, and no false HKMA/escrow claims

### Explicitly not in scope / future work

- Collateralised V2 contract, real oracle, title-NFT escrow, foreclosure (roadmap proposals only)
- Solidity unit tests and a deployed-contract integration test (today: pure-math tests plus offline ABI/bytecode structural checks)
- Production KYC/AML, sanctions screening, PDPO controls and licensing (see the compliance register in `docs/REGULATORY.md`)
- Machine-learning risk scoring (current score is deterministic rule-based; see `DESIGN.md` section 8)
