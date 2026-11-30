# UI_STATES.md

## Wallet Disconnected / session not restored
- Show `Connect Wallet` button
- Disable `Apply Mortgage (借錢)` button
- Network pill still visible
- On load, the Web3 layer is specified to attempt a silent reconnect from previously
  authorised accounts (verify the wiring in `src/context/Web3Context.tsx` for a given
  build); no banner is shown if there are none

## MetaMask Missing
- Show red neon banner:
  "MetaMask not detected. Please install MetaMask."
- Keep all protected actions disabled

## Wrong Network
- Show warning/error banner:
  "Wrong network detected. Please switch to Sepolia Testnet."
- Attempt auto-switch; on code `4902`, offer to add Sepolia
- `chainChanged` re-runs the Sepolia check continuously; merely displaying the new chain
  is not enough
- If rejected, keep UI in protected state — `isConnected` stays false until the chain ID
  is `0xaa36a7`

## Wallet Connected
- Show truncated address and Sepolia ETH balance
- Enable `Apply Mortgage (借錢)` trigger
- If accounts are cleared or changed, refresh address/balance and fall back to the
  disconnected state

## Contract Address States
- **Not deployed:** drawer shows "Contract not deployed on Sepolia" with a `Deploy` link to `/deploy`
- **Invalid / wrong chain / no bytecode:** show the validation reason from
  `validateDeployedContractAddress` (`src/lib/contract.ts:356-385`); do not mark the
  contract as ready
- **Ready:** drawer shows "Contract ready" with the truncated address; submission is
  enabled only when connected on Sepolia with a signer

## Region Selected
- Highlight selected region in the card, top-bar search and 3D scene
- Open the right-side analysis card (`RegionInfoCard` on `/spatial`, market card and
  risk snapshot on `/dashboard`) — **implemented, not future work**
- Propagate the selection into the mortgage drawer

## Mortgage Drawer
- Show free-input loan, saleable-area slider, income, tenor, optional down payment
- Show monthly repayment, DSR, LTV, total repayment/interest and rule-based risk band
- The 70% LTV marker is a **demo reference threshold** for a warning only — not an HKMA
  rule claim and not enforced on chain
- Before signing, show the disclosure note that the loan is not constrained by the
  simulated appraisal in V1
- After submission, show the app ID (parsed from `ApplicationSubmitted`), gas spent and
  an Etherscan link; label collateral text as preview/narrative only

## Page Layout Principle
The application should behave like a structured commercial fintech website,
not a debug overlay on top of a blank canvas.

Required primary sections:
1. Hero / product intro (`/`)
2. Wallet onboarding
3. Spatial visualization (procedural on `/dashboard`, GLB on `/spatial`)
4. Market intelligence / trend / portfolio analytics
5. Mortgage CTA / application flow
6. Deploy console (`/deploy`)
