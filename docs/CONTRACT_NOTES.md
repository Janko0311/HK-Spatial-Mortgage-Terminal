# CONTRACT_NOTES.md

## Contract inventory

| File | Status | Purpose |
| --- | --- | --- |
| `contracts/SpatialMortgage.sol` | **Removed in `86c39c6`** | Former V1 testnet application registry; no longer in the working tree. Retained only in git history and the notes below. Not deployed by the current frontend. |
| `contracts/SpatialMortgageV2.sol` | **Current deployable** | Collateralised mortgage simulation with oracle-derived valuation, bounded underwriting, owner approval, ETH collateral, internal HKD debt, interest, repayment and liquidation. |

V1 is not present in the working tree; do not restore it or point frontend bindings at it. All frontend bindings refer to V2.

---

## V1 historical notes (git history only)

V1 was a 185-line registry. It stored `region`, `propertyValueHKD`, down payment, income, tenor, requested/approved loan and status; emitted four events; and exposed owner-only approve/reject plus applicant cancel. It deliberately held no ETH/token, had no oracle, no LTV/DSR check, no interest, no repayment and no foreclosure (`SpatialMortgage.sol:13-19,98-177` in git history).

Known V1 limitations retained for audit continuity:

- Single immutable EOA owner, no rotation (`owner` at `:50`; constructor `:86-89`; `onlyOwner` `:76-79`).
- Arbitrary owner-supplied `approvedLoanHKD` (`:138-149`).
- Caller-supplied `propertyValueHKD`, possibly zero (`:100`, `:118`).
- Unbounded `getUserApplicationIds` (`:182-184`).
- `onlyApplicant` reverts `"Not application owner"` for non-existent IDs; the `app.id != 0` check at `:170` is unreachable for non-owner callers (`:81-84`).
- Sparse events with no actor/reason (`:56-74`).
- No external calls or value transfers, so no reentrancy surface (`:98-177`).

V1 ABI/bytecode and selector table are no longer bundled in `src/lib/contract.ts`; see git history if the old artifact is needed.

---

## V2 purpose and mechanics

`SpatialMortgageV2` is still a **teaching simulation**, not a production lender. Sepolia ETH is real testnet collateral; the HKD loan is an internal accounting balance. No fiat, stablecoin, ERC-20 or title NFT moves.

### Roles and controls

- `owner`: approvals/rejections, risk parameters, pause, oracle address, two-step ownership transfer.
- `oracle`: `setOracle(hkdPerEthWad, hkiPrice, klnPrice, ntPrice)` with timestamp.
- `whenNotPaused`: blocks new applications, approvals, draws and liquidations; repayment and interest accrual remain available.
- `nonReentrant`: collateral withdrawal, borrow, repay and liquidate. State is updated before ETH transfers.

### Oracle and valuation

- `hkdPerEthWad` uses 18 decimals; 200,000 HKD/ETH is passed as `200000 * 10^18`. Region prices are integer HK$/sq.ft.
- HKD↔ETH conversions account for both the WAD-scaled rate and wei precision: `wei = hkd * WAD * WAD / hkdPerEthWad`, `hkd = wei * hkdPerEthWad / (WAD * WAD)`.
- `propertyValueHKD = pricePerSqFtHKD[region] * areaSqFt`.
- `oracleUpdatedAt` freshness is checked by `submitApplication`, `borrow` and `liquidate` against `ORACLE_MAX_AGE` (30 days).
- The frontend's TS "oracle estimate" is a preview only; the contract value is authoritative at submission.

### Underwriting at submission

`submitApplication(region, areaSqFt, downPaymentPercent, monthlyIncomeHKD, tenorYears, requestedLoanHKD)` validates:

- region is one of the three enum values;
- `100 <= areaSqFt <= 100,000`;
- `downPaymentPercent <= 100`, income > 0 and <= `MAX_INCOME_HKD`, tenor 1..`maxTenorYears` (default 30);
- requested loan > 0 and <= `MAX_LOAN_HKD`;
- oracle fresh;
- effective principal = requested × (100 − down payment)% ;
- `effectivePrincipal / propertyValue <= maxLtvBps` (default 7,000 = 70%);
- approximate monthly payment / income <= `maxDsrBps` (default 5,000 = 50%).

The on-chain monthly payment is a bounded simple-interest approximation: `principal / months + principal * annualRateBps / (10000 * 12)`. The TS amortisation formula in `src/lib/mortgage.ts` is the richer pre-signature preview; the difference is disclosed in the UI.

`riskScore` is stored on each application from LTV/DSR bands and is a rule score, not a trained model.

### Lifecycle

