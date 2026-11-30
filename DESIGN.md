# DESIGN.md — Technical Design, Retrospective and Scalability Report

> COM3115 project report companion. This document describes what is actually built, why the teaching-simulation boundary exists, what broke during development, and what a production system would need. Regulatory claims are qualified in `docs/REGULATORY.md`; contract scope is in `docs/CONTRACT_NOTES.md`.

## 1. Purpose and scope

The app is a **frontend-driven, Sepolia-only** dApp for exploring Hong Kong mortgage mechanics. There is no backend, API key or custodial service. Chain calls are browser-signed through MetaMask. Market prices, the HKD/ETH rate and the HKD loan balance are simulated; Sepolia ETH is real testnet value used as collateral.

The teaching goal is to show the complete *shape* of a collateralised lending flow — valuation, underwriting, approval, collateral lock, debt accrual, repayment and liquidation — while clearly labelling what is not real: fiat disbursement, legal title transfer, KYC/AML and production compliance.

## 2. Architecture

```
Browser
  index.html → src/main.tsx (StrictMode → Web3Provider → App)
      │
      ├── App.tsx routes: /, /dashboard, /spatial, /deploy, * → /
      │
      ├── DashboardPage.tsx — procedural 3D + cards + MortgageDrawer
      ├── SpatialPage.tsx — GLB hologram map + RegionInfoCard + MortgageDrawer
      ├── DeployPage.tsx — ContractDeployer + owner console
      │
      ├── Web3Context.tsx — MetaMask state, Sepolia enforcement, provider/signer, errors
      ├── lib/mortgage.ts — pure TS preview/reference math
      └── lib/contract.ts — generated V2 ABI/bytecode + address helpers
                    │
                    ▼
      SpatialMortgageV2.sol (Sepolia)
      oracle :setOracle | underwrite :submitApplication | approve :approveApplication
      collateral :depositCollateral/:withdrawCollateral | draw :borrow
      accrue :accrueInterest | repay :repayETH | liquidate :liquidate
      controls :pause/:setRiskParameters/:transferOwnership | reads :getApplications
```

### Simulation boundary

- **Oracle is a bounded demo oracle.** `setOracle` writes `hkdPerEthWad` and three region HK$/sq.ft prices with a timestamp. `submitApplication`, `borrow` and `liquidate` reject stale prices (`ORACLE_MAX_AGE = 30 days`).
- **Underwriting is on chain.** V2 derives valuation from region price × saleable area, caps effective LTV at 70% and approximate DSR at 50%, caps tenor at 30 years, and stores `ltvBps`, `dsrBps` and `riskScore` on the application.
- **Loan is an internal HKD accounting balance.** No fiat/stablecoin/token is sent at draw. The borrower locks Sepolia ETH worth at least `collateralRatioBps` (default 20%) of the approved principal.
- **Repayment is ETH.** `repayETH` converts ETH to HKD using the demo `hkdPerEthWad`; full repayment unlocks collateral. Interest is simple accrual at a bounded owner-set rate.
- **Liquidation is a testnet collateral mechanism.** At collateral value < `liquidationThresholdBps` of debt (default 12,000 = 120%), any wallet can repay the debt in ETH and receive the locked collateral. Because the default `collateralRatioBps` is only 20%, this condition is satisfied from draw; the economics are inverted for a teaching demo and are not legal foreclosure on a Hong Kong property.

## 3. Data flow — region selection to Sepolia receipt

