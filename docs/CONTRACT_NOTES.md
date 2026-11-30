# CONTRACT_NOTES.md

## Contract Purpose
This smart contract is a testnet-only mortgage application registry.

## What it does
- Stores mortgage applications
- Tracks approval/rejection status
- Emits events for frontend UI
- Simulates approved loan amount
- Records a free-form loan amount chosen by the applicant

## What it does NOT do
- No real collateral enforcement
- No production lending logic
- No legal/AML/KYC checks
- No automatic native ETH creation
- No ETH is held or transferred; Sepolia ETH only pays gas

## Loan amount semantics
`requestedLoanHKD` is a free input from the frontend. It is deliberately NOT derived
from `propertyValueHKD` or the down payment. `propertyValueHKD` is optional context
and may be `0`. This means a tiny Sepolia gas spend can record any loan figure, small
or arbitrarily large, which is the intended demo behaviour.

## Deployment (browser-only, no secrets)
1. Connect MetaMask to Sepolia (`0xaa36a7`).
2. Open `/deploy` (sidebar "Deploy" link).
3. Click "Deploy to Sepolia" and confirm in MetaMask.
4. The deployed address is saved to `localStorage` under
   `aura.spatialMortgage.address` and reused by the mortgage drawer.
5. "Forget" clears the stored address.
6. For a fixed demo address, set `VITE_SPATIAL_MORTGAGE_ADDRESS` in a local `.env` file.
   `readStoredContractAddress()` prefers the stored address and falls back to this value,
   so CI and shared demo environments work without browser deployment.

No private key is stored in the repo. Hardhat/Foundry are intentionally not used.

## Regenerate the frontend bindings
The ABI and creation bytecode live in `src/lib/contract.ts`. After editing
`contracts/SpatialMortgage.sol`, recompile and regenerate that file:

```sh
npx --yes solc@0.8.26 --abi --bin --optimize \
  -o /tmp/spatial-mortgage-solc contracts/SpatialMortgage.sol
```

Copy the generated `.abi` and `.bin` into `SPATIAL_MORTGAGE_ABI` and
`SPATIAL_MORTGAGE_BYTECODE` in `src/lib/contract.ts`.

The V2 reference contract can be compiled the same way:

```sh
npx --yes solc@0.8.26 --abi --bin --optimize \
  -o /tmp/spatial-mortgage-v2-solc contracts/SpatialMortgageV2.sol
```

`SpatialMortgageV2.sol` is **not** wired into the frontend yet; the V1 ABI and bytecode
remain frozen so existing deployed addresses keep working.

## Frontend Debug Checklist
- Wallet connected to Sepolia
- Contract address present in localStorage (`/deploy` shows "Contract ready")
- ABI matches deployed contract
- User has testnet ETH for gas
- Function arguments follow contract types (uint256 values are BigInts)
- Region enum values match frontend mapping (HK Island 0, Kowloon 1, NT 2)

## V1 Current Limitations (Testnet Simulation)
`SpatialMortgage.sol` is an **uncollateralized application ledger**, not a lending
protocol. It records applications and statuses; it does not create, secure, or
recover a loan:

- **Self-reported figures:** `propertyValueHKD` and `requestedLoanHKD` are supplied
  verbatim by the frontend. There is no independent valuation, no appraisal feed,
  and no on-chain check tying the loan to a verified property value. The contract
  only validates non-zero/percent bounds (see `submitApplication`), so any HKD
  figure can be recorded for a minimal gas cost.
- **No funds are escrowed:** no ETH, stablecoin, or fiat-equivalent value is held by
  the contract. `approveApplication` merely sets `status = Approved` and writes
  `approvedLoanHKD`; no disbursement occurs, and Sepolia ETH only pays gas.
- **No collateral lock or foreclosure:** there is no property title representation,
  no collateral transfer into the contract, and no foreclosure/repossession path.
  There is no repayment schedule, missed-installment tracking, grace period, or
  recovery mechanism, so a default has no on-chain consequence. Ownership checks
  (`onlyOwner`, `onlyApplicant`) only gate status changes, not assets.

These limits are intentional for the frontend-only Sepolia demo and must not be
interpreted as production underwriting, legal compliance, or asset backing.

