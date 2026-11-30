# DESIGN.md — Technical Design, Retrospective and Scalability Report

> COM3115 project report companion. This document describes what is actually built, why
> the simulation boundary exists, what broke during development, and what a production
> system would need. It is analysis, not a claim of production readiness. Regulatory
> claims are qualified in `docs/REGULATORY.md`; contract scope is in
> `docs/CONTRACT_NOTES.md`. Verify current third-party/protocol parameters before
> quoting them in a submission.

---

## 1. Purpose and scope

The app is a **frontend-only, testnet-only** dashboard for exploring Hong Kong mortgage
scenarios. There is no backend, no API key, no custodial service and no real lending. The
only stateful chain interaction is a browser-signed call to a V1 registry contract on
Sepolia. Every market figure is seeded demo data and every risk score is a deterministic
calculation. The design goal is a defensible, readable prototype: the *shape* of a
mortgage product is shown, while every regulated action is deliberately absent.

---

## 2. Architecture and the deliberate simulation boundary

```
Browser
  index.html → src/main.tsx (StrictMode → Web3Provider → App)
      │
      ├── App.tsx route table: / (landing), /dashboard, /spatial, /deploy, * → /
      │      (src/app/App.tsx:10-18)
      │
      ├── DashboardPage.tsx — procedural 3D canvas + cards + MortgageDrawer
      │      (src/app/pages/DashboardPage.tsx:16-84)
      │
      ├── SpatialPage.tsx — real GLB hologram map + RegionInfoCard + MortgageDrawer
      │      (src/app/pages/SpatialPage.tsx:9-59, src/components/map/HologramMap.tsx:24,33)
      │
      ├── Web3Context.tsx — MetaMask state, Sepolia enforcement, provider/signer, errors
       │      (src/context/Web3Context.tsx:28-239)
      │
      └── lib/mortgage.ts — pure calculation functions (no network, no state)
             (src/lib/mortgage.ts:71-258)
                    │
                    ▼
     SpatialMortgage.sol (V1 registry, Sepolia, 185 lines)
     struct :35-48 | events :56-74 | access :76-84 | submit :98-132
     approve :138-149 | reject :154-163 | cancel :168-177 | read :182-184
```

**The boundary is intentional:**

- **V1 registry, not a lending protocol.** `submitApplication` writes self-reported HKD
  integers and a status (`SpatialMortgage.sol:98-132`). `approveApplication` only flips
  status and writes `approvedLoanHKD` (`:138-149`). No ETH, token or fiat is ever held or
  transferred.
- **No underwriting on chain.** The only validation is `downPaymentPercent <= 100`,
  positive income, tenor and loan (`:106-109`). `propertyValueHKD` is optional context
  and may be zero (`:100`, `:118`). There is no oracle, no LTV cap, no DSR check.
- **No production controls.** No KYC/AML, no sanctions screening, no foreclosure, no
  interest accrual, no repayment schedule. See `docs/REGULATORY.md` for the regime map
  and `docs/CONTRACT_NOTES.md` for the contract limitations and threat table.
- **Roadmap is not code.** `SpatialMortgageV2.sol` does **not** exist. Oracle valuation,
  title-NFT escrow, foreclosure and production controls are **proposals only** in
  `docs/CONTRACT_NOTES.md`; no V2 ABI or bytecode is bundled.

Consequences for the viva: the demo cannot be accused of unlicensed lending, custody or
VATP activity, because it performs none of them. It also cannot claim compliance — it is
a simulation.

---

## 3. Data flow — region selection to Sepolia receipt

> Line references to UI components below are from the reviewed snapshot. If a concurrent
> edit shifts them, the named symbol is the durable reference; contract citations are
> stable (`SpatialMortgage.sol` is 185 lines).

