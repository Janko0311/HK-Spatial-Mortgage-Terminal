# UI_STATES.md

## Wallet disconnected / session not restored

- Show `Connect Wallet` button.
- Disable application, deposit, borrow, repay, approval and liquidation actions.
- On load, attempt silent reconnect from previously authorised accounts; no banner if none.

## MetaMask missing

- Red banner: "MetaMask not detected. Please install MetaMask."
- All protected actions stay disabled.

## Wrong network

- Warning banner: "Wrong network detected. Please switch to Sepolia Testnet."
- Attempt auto-switch; on code `4902`, offer to add Sepolia.
- `chainChanged` re-runs the Sepolia check; `isConnected` stays false until chain ID is `0xaa36a7`.
- Rejecting the switch keeps the protected state.

## Wallet connected

- Show truncated address, Sepolia ETH balance and chain state.
- Enable protected actions only when the configured contract is ready.
- `accountsChanged` refreshes address/balance; clearing accounts returns to disconnected state.

## Contract address states

- **Not deployed:** drawer shows "Contract not deployed on Sepolia" with a `/deploy` link.
- **Invalid / wrong chain / no bytecode / wrong runtime identity:** show the validation reason; do not mark ready.
- **Ready:** show "Contract ready" with truncated address only after async validation succeeds.

## Region selection

- Highlight the region in the card, top-bar search and 3D scene/GLB.
- Open the analysis card (`RegionInfoCard` on `/spatial`, market/risk cards on `/dashboard`).
- Propagate selection into the mortgage drawer.

## Mortgage drawer

- Show free-input loan, saleable-area slider, income, tenor and down payment.
- Preview monthly repayment, DSR, LTV, health factor, total interest and +100/+200 bps shocks.
- Label the 70% LTV/50% DSR values as enforced **demo policy parameters**, not full HKMA compliance.
- Show derived oracle valuation and freshness; the contract reads its own oracle.
- Before signing, disclose that the HKD loan is internal accounting and no fiat/NFT is transferred.

## Submission and receipt

- `submitting`: disable actions, show spinner and keep the tx hash if available.
- `error`: show user-facing revert reason; if a tx was sent, include its hash and Etherscan link.
- `done`: show app ID, valuation, LTV, DSR, risk score, gas, Etherscan link and tx hash.
- A missing app ID or zero gas must be labelled "unavailable", never rendered as a successful value without qualification.

## Owner console (`/deploy`)

- Show owner address, oracle address, paused state, current rate/threshold parameters and oracle freshness.
- Pending applications can be approved or rejected with a reason code.
- Oracle update form: HKD/ETH (18-decimal WAD) and three region prices.
- Risk parameter update form with bounded inputs.
- Unhealthy active loans display a Liquidate action; the liquidator supplies debt repayment in ETH.

## Collateral and loan states

- After approval, borrower sees required collateral in ETH from `requiredCollateralWei(appId)`.
- Insufficient available collateral disables `Draw Simulated Loan` with an inline reason.
- Active loan shows principal, debt, accrued interest, collateral value and health factor.
- Repay ETH form validates amount > 0 and <= available ETH; full repayment unlocks collateral.
- Liquidated application is terminal; no borrow/repay actions remain.

## Portfolio analytics

- Show loading on initial read, not the "not deployed" empty state.
- Show inline error if validation or Multicall3 read fails.
- Disclose that metrics come from up to 50 paginated on-chain rows and that "TVL" is internal HKD accounting, not escrowed funds.

## Page layout principle

The app must behave like a structured commercial fintech product, not a debug overlay. Required sections: hero, wallet onboarding, spatial visualization, market/trend/portfolio analytics, mortgage flow and deploy console.
