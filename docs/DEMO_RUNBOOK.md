# DEMO_RUNBOOK.md

## Goal

A 7–10 minute fail-safe walkthrough that proves the dashboard, wallet flow and V2 mortgage mechanics without relying on mainnet funds or a backend. Every transaction is browser-signed on Sepolia; HKD figures are simulated.

## Before the demo

- Check `npm run dev` opens at `http://localhost:5173`.
- Run `npx tsc -b`, `npm test`, `npm run verify:contract`, `npm run build` before presenting.
- MetaMask: Sepolia (`11155111` / `0xaa36a7`) with small testnet ETH for gas and collateral.
- Deploy `SpatialMortgageV2.sol` from `/deploy` (or set `VITE_SPATIAL_MORTGAGE_ADDRESS` after deployment).
- Save deployment/action tx hashes in `docs/FINAL_REPORT.md`.
- Keep this document and screenshot copies of the four routes available if the network is unavailable.

## Fail-safe rule

If any live step fails, **stop and explain the observed error**. Do not hide it, retype a fake hash, or claim a transaction succeeded without a receipt. Use the saved screenshots/output CSVs as static evidence and continue with the viva script.

---

## Step 1 — Landing and wallet

1. Open `/`. Show hero, wallet onboarding and route cards.
2. Click `Connect Wallet`.
3. If MetaMask missing: show the install banner and continue with the static screenshot.
4. If on the wrong network: accept the switch/add-network prompt; if rejected, show the wrong-network banner and stop protected actions.
5. Confirm truncated address, Sepolia ETH balance and "Contract ready".

**Say:** "Wallet state is enforced in `Web3Context`; protected actions only unlock when the address and chain ID are both valid."

## Step 2 — Spatial dashboard

1. Open `/dashboard`. Show procedural 3D map, region selector, KPI strip and market cards.
2. Select Hong Kong Island, Kowloon and New Territories. Confirm highlight and metric changes.
3. Open `/spatial`. Show the Blender-exported GLB hologram and region info card.
4. Search a region from the top bar. Confirm the drawer receives the same selection.

**Fallback:** if WebGL is unavailable, use saved route screenshots; the contract demo is independent of the 3D layer.

## Step 3 — Submit an application

1. Open the mortgage drawer. Enter:
   - Region: Hong Kong Island
   - Saleable area: `900`
   - Income: `65000`
   - Down payment: `20`
   - Tenor: `25`
   - Loan: `3800000`
2. Point out the preview: monthly repayment, DSR, LTV, health factor, total interest and +100/+200 bps stress.
3. Explicitly say: "70% LTV / 50% DSR are bounded demo parameters; the HKD loan is internal accounting and no fiat or title NFT is transferred."
4. Click submit and MetaMask-sign `submitApplication`.
5. Record app ID, valuation, LTV, DSR, risk score, gas and tx hash from the enriched receipt.

**Recovery:** if rejected, read the revert reason. Common causes: stale oracle, LTV > 70%, DSR > 50%, invalid region/area/income/tenor/loan or paused contract. Fix inputs or ask the owner to refresh the oracle.

## Step 4 — Owner approval and oracle

1. Switch to the owner wallet on `/deploy`.
2. Show owner address, oracle address, paused state, parameter values and oracle freshness.
3. Update the oracle (HKD/ETH entered as a decimal and scaled once to `hkdPerEthWad` with 18 decimals, plus three region prices) if needed. Record the tx.
4. Find the pending application and click Approve. Record the tx.
5. Optionally show Reject with a reason code on a separate dummy application.

**Say:** "Approval is owner-only and stores the requested loan amount, while LTV/DSR were checked on the amount remaining after down payment; the event carries actor, valuation and risk data." Flag the 100%-down-payment mismatch in `docs/CONTRACT_NOTES.md` if asked.

**Recovery:** wrong wallet → switch accounts; paused → unpause; stale oracle → update; wrong role → use the owner wallet.

## Step 5 — Collateral and borrow

1. Switch back to the borrower wallet.
2. After the Step 4 oracle update, read `requiredCollateralWei(appId)` in the drawer (e.g. 100,000 HKD approved at 200,000 HKD/ETH = 0.100000 ETH at the 20% collateral ratio). The console defaults (20,000 HKD/ETH; 120,000/110,000/90,000 HKD/sq.ft.) would require far more ETH.
3. Sign `depositCollateral()` with enough Sepolia ETH. Show the collateral balance increasing.
4. Click `Draw Simulated Loan` → `borrow(appId)`. Show loan ID, principal, debt and locked collateral.
5. Refresh portfolio metrics.

**Say:** "Collateral is real Sepolia ETH; the HKD debt is an internal accounting balance. Borrow is guarded by status, approval, collateral amount, freshness and reentrancy checks."

**Recovery:** insufficient collateral → deposit more; stale oracle → owner update; wrong status → approve first or use a fresh application.

## Step 6 — Accrue / repay / liquidate

1. Explain that debt is written up on-chain by `accrueInterest(loanId)`, `repayETH(loanId)` or `liquidate(loanId)`; this build has **no UI button** for standalone `accrueInterest`, so the drawer balance updates when repayment/liquidation is signed.
2. Sign `repayETH(loanId)` with a small ETH amount. Show debt reduction and collateral release on full repayment.
3. For liquidation, use a **separate** active loan. The contract check is `collateralValueHKD * 10,000 < debt * 12,000`, so with the default 20% collateral ratio it is already satisfied from draw; no price drop is required. Lowering `hkdPerEthWad` only increases the ETH a liquidator must pay. Any wallet can sign `liquidate(loanId)` from `/deploy` with enough Sepolia ETH.
4. Record liquidation tx and explain that this is a testnet collateral mechanism, not legal foreclosure.

**Recovery:** with default parameters there is no "healthy loan" revert to demonstrate; if a liquidation call fails, read the revert reason (wrong loan ID, already liquidated, insufficient liquidator ETH, stale oracle or paused contract). Do not claim a healthy-loan rejection.

## Step 7 — Portfolio and close

1. Refresh `PortfolioAnalyticsCard`. Explain that metrics come from bounded paginated on-chain reads, with Multicall3 and a sequential fallback.
2. Disclose that "TVL" is internal HKD accounting, not escrowed fiat.
3. Open `/deploy` and show contract address, owner controls and event trail links.
4. Close with the limitations: Sepolia-only, no KYC/AML, centralised demo oracle, not audited.

## 30-second viva answer

> "We built a browser-only Sepolia dApp for Hong Kong spatial mortgage exploration. V2 derives valuation from a bounded oracle and enforces 70% LTV, 50% DSR and 30-year teaching parameters on chain, then adds ETH collateral, internal HKD debt, interest, repayment and liquidation with role-based controls. The 3D layer and analytics are React/TypeScript; all value-moving calls are MetaMask-signed with no backend or secrets. We explicitly label it a simulation: no fiat, title NFT or KYC, a centralised demo oracle and an un-audited contract. Our docs map the regulatory regimes, tests, drift gate and live receipts."

## Evidence capture checklist

- [ ] Deployment address and tx
- [ ] Oracle update tx and values
- [ ] Application submit tx + app ID + valuation/LTV/DSR/risk
- [ ] Approval tx (owner)
- [ ] Collateral deposit tx + ETH amount
- [ ] Borrow tx + loan ID + debt
- [ ] Repay tx + debt reduction
- [ ] Liquidation tx (optional, unhealthy loan only)
- [ ] Portfolio refresh screenshot
- [ ] Gas used and Etherscan links copied to `docs/FINAL_REPORT.md`