1. **Region selection.** Three fixed keys (`hong-kong-island`, `kowloon`,
   `new-territories`) are defined in `src/components/map/regionData.ts:1` and carry
   positions (`:31-50`) and seeded market data (`:53-138`). The dashboard selects from
   `RegionControlCard`, the top-bar search or `SpatialCanvas`; the `/spatial` page selects
   from the GLB map (`HologramMap.tsx:148-196`) or search and keeps `selectedRegion`
   in `SpatialPage.tsx:10` / `DashboardPage.tsx:17`.
 2. **Seeded market data → valuation.** `MortgageDrawer` reads `avgPrice` and
    `mortgageRate` for the selected region (`MortgageDrawer.tsx:163-164`) and multiplies
    a user-adjusted saleable area by price/sq.ft. to get `oracleValuationHKD`
    (`:166`). This is a deterministic estimate, explicitly labelled "simulated appraisal"
    (`:436`); there is no external price feed.
 3. **Valuation → LTV / repayment / risk.** `calculateLtv` (`src/lib/mortgage.ts:127-130`)
    produces LTV; the reference threshold is `LTV_CAP_PERCENT = 70`
    (`MortgageDrawer.tsx:50`) compared at `:168-169`. `calculateRepayment`
    (`mortgage.ts:74-118`) produces monthly payment, total repayment/interest and DSR;
    `rateShockScenarios` (`:166-182`) adds +100/+200 bps stress; `assessRisk`
    (`:184-242`) applies fixed LTV/DSR/health-factor bands to produce a score and band.
    The drawer displays all of this before the user signs (`:412-574`).
 4. **Submission.** With a connected Sepolia signer, a validated contract address and a
    configured contract address, `handleSubmit` (`MortgageDrawer.tsx:182-284`) builds an
    ethers v6 `Contract`, calls
    `submitApplication(region, propertyValue, downPaymentPercent, monthlyIncome, tenorYears, requestedLoan)`
    (`:239-247`), waits for the receipt, parses `ApplicationSubmitted` from the logs to
    recover the app id (`:249-255`), computes gas spent (`:262-263`) and shows a receipt
    with an Etherscan link (`:611-643`).
 5. **Read-back.** `PortfolioAnalyticsCard` validates the address, reads
    `nextApplicationId` (`:48`), then up to 25 `applications(id)` rows (`:54`) and
    aggregates them through `summarizeApplications`
    (`PortfolioAnalyticsCard.tsx:22-77`, `mortgage.ts:244-258`). The card states that TVL
    is a sum of approved HKD figures and no funds are escrowed
    (`PortfolioAnalyticsCard.tsx:148`).

**Honest LTV wording:** the 70% figure is a demo reference threshold, not an HKMA rule
claim and not an on-chain constraint. Any older "cap" phrasing in UI copy should be read
as shorthand for this reference threshold. See `docs/REGULATORY.md` section 8.

---

## 4. Challenges and lessons learned (retrospective)

Sourced only from `docs/WHITE_SCREEN_FIX_HANDOFF.md` and the resolved debug sessions in
`.planning/debug/resolved/`. The handoff notes and the two resolved sessions describe
**different snapshots of the workspace**; they are recorded as separate incidents rather
than merged into a single timeline.

| Incident | Root cause (as recorded) | Fix / lesson | Source |
| --- | --- | --- | --- |
| Dev server would not launch | `vite.config.ts` imported `@tailwindcss/vite`, which was not in `package.json`/lockfile; `ERR_MODULE_NOT_FOUND` aborted config load | Install the first-party Tailwind v4 Vite plugin; lesson: cross-check every bare import in `vite.config.ts` against devDependencies | `.planning/debug/resolved/dev-server-not-launching.md:11-16,58-79`; knowledge-base recurrence guard |
| Blank white page at `/` (snapshot A) | `index.html` loaded `/src/main.tsx`, but that file was 0 bytes, so nothing mounted into `#root` | Restore the canonical bootstrap: `StrictMode → Web3Provider → App` plus `globals.css`; lesson: a clean browser console is not evidence of a healthy app | `docs/WHITE_SCREEN_FIX_HANDOFF.md:12-14,25-45` |
| Blank page would persist after entry restore (snapshot A) | `RegionMesh.tsx` imported `motion` from undeclared `framer-motion-3d` | Remove the missing dependency; use R3F `<group>` + `useFrame` + `THREE.MathUtils.damp` | `docs/WHITE_SCREEN_FIX_HANDOFF.md:16-17,47-87` |
| TypeScript blockers | Unused `name` prop in `RegionMesh.tsx`; unused `useState` import in `SpatialCanvas.tsx` | Use the prop as the group `name`; remove the unused import; lesson: strict `noUnusedLocals` is a real gate | `docs/WHITE_SCREEN_FIX_HANDOFF.md:19-21,60,89-91` |
| Blank page at `/` (snapshot B) | No root `index.html` and no `src/main.tsx`; `/` returned 404 with an empty body, so React never ran | Add Vite HTML entry and React bootstrap; verify with build + `curl` HTTP probes | `.planning/debug/resolved/white-screen-on-home.md:11-13,53-64,69-74` |
| Broken module graph after entry restore (snapshot B) | Six undeclared runtime deps, missing `../lib/constants` re-export, empty `HKLandmass.tsx` and `regionData.ts` | Install dependencies, add re-export, reconstruct region data/mesh; lesson: build errors are a better oracle than a blank viewport | `.planning/debug/resolved/white-screen-on-home.md:57-62,69-73` |
| `useWeb3()` outside provider | `useWeb3` throws `useWeb3 must be used within Web3Provider` (`Web3Context.tsx:193-199`); `App.tsx:22` calls it | Wrap `App` in `Web3Provider` in the bootstrap; lesson: keep the provider boundary intact in `main.tsx` | `docs/WHITE_SCREEN_FIX_HANDOFF.md:45`; `.planning/debug/resolved/white-screen-on-home.md:60` |
| Non-blocking build noise | Three.js pushes JS chunk over the Vite warning threshold | Accepted; warning does not block rendering or build | `docs/WHITE_SCREEN_FIX_HANDOFF.md:101,194` |

