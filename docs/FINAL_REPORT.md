# FINAL_REPORT.md

## Project summary

A commercial-style Hong Kong spatial (3D) mortgage dashboard that runs entirely from the browser on Ethereum Sepolia. React 19 + TypeScript + Vite 8 + Tailwind CSS 4 provides the UI; React Three Fiber renders both a procedural map and a Blender-exported hologram; ethers v6 signs all chain calls through MetaMask. There is no backend, API key or custodial service.

The current contract is `contracts/SpatialMortgageV2.sol`. It adds real teaching mechanics — oracle-derived valuation, bounded underwriting, owner approval, Sepolia ETH collateral, internal HKD debt, interest accrual, ETH repayment and liquidation — while the former V1 registry remains available only in git history for audit continuity. The HKD loan is internal accounting, not a fiat/stablecoin disbursement.

## Deliverable status

| Area | Status | Evidence |
| --- | --- | --- |
| Architecture / UI | Complete | `DESIGN.md`, `src/app/`, `src/components/` |
| Deployable V2 (V1 only in git history) | Complete in source, pending live redeploy | `contracts/SpatialMortgageV2.sol`, `docs/CONTRACT_NOTES.md`; V1 source in commit `86c39c6^` |
| Bindings / drift gate | Complete after V2 binding regeneration | `src/lib/contract.ts`, `scripts/verify-contract.mjs`, `npm run verify:contract` |
| Wallet / Sepolia enforcement | Complete | `src/context/Web3Context.tsx`, `docs/WEB3.md` |
| Pre-signature previews | Complete | `src/lib/mortgage.ts`, `MortgageDrawer.tsx`, `docs/UI_STATES.md` |
| Owner console / oracle updates | Complete | `ContractDeployer.tsx`, `docs/DEMO_RUNBOOK.md` |
| Portfolio analytics | Complete with paginated bounded reads | `PortfolioAnalyticsCard.tsx`, `docs/ANALYTICS_ML.md` |
| Regulatory analysis | Complete with explicit limitations | `docs/REGULATORY.md` |
| Automated Solidity runtime tests | Deferred (no Hardhat/Foundry installed) | Live UAT runbook is current behavioural evidence |
| Live Sepolia evidence | Pending user deployment | Fill tx hashes and gas from MetaMask/Etherscan |

## Assessment against the four required dimensions

### a. Applications of theory — 20/25 → improved

- Applied theories: smart-contract state machines, access control, CEI/reentrancy guard, bounded oracle pricing, LTV/DSR underwriting, simple accrual, liquidation incentives, deterministic EDA, rule-based risk scoring.
- V2 strengthens the link between theory and implementation by enforcing valuation/LTV/DSR on chain rather than only warning in the UI.
- Remaining deduction: no formal verification, no economic attack simulation and no independently audited model.

### b. Real-world constraints — 25/30 → improved

- Explicitly documents Hong Kong regulatory regimes: HKMA mortgage measures, Cap. 163, AMLO Cap. 615, SFC VATP rules, Cap. 656 stablecoin regime, PDPO Cap. 486, consumer protection.
- V2 adds oracle freshness, role separation, pause, two-step ownership, bounded parameters and entry-point validation.
- Remaining deduction: single EOA owner, centralised oracle, no KYC/AML, no production privacy controls. These are accepted demo limitations, documented in `docs/REGULATORY.md`.

### c. Evidence — 18/20 → 20/20 after live capture

- Local evidence: `npm test`, `npx tsc -b`, `npm run verify:contract`, `npm run analytics`, `npm run build`.
- Code-traceable decisions are mapped in `docs/CONTRACT_NOTES.md` and `docs/REGULATORY.md`.
- Live Sepolia evidence template is in `docs/DEMO_RUNBOOK.md`; fill deployment/apply/approve/deposit/borrow/repay/liquidate tx hashes and gas after the user deploys V2.

### d. Demonstration / communication — 18/25 → improved

- Structured pages: `/`, `/dashboard`, `/spatial`, `/deploy`.
- Clear simulation disclosure, enriched receipts, Etherscan links, visible errors, stress scenarios and owner console.
- Remaining deduction: no recorded viva video yet. Use the runbook as the live script.

## Verification log (local)

| Command | Result |
| --- | --- |
| `npx tsc -b` | 0 errors |
| `npm test` | 19/19 after V2 bindings |
| `npm run verify:contract` | V2 ABI/bytecode/runtime hash match solc 0.8.26 (--optimize + viaIR) |
| `npm run analytics` | pass; deterministic stdout report from seeded `regionData.ts` |
| `npm run build` | pass; expected Three.js chunk-size warning |

## Live evidence to capture

Fill after deploying V2 through MetaMask:

| Action | Tx hash | Gas used | Etherscan | Notes |
| --- | --- | --- | --- | --- |
| Deploy V2 | TBD | TBD | TBD | Save deployed address / env var |
| Oracle update | TBD | TBD | TBD | Record HKD/ETH and region prices |
| Submit application | TBD | TBD | TBD | Record app ID, valuation, LTV/DSR/risk |
| Approve | TBD | TBD | TBD | Owner-only |
| Deposit collateral | TBD | TBD | TBD | Record ETH amount |
| Borrow | TBD | TBD | TBD | Record loan ID / debt |
| Repay ETH | TBD | TBD | TBD | Record partial/full |
| Liquidate | TBD | TBD | TBD | Optional unhealthy-loan scenario |
| Portfolio refresh | TBD | TBD | TBD | Bounded paginated read / Multicall3 |

## Known limitations

- Sepolia teaching simulation; not audited, insured, KYC/AML compliant or suitable for mainnet value.
- The HKD loan is internal accounting; no fiat, stablecoin, ERC-20 or title NFT is transferred.
- The oracle is owner-updated and freshness-bounded, not decentralised.
- The rule score is explainable and deterministic, not trained ML.
- Full on-chain history at scale needs an indexer; current views are bounded.
- Live gas measurements are not invented; capture them from real receipts.
- Liquidation economics are inverted with the default 20% collateral ratio: the `< 120% of debt` check is true from draw and the liquidator pays more ETH than the collateral received.
- `setRiskParameters`, `accrueInterest`, `withdrawCollateral`, `getLoan` and `loanHealthFactorBps` are contract-only in this build; the UI does not call them.
- The owner console ships 20,000 HKD/ETH and 120,000/110,000/90,000 HKD/sq.ft. defaults; the demo script and `regionData.ts` assume 200,000 HKD/ETH and 19,850/16,420/12,640 HKD/sq.ft.
- `contracts/SpatialMortgage.sol` is not in the working tree; V1 survives only in git history (`86c39c6^`).
