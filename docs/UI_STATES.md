# UI_STATES.md

## Wallet disconnected / session not restored

- Show `Connect Wallet` button.
- Disable application, deposit, borrow, repay, approval and liquidation actions.
- On load, attempt silent reconnect from previously authorised accounts; no banner if none.

## MetaMask missing

- Red banner: "MetaMask not detected. Please install MetaMask."
- All protected actions stay disabled.

## Wrong network

- Warning banner: "Wrong Network — MetaMask must be on Sepolia Testnet (chain 11155111)."
- `connect()` calls `wallet_switchEthereumChain`; on code `4902` it calls `wallet_addEthereumChain` with the Sepolia params.
- `chainChanged` re-runs the Sepolia check; `isConnected` stays false until chain ID is `0xaa36a7`.
- Rejecting the switch leaves the wallet disconnected.

## Wallet connected

- Show truncated address and Sepolia ETH balance in the top bar.
- Protected actions require a stored contract address (`aura.spatialMortgage.address`) and a signer; runtime bytecode validation is **not** awaited before the "Contract ready" banner appears.
- `accountsChanged` refreshes address/balance; clearing accounts returns to disconnected state.

## Contract address states

- **Not deployed:** drawer shows "Contract not deployed on Sepolia" with a `/deploy` link.
- **Configured address:** drawer shows "Contract ready · <truncated address>" as soon as a signer and stored address exist.
- Validation against the bundled V2 runtime identity happens at submit/deposit/borrow/repay and when `/deploy` loads owner state; a mismatch is shown inline and the action aborts. There is no proactive "invalid address" banner before the first action.

## Region selection

- Highlight the region in the card, top-bar search and 3D scene/GLB.
- Open the analysis card (`RegionInfoCard` on `/spatial`, market/risk cards on `/dashboard`).
- Propagate selection into the mortgage drawer.

## Mortgage drawer

- Show free-input loan, saleable-area slider, income, tenor and down payment.
- Preview monthly repayment, total interest, DSR, LTV, health-factor band and +100/+200 bps shocks from `src/lib/mortgage.ts` and static `regionData.ts` prices, **not** from the contract oracle; the contract re-checks with its own oracle at submit/borrow.
- Label the 70% LTV/50% DSR values as enforced **demo policy parameters**, not full HKMA compliance.
- Before signing, disclose that the HKD loan is internal accounting and no fiat/NFT is transferred.

## Submission and receipt

- `submitting`: disable actions, show spinner and keep the tx hash if available.
- `error`: show user-facing revert reason; decoded application ID is included when present. `sendAction` timeouts do not include the tx hash.
- `done`: show application ID (or `—` if missing), on-chain valuation, LTV/DSR/risk (or `Unavailable`), gas in ETH (renders `0.000000 ETH` when unavailable), Etherscan link and tx hash.

## Owner console (`/deploy`)

- Show owner address, oracle address, paused state, current rate/threshold parameters and `oracleUpdatedAt` freshness.
- Pending applications can be approved or rejected with a reason code.
- Oracle update form: HKD/ETH (18-decimal WAD) and three region prices.
- Liquidation takes a manual loan ID and ETH amount; there is no scanned list of unhealthy loans or health-factor display.
- Two-step ownership transfer (`transferOwnership` / `acceptOwnership`).
- `setRiskParameters`, `accrueInterest`, `withdrawCollateral` and the per-loan getters exist on-chain but have no UI control in this build.

## Collateral and loan states

- After approval, enter an application ID to load `requiredCollateralWei(appId)` from the contract.
- `Deposit Collateral` requires a positive amount; otherwise the button is enabled whenever the contract is ready and no action is pending, even if the amount exceeds the borrower's ETH balance (the transaction will revert).
- `Draw Simulated Loan` calls `borrow(appId)`; it is not proactively disabled by a balance check.
- `Repay ETH` validates amount > 0; it does not check the wallet balance and does not display principal/debt/accrued interest/health factor because `getLoan` and `loanHealthFactorBps` are not called by the UI.
- Liquidated applications are terminal on-chain (`Status.Liquidated` = 6); the UI does not proactively disable borrow/repay, so those calls revert if attempted.

## Portfolio analytics

- Show loading on initial read, not the "not deployed" empty state.
- Show inline error if validation or Multicall3 read fails.
- Metrics come from up to 50 paginated on-chain rows (`getApplications(0,49)`, then `50,99`) via Multicall3 `0xcA11bde05977b3631167028862bE2a173976CA11`; "TVL" is internal HKD accounting, not escrowed funds.

## Page layout principle

The app must behave like a structured commercial fintech product, not a debug overlay. Required sections: hero, wallet onboarding, spatial visualization, market/trend/portfolio analytics, mortgage flow and deploy console.