**General lesson:** the authoritative checks in this repo are `npx tsc -b`, `npm run build`
and route smoke tests (`AGENTS.md` Verification). `npm run lint` is not configured.

---

## 5. Future scalability

### 5.1 Layer 2 — what actually changes

Moving the registry to an L2 reduces user-perceived gas, but the cost model and trust
model change:

- **Optimistic rollups** assume state roots are valid and allow a challenge window before
  withdrawals are finalised (commonly around seven days — **verify the current network
  parameter**). They are cheap and EVM-equivalent, but introduce sequencer liveness and
  censorship risk plus delayed exit; forced-inclusion/escape-hatch mechanisms mitigate
  but do not remove this.
- **zk rollups** publish validity proofs, so withdrawals can finalise once the proof is
  verified on L1 (subject to prover and verifier design). They avoid the long challenge
  period but currently add proving cost and often retain a centralised sequencer/prover
  in the early stages; **verify the current decentralisation roadmap of any chosen chain**.
- **L1 data fee, calldata vs blobs.** A rollup's fee is roughly L2 execution plus an L1
  data-availability charge. Publishing state diffs as calldata competes with L1 gas; EIP-4844
  blobs provide a separate, cheaper data market with a limited retention window (blobs are
  not permanently available from L1 — **verify current blob parameters**). For this app,
  the write-heavy fields of `Application` (`SpatialMortgage.sol:35-48`, written at
  `:114-127`) dominate calldata, so packing and batching matter more than the choice of
  rollup.

**Migration caveat:** V1 ABI and bytecode are frozen so deployed demo addresses keep
working (`docs/CONTRACT_NOTES.md`). Any L2 deployment is a new contract address plus a
regenerated `src/lib/contract.ts`, not an in-place upgrade.

### 5.2 Gas optimisation — concrete bottlenecks

| Bottleneck | Location | Improvement |
| --- | --- | --- |
| `Application` uses ~11 storage slots: `id` (slot 0), `applicant`+`region` (slot 1), six uint256 value fields (slots 2–7), `status` (slot 8), two timestamps (slots 9–10) | `SpatialMortgage.sol:35-48` | Reorder/pack small fields: `applicant` (20 bytes) + `region` (uint8) + `status` (uint8) can share one slot; `uint64` timestamps and bounded `uint128` HKD amounts allow further compaction. Target ~6–7 slots. Note this changes storage layout and the public getter ABI, so it requires a new deployment and regenerated bindings. |
| Every submission writes most of those slots and pushes to an unbounded array | `SpatialMortgage.sol:114-129` | Packing reduces SSTOREs; bound or paginate the per-user array. |
| Portfolio screen performs up to 25 sequential `eth_call`s (`MAX_ROWS = 25n`) | `PortfolioAnalyticsCard.tsx:9`, loop at `:34-47`, call at `:35` | Replace with a single `multicall3` aggregate or one contract view `getApplications(from, to)`; one round trip instead of 25, and no per-call JSON-RPC latency. |
| No index of historical applications; reads start from id 1 every load | `PortfolioAnalyticsCard.tsx:30-35` | Index events with a subgraph (or an off-chain indexer keyed by `ApplicationSubmitted`, `ApplicationApproved`, `ApplicationRejected`, `ApplicationCancelled` at `SpatialMortgage.sol:56-74`) and query paginated entities. |
| Future batch inputs copied into memory unnecessarily | proposed batch readers | Use `calldata` for external read-only array/bytes parameters; use `memory` only when mutating. Return arrays from `view` functions must be `memory`. |
| Events omit key decision data | `SpatialMortgage.sol:56-74` | Emit the full valuation/down-payment/income/tenor snapshot plus actor and machine-readable reason code (or a hash of the off-chain record for PDPO reasons). Index the fields used for filtering. Adding fields changes the ABI and requires regenerating bindings. |