1. `submitApplication` → `Pending`; emits enriched `ApplicationSubmitted`.
2. `approveApplication(appId)` → `Approved`; stores `app.requestedLoanHKD` (LTV/DSR were validated on the reduced `effectivePrincipal` after down payment, so a 100%-down-payment application can still be approved for the full requested loan — known teaching limitation); emits actor, valuation, LTV/DSR/risk.
3. `rejectApplication(appId, reasonCode)` or `cancelApplication(appId)` → terminal states.
4. `depositCollateral()` payable → increases the caller's available Sepolia ETH balance.
5. `requiredCollateralWei(appId)` computes ETH needed at the current oracle rate for `collateralRatioBps` (default 20%); e.g. 100,000 HKD approved at 200,000 HKD/ETH requires 0.1 ETH. The owner console ships with 20,000 HKD/ETH and 120,000/110,000/90,000 HKD/sq.ft. defaults, so set the oracle before a demo.
6. `borrow(appId)` → locks the required ETH, opens `Loan` with internal HKD debt, marks application `Active`.
7. `accrueInterest(loanId)` or any loan action updates simple interest at `annualRateBps` (default 5%, capped at 20%).
8. `repayETH(loanId)` payable → converts ETH to HKD, reduces debt; full repayment unlocks collateral and marks `Repaid`.
9. `liquidate(loanId)` payable → callable when collateral value < `liquidationThresholdBps` of debt (default 12,000 = 120%); liquidator repays debt in ETH and receives locked collateral. With the default 20% `collateralRatioBps` this condition is already true at draw, so the economics are inverted and the call is a teaching simulation only.

Withdrawal of unencumbered collateral is allowed only when the caller has no active loan.

### Reads and events

- `getApplications(fromId, toId)` returns a bounded page (max 50 rows).
- `getUserApplicationIdsPage(user, offset, limit)` avoids the V1 unbounded getter.
- `getLoan(loanId)` returns the loan struct.
- `portfolioTotals()` returns application count, requested/approved sums, active debt and ETH locked.
- Events carry actor, applicant/borrower, valuation, LTV/DSR/risk, collateral, debt and timestamp: `ApplicationSubmitted`, `ApplicationApproved`, `ApplicationRejected`, `ApplicationCancelled`, `CollateralDeposited`, `CollateralWithdrawn`, `LoanIssued`, `InterestAccrued`, `RepaymentMade`, `LoanRepaid`, `LoanLiquidated`, `OracleUpdated`, `ParametersUpdated`, `Paused`, `Unpaused`, `OwnershipTransferStarted`, `OwnershipTransferred`.

---

## V2 threat table

| Area | Behaviour | Assessment |
| --- | --- | --- |
| Reentrancy | Guard + CEI on all ETH-moving functions | No known surface; a future external token/oracle call must preserve ordering. |
| Oracle | Owner role, bounded values, 30-day freshness | Centralised but attributable and stale-guarded. Production needs decentralised/attested feeds. |
| Approval | Owner-only, fixed to validated requested loan | Centralised; mitigated by reason/actor events and bounded amount. No multisig. |
| Overflow | solc 0.8.26 checked math; bounded inputs/rates | No `unchecked` blocks; risk is logical, not arithmetic. |
| Liquidation | 120% of debt threshold; liquidator pays debt in ETH then takes collateral | Default 20% collateral makes the condition true at draw; inverted demo economics, no auction, grace period, legal cure path or title transfer. |
| Privacy | Income/area/valuation on public Sepolia | Fictional data only; production must use hashes/attestations (`docs/REGULATORY.md`). |
| Pause | Blocks new risk actions, not repayment | Prevents new exposure without trapping borrowers. |
| Reads | Bounded views and Multicall3 frontend | Full history still needs an indexer at scale. |

## Binding workflow

After any intentional V2 change:

```bash
npm run generate:bindings
npm test
npm run verify:contract
```

`src/lib/contract.ts` is generated; do not hand-edit `SPATIAL_MORTGAGE_ABI`, `SPATIAL_MORTGAGE_BYTECODE`, `SPATIAL_MORTGAGE_DEPLOYED_BYTECODE` or `SPATIAL_MORTGAGE_RUNTIME_CODE_HASH`. `npm run verify:contract` recompiles V2 with solc `0.8.26 --optimize + viaIR` and fails on ABI/bytecode/runtime-hash drift. CI runs the same gate.

## Demo checklist

- MetaMask on Sepolia (`11155111` / `0xaa36a7`).
- Deploy V2 from `/deploy` and save the address; optional fixed address via `VITE_SPATIAL_MORTGAGE_ADDRESS`.
- Address passes format, chain, code and runtime bytecode-identity checks.
- Oracle fresh; borrower has Sepolia ETH for collateral/gas.
- Submit → owner approve → collateral deposit → borrow → accrue/repay or liquidate → refresh portfolio.
- Region enum: Hong Kong Island 0, Kowloon 1, New Territories 2.

No component of V2 is KYC/AML compliant, audited or suitable for mainnet value.
