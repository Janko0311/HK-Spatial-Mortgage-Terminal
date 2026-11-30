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
- [ ] **3.1 Terrain & Landmark Modeling** — Blender MCP assets not imported yet
- [ ] **3.2 Export & Replace** — replace procedural landmass/towers with exported models

---

## Phase 4: A-Grade Compliance, Testing & V2 Reference Model (COMPLETE)

- [x] **4.1 Regulatory analysis** — `docs/REGULATORY.md` maps HKMA, Cap. 163, AMLO/SFC, PDPO and consumer duties
- [x] **4.2 Node test suite + CI** — `npm test` and `.github/workflows/ci.yml`
- [x] **4.3 V2 collateralised contract reference** — `contracts/SpatialMortgageV2.sol` (source only; V1 ABI frozen)
- [x] **4.4 Documentation refresh** — README, PLAN and CONTRACT_NOTES match the shipped code