### 5.3 Indexing and query design

The event stream is the natural audit source, but the current events carry only ids,
region, applicant and requested loan (`SpatialMortgage.sol:56-74`). A subgraph mapping
these events into `Application`, `Applicant` and `Decision` entities would let the UI
query approval rate, average LTV and portfolio totals without scanning storage. The
fixture is small today (25 rows), so this is future work, not a current need; it becomes
necessary when the scan loop at `PortfolioAnalyticsCard.tsx:34-47` hits RPC rate limits.

---

## 6. Threat model / security analysis of V1 (analysis only — no `.sol` changes)

| Finding | Evidence | Impact / assessment |
| --- | --- | --- |
| **Centralised owner** | `owner` set in constructor `SpatialMortgage.sol:86-89`; `onlyOwner` at `:76-79` gates approve/reject at `:138-163` | A single EOA controls all decisions. Compromise or loss of that key means arbitrary approvals/rejections or a permanently stuck approval flow. No multisig, timelock or role separation. |
| **Arbitrary `approvedLoanHKD`** | `approveApplication(uint256 appId, uint256 approvedLoanHKD)` accepts any nonzero value: `SpatialMortgage.sol:138-149` | Owner can approve an amount unrelated to `requestedLoanHKD`, `propertyValueHKD` or income. There is no bound, no LTV check and no audit reason. Acceptable for a demo receipt, unacceptable for a lending decision. |
| **Unvalidated `propertyValueHKD`** | Parameter at `:100`, written verbatim at `:118`; only checks at `:106-109` | Any value, including `0`, is accepted. `calculateLtv` returns 0 for zero valuation (`mortgage.ts:127-130`), so a zero property value can appear as "0% LTV" in derived UI rather than "unknown". |
| **No ownership rotation** | Only constructor sets `owner` (`:86-89`); no `transferOwnership`/`renounceOwnership` anywhere in the 185-line file | The owner address is immutable for the life of the deployment. Key rotation requires deploying a new contract and repointing the UI, which loses the audit continuity of the old address. |
| **Misleading revert reason in `onlyApplicant`** | Modifier checks `applications[appId].applicant == msg.sender` and reverts `"Not application owner"` (`:81-84`); `cancelApplication` then checks `app.id != 0` (`:170`) | For a non-existent id the stored applicant is `address(0)`, so every caller gets `"Not application owner"` rather than "application does not exist"; the `app.id != 0` guard at `:170` is effectively unreachable for a non-owner caller. This misleads debugging and error handling. |
| **Unbounded `getUserApplicationIds`** | Returns the whole dynamic array with no pagination: `SpatialMortgage.sol:182-184` | Gas grows linearly with the user's application count; an address with a long history can push this view past `eth_call` gas limits. A paginated `getUserApplicationIds(user, offset, limit)` avoids this. |
| **Sparse events** | Events at `:56-74` carry ids, region, applicant and requested/approved loan only | Off-chain observers cannot reconstruct income, tenor, down payment or the reason for rejection/approval without reading storage or trusting the frontend. Weak auditability for a compliance narrative. |
| **Reentrancy exposure** | No external calls and no value transfer in any function (`:98-177`); writes only local storage | No reentrancy surface today. A future version that pays out funds or calls an external token/oracle must add checks-effects-interactions and a guard. |
| **Overflow / underflow exposure** | `pragma solidity ^0.8.24` (`:2`) gives checked arithmetic | Arithmetic overflow is compiler-checked; no `unchecked` blocks exist. Risk is logical (arbitrary magnitudes), not arithmetic. |
| **Front-end trust boundary** | `MortgageDrawer.tsx:182-284` parses the receipt client-side and shows gas/loan from local inputs | The receipt is honest about the chain data it parsed, but "Collateral Lock (V2 Preview)" (`MortgageDrawer.tsx:631`) is UI narrative only. Users could mistake preview labels for enforced controls; docs must keep the preview/proposal distinction explicit. |

**Risk conclusion:** for the intended demo, the contract is fit for purpose as an
append-only integer registry. It is not a security baseline for any system holding value.
The highest-priority production fixes are bounded approvals, validated valuations,
multisig ownership with rotation, complete events, paginated reads and a real audit trail.

---

## 7. Test strategy and coverage

**What exists.** `npm test` (`package.json:30`) runs the Node built-in test runner over
`tests/*.test.mjs` — **10 tests, all passing**:

- `tests/contract.test.mjs:32` — bundled ABI function/event surface matches
  `SpatialMortgage.sol`.