1. Region keys come from `src/components/map/regionData.ts` (`hong-kong-island`, `kowloon`, `new-territories`). Selection is shared between `RegionControlCard`, top-bar search, map meshes/GLB roots, `RegionInfoCard` and `MortgageDrawer`.
2. The drawer previews LTV/DSR/health factor with `src/lib/mortgage.ts` (`calculateLtv:127-130`, `calculateRepayment:74-118`, `rateShockScenarios:166-182`, `assessRisk:184-242`). These are pre-signature references; V2 recomputes bounded values independently.
3. `submitApplication` sends `region`, `areaSqFt`, `downPaymentPercent`, `monthlyIncomeHKD`, `tenorYears`, `requestedLoanHKD`. The contract reads its own oracle price; the frontend does **not** supply property value.
4. The receipt is parsed from the enriched `ApplicationSubmitted` event (valuation, LTV, DSR, risk score) with a tx hash and Etherscan link.
5. The owner approves from `/deploy`; the borrower deposits the required ETH shown by `requiredCollateralWei(appId)` and calls `borrow(appId)`.
6. `accrueInterest`, `repayETH` and `liquidate` emit loan-level events; `PortfolioAnalyticsCard` refreshes from paginated `getApplications(from,to)` rows only (the contract's per-loan getters are not yet called by the UI).

## 4. Challenges and lessons learned (retrospective)

Sourced from `docs/WHITE_SCREEN_FIX_HANDOFF.md` and `.planning/debug/resolved/`. These are separate snapshots and are recorded as separate incidents.

| Incident | Root cause | Fix / lesson |
| --- | --- | --- |
| Dev server would not launch | `vite.config.ts` imported `@tailwindcss/vite` before it was declared | Install the first-party Tailwind v4 Vite plugin; cross-check config imports against devDependencies |
| Blank white page at `/` (snapshot A) | `index.html` loaded `/src/main.tsx`, but the file was empty | Restore `StrictMode → Web3Provider → App` bootstrap; a clean console is not evidence of a healthy app |
| Blank page after entry restore (snapshot A) | `RegionMesh.tsx` imported `framer-motion-3d`, which was not declared | Use R3F `<group>` + `useFrame` + `THREE.MathUtils.damp` |
| TypeScript blockers | Unused `name` prop and unused `useState` import | Strict `noUnusedLocals` is a real gate |
| Blank page at `/` (snapshot B) | No root `index.html`/`src/main.tsx` | Add Vite HTML entry and React bootstrap; verify with build + HTTP probes |
| Broken module graph after entry restore | Six undeclared runtime deps, missing constants re-export, empty map/data files | Install dependencies, add re-export, reconstruct region data/mesh; build errors are a better oracle than a blank viewport |
| `useWeb3()` outside provider | `useWeb3` throws when `Web3Provider` is missing | Keep the provider boundary intact in `main.tsx` |
| Non-blocking build noise | Three.js pushes the JS chunk over the Vite warning threshold | Accepted; warning does not block rendering |

**General lesson:** authoritative checks are `npx tsc -b`, `npm test`, `npm run verify:contract`, `npm run build` and route smoke tests. `npm run lint` is not configured.

## 5. Future scalability

### 5.1 Layer 2

Moving the registry/vault to an L2 reduces gas, but changes the trust model:

- **Optimistic rollups** use challenge windows (often around seven days — verify current parameter) and introduce sequencer liveness/censorship risk plus delayed exits; forced-inclusion/escape hatches mitigate but do not remove it.
- **zk rollups** publish validity proofs, reducing withdrawal delay, but add proving cost and often retain centralised sequencer/prover components in early stages.
- **Calldata vs blobs:** rollup cost is L2 execution plus an L1 data-availability charge; EIP-4844 blobs provide a separate, cheaper market with limited retention. V2's storage writes (application struct, collateral balances, loan struct) dominate calldata.

Migration caveat: V2 ABI/bytecode are frozen for the current deployment. An L2 deployment is a new address plus regenerated bindings, not an in-place upgrade. See the checklist in `docs/DEMO_RUNBOOK.md`.

### 5.2 Gas optimisation

| Bottleneck | Location | Improvement |
| --- | --- | --- |
| Application struct uses many uint256 slots | `SpatialMortgageV2.sol` struct `Application` | Pack `region/status` into one slot, use `uint64` timestamps and bounded `uint128` HKD amounts. Requires new deployment and regenerated ABI/storage layout. |
| Loan struct and per-user arrays | `Loan`, `applicationsByUser`, `borrowerLoanId` | Keep `getApplications(from,to)` and `getUserApplicationIdsPage` bounded; index events off chain for full history. |
| Portfolio fan-out | `PortfolioAnalyticsCard.tsx` | One Multicall3 `aggregate3` call replaces many `eth_call`s; sequential fallback retained. |
| Sparse events | V1 events | V2 events carry actor, valuation, LTV/DSR/risk, collateral and debt deltas, enabling reconstruction without storage scans. |
| Batch reads | future batch readers | Use `calldata` for external array parameters; return arrays from `view` as `memory`. |

### 5.3 Indexing and query design

For more than a handful of rows, a subgraph or off-chain indexer should project `ApplicationSubmitted`, `ApplicationApproved`, `LoanIssued`, `RepaymentMade` and `LoanLiquidated` into `Application`, `Applicant`, `Loan` and `Decision` entities. The current bounded on-chain views are sufficient for the demo but are not a production analytics backend.

### 5.4 Gas benchmark protocol (to fill after deployment)

No Sepolia receipt benchmark has been captured yet. Record for each transaction: network, block number, `receipt.gasUsed`, `receipt.effectiveGasPrice`, calldata byte length, and scenario (base/+100/+200 bps). Add the captured values below before final submission.

| Operation | Static proxy / target | Measured gas | Tx hash |
| --- | --- | --- | --- |
| Deploy V2 | data floor ≈ 21,000 + 200 × creation bytecode bytes | TBD | TBD |
| `submitApplication` | ~10–14 zero→nonzero SSTOREs; target < 500,000 | TBD | TBD |
| `approveApplication` | 2 SSTOREs + event; target < 120,000 | TBD | TBD |
| `depositCollateral` | 1 SSTORE + event; target < 100,000 | TBD | TBD |
| `borrow` | loan creation + status + event; target < 250,000 | TBD | TBD |
| `repayETH` | debt update + transfer; target < 150,000 | TBD | TBD |
| `liquidate` | state clears + two transfers; target < 200,000 | TBD | TBD |

## 6. Threat model / security analysis of V2

| Finding | Evidence | Assessment |
| --- | --- | --- |
| Owner is still a single EOA | `owner` set in constructor; `onlyOwner` gates approval/parameters/pause | Mitigated by two-step transfer and separate oracle role, but not a multisig. Acceptable for a demo, not production. |
| Owner-updated oracle | `setOracle` writes price and timestamp; freshness checked | Bounded and attributable, but centralised. A production system needs a decentralised/attested feed and dispute process. |
| Approval still centralised | `approveApplication` is owner-only | Approval amount is bounded to the validated requested loan; reason codes and actor are emitted. No automated credit decision. |
| Reentrancy | `depositCollateral`, `withdrawCollateral`, `borrow`, `repayETH`, `liquidate` use a guard and CEI ordering | No external calls before state updates; ETH transfers happen last. |
| Arithmetic | solc 0.8.26 checked math, no `unchecked`; bounded inputs and rates | Overflow is not the risk; logic bounds are. |
| Oracle staleness | 30-day max age | Demo choice; a production mortgage product needs much shorter freshness and revaluation triggers. |
| Liquidation economics | Threshold 120%, collateral ratio 20%, simple interest | With 20% collateral the <120% condition is true at draw; the liquidator pays ~100% of debt to take 20% collateral. Teaching simulation only; not an auction, oracle-driven cascade or legal foreclosure. |
| Privacy | Application stores income/area/valuation on public Sepolia | Fictional figures only; production must store hashes/attestations off chain (`docs/REGULATORY.md`). |
| Front-end trust boundary | Receipt parsing and previews are client-side | Contract is authoritative for underwriting; UI labels previews as simulated references. |

**Conclusion:** V2 is fit for a Sepolia teaching demo with real testnet collateral mechanics. It is not audited, insured, KYC-compliant or safe for mainnet value.

## 7. Test strategy and coverage

- `npm test`: mortgage reference math, wallet helpers, V2 ABI/selector/enum checks, oracle/risk reference equations and address validation.
- `npm run verify:contract`: recompiles `contracts/SpatialMortgageV2.sol` with solc 0.8.26 `--optimize + viaIR` and fails on ABI/bytecode/runtime-hash drift.
- CI: `npm ci`, typecheck, test, verify, build, analytics.
- Live UAT: `docs/DEMO_RUNBOOK.md` covers deploy, oracle update, submit, approve, collateral, borrow, repay, liquidate and portfolio refresh.

**Not yet automated:** Hardhat/Foundry runtime tests for every revert/transition and a browser E2E wallet-flow test. These are future work; the current live Sepolia runbook is the behavioural evidence.

## 8. AI and data analytics — honest assessment

`assessRisk` (`src/lib/mortgage.ts:184-242`) is a deterministic rule score, not trained ML. V2 mirrors a bounded subset on chain (`riskScore` stored on `Application`). `npm run analytics` (`scripts/analytics.mjs`) reports EDA, an 8/4 time-ordered naive-vs-linear holdout, affordability stress and rule-risk validation. The naive baseline beats linear regression on every metric; Brier is self-consistency only. See `docs/ANALYTICS_ML.md`.

An A-grade analytics track still needs a real/de-identified dataset with outcomes, train/validation/test and out-of-time holdout, AUC/KS, outcome calibration, fairness, backtesting, drift monitoring, a model card and human override. Until then the correct viva answer is: "our score is a transparent rule-based indicator; our analytics script checks internal coherence and stress behaviour, and we do not claim trained ML or predictive accuracy."