## V2 Collateralised Reference Implementation
`contracts/SpatialMortgageV2.sol` is a **separate, source-only reference implementation**
of the controls that V1 lacks. It compiles with solc 0.8.26 and is intentionally not
deployed by the current UI. It introduces:

- an ERC-20 settlement token pool with `fundPool` / `withdrawLiquidity`;
- oracle-attested valuations with a freshness window (`attestValuation`);
- on-chain LTV enforcement at `maxLtvBps` (default 7000 = 70%);
- ERC-721 collateral escrow on `createLoan` and release on full repayment;
- simple interest accrual, `repay`, and `outstandingDebt`;
- default detection after `dueDate + gracePeriod`, `foreclose`, English auction
  (`placeBid`, `settleAuction`), surplus return and shortfall tracking;
- owner/oracle/liquidator roles, pause switch, and a reentrancy guard.

It is still a teaching implementation, not a production system: it assumes a compliant
settlement token and title NFT exist, and it does not implement KYC, sanctions screening,
legal foreclosure, or a price oracle network. The points below describe the remaining
production work.

### Trusted Valuation Oracle
- Replace self-reported values with an off-chain appraisal: Hong Kong RVD/
  Lands Department transaction data plus a bank or licensed surveyor valuation
  feed, delivered on-chain via a Chainlink-style oracle or a verified appraiser
  signature (`ECDSA.recover`) with a freshness (`timestamp`) check.
- The contract derives the maximum loan from the attested valuation and enforces
   a strict LTV cap on-chain, using the **70% reference cap in this demo** (the real
   limit depends on property class and borrower profile — see `docs/REGULATORY.md`),
   reverting any drawdown whose loan/valuation ratio exceeds the cap. V2 implements
   this with `maxLtvBps` and a valuation-staleness window; a production system would
   also add a revaluation trigger for material market moves.

### ERC-721 Property Title Deed & Escrow
- V2 already implements the escrow mechanics against an externally supplied ERC-721;
  the remaining work is the legal wrapper and token standard choices below.
- Represent each legal property title deed as an **ERC-721 NFT** backed by a
  special-purpose vehicle (SPV)/legal wrapper that holds the real-world title and
  makes the NFT legally enforceable, with the registry mapping a deed ID to the
  token.
- On loan activation, transfer the Property NFT into the mortgage contract (the
  escrow) and keep it locked there for the life of the loan. Release it back to
  the borrower only when the obligation is fully discharged — i.e. when
  `status == Repaid` (a new V2 status; V1 has no `Repaid` state). Ownership and
  transfers while encumbered must be restricted.

### Default & Foreclosure Mechanism
- V2 implements a simplified auction path; production will need the legal and oracle
  controls below.
- Track the repayment schedule and missed installments on-chain (or via verified
  payment attestations), with a defined grace period before default is declared.
- Upon default beyond the grace period, expose `foreclose(appId)` (access-limited
  to the protocol/liquidator role) which transfers the locked Property NFT to the
  protocol treasury, or initiates an on-chain **Dutch auction** to liquidate the
  deed and recover outstanding principal plus accrued interest/costs. Proceeds
  are applied to the debt with any surplus returned per the legal terms; a
  borrower cure path and event logs are required.

## Frontend Simulation Strategy (Phase 2/3 Bridge)
The UI previews these V2 controls client-side while keeping the V1 Sepolia ABI
and `submitApplication` signature unchanged:

- **Oracle Valuation estimate:** use the selected region's seeded property data as
  a simulated appraisal value in the repayment/DSR calculations, labelled as an
  estimate rather than an on-chain feed. Since the last revision this estimate is
  also sent as `propertyValueHKD` so the receipt and the displayed LTV agree; it is
  still not oracle-attested in V1.
- **LTV cap warning:** compute loan / estimated value in the drawer and surface a
  warning when the implied LTV exceeds **70%**, without changing the contract's
  validation rules.
- **Simulated Collateral Pledge status:** display a collateral-pledged / pending
  status in the UI narrative only; no NFT is minted, transferred, or locked.
- On submission, the frontend still sends the same V1 parameters and records a
  simulated on-chain receipt, so the demo remains reproducible while the roadmap
  above documents the real RWA controls that are not yet present.