- `tests/contract.test.mjs:57` — every Solidity function and event selector is present in
  the bundled bytecode.
- `tests/contract.test.mjs:66` — `REGION_TO_ENUM` order matches the Solidity `Region` enum.
- `tests/mortgage.test.mjs:15,39,49,59,68,78,88` — repayment guards, amortisation
  identities, LTV/health factor, schedule limits, rate shocks, risk bands and portfolio
  aggregation, including the extreme-tenor/rate and effective-loan cases.

**Exact binding verification.** `npm run verify:contract` (`scripts/verify-contract.mjs`)
recompiles `contracts/SpatialMortgage.sol` with solc 0.8.26 `--optimize` and fails if the
generated ABI or creation bytecode differs from `SPATIAL_MORTGAGE_ABI` /
`SPATIAL_MORTGAGE_BYTECODE` in `src/lib/contract.ts`. It runs in CI at
`.github/workflows/ci.yml:19`, so stale bindings cannot be merged silently. CI runs
`npm ci`, `npx tsc -b`, `npm test`, `npm run verify:contract` and `npm run build`
(`:16-20`); `tsc -b` is separate because `npm run build` does not type-check.

**Resilience added.** `ErrorBoundary` (`src/components/hud/ErrorBoundary.tsx`) catches
render-time failures (including GLB/WebGL failures) instead of showing a white screen.
`/spatial` is lazy-loaded at `src/app/App.tsx:9`, and the module-scope GLB preload was
removed from `HologramMap.tsx`; the 13.7 MB model is fetched only on the spatial route,
with a visible progress indicator (`HologramMap.tsx:241`).

**What is not verified.** There is still no Solidity test harness (Hardhat/Foundry), so
access control, revert reasons, status transitions and event emission in
`SpatialMortgage.sol:98-184` are not executed by a test. There is no Sepolia integration
test and no browser/E2E test of the wallet flow.

**Recommended additions:** Solidity unit tests for each state transition and revert case;
a deployed-contract smoke test with a throwaway wallet; UI tests for region → drawer sync;
and a snapshot test of the disclosure wording so "reference threshold" cannot regress
into a false HKMA claim.

---

## 8. AI and data analytics — honest assessment

**Current state: not ML.** `assessRisk` (`src/lib/mortgage.ts:184-242`) is a deterministic
rule-based score. It adds points for LTV bands (`:188-201`), DSR bands (`:202-214`),
health-factor bands (`:216-231`) and a simulated-valuation penalty (`:233-236`), then
clamps to 0–100 and maps to Low/Moderate/Elevated/High (`:238-241`). It has no training
data, no fitted parameters, no validation set and no feedback loop. `RiskAnalyticsPanel`
labels it rule-based and not a credit decision; `docs/REGULATORY.md` says the same. There
is no claim of a predictive default model anywhere in the shipped app.

**What an A-grade analytics track would require** (all future work, none implemented):

| Stage | Work needed |
| --- | --- |
| Dataset | Historical Hong Kong mortgage applications with outcomes (default/repayment), verified valuations, borrower income and obligations, rate history and property-class metadata. Sources would need legal/PDPO clearance and de-identification; the current `regionData.ts:53-138` figures are fictional and unusable for training. |
| Features | LTV, DSR, health factor, tenor, rate, property class, occupancy, borrower obligation count, valuation source and freshness, macro/rate-shock variables. Feature definitions must be versioned and reproducible. |
| Split | Time-based train/validation/test split (not random) to avoid look-ahead leakage; out-of-time holdout for final reporting. |
| Metrics | Discrimination (AUC/KS), calibration (calibration curve / Brier score), stability by segment, and a documented decision threshold tied to business and regulatory constraints — not just accuracy. |
| Fairness | Test for disparate impact across protected or proxy attributes; document mitigation and human override. Bank/fintech lending decisions engage PDPO and fair-treatment duties; `docs/REGULATORY.md` sections 6–7 apply. |
| Backtest | Replay the score against the holdout period, compare with the existing rule-based bands, measure approval-rate and loss implications under +100/+200 bps shocks. |
| Drift | Monitor feature and score distributions (e.g. PSI), valuation-source freshness and approval-rate drift; define retraining triggers and an audit log. |
| Decision integration | Human-in-the-loop review, adverse-action reason codes, model card, version pinning, rollback path and explicit statement that the model does not make the lending decision. Any on-chain use of a score should store a hash/reference, not raw personal data. |

Until that work exists, the correct viva answer is: "our risk score is a transparent,
deterministic rule-based indicator and we do not claim ML or predictive accuracy."
