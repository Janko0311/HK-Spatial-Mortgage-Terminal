# CONTRACT_NOTES.md

## Contract Purpose
`contracts/SpatialMortgage.sol` is a **testnet-only mortgage application registry** (185 lines). It is a simulation, not a lending protocol. `SpatialMortgageV2.sol` **does not exist** — see "Roadmap / not implemented" below.

## What it does
- Stores mortgage applications (`contracts/SpatialMortgage.sol:35-48`, `:98-132`)
- Tracks approval/rejection/cancellation status (`:138-177`)
- Emits events for the frontend UI (`:56-74`)
- Simulates an approved loan amount chosen by the owner (`:138-149`)
- Records a free-form loan amount supplied by the applicant (`:104`, `:122`)

## What it does NOT do
- No real collateral enforcement
- No production lending logic or underwriting
- No legal/AML/KYC checks
- No automatic native ETH creation
- No ETH is held or transferred; Sepolia ETH only pays gas
- No price oracle, no LTV cap, no DSR check, no repayment schedule, no foreclosure

## Loan amount semantics
`requestedLoanHKD` is a free input from the frontend. It is deliberately **not** derived
from `propertyValueHKD` or the down payment. `propertyValueHKD` is optional context
and may be `0` (`:100`, `:118`). This means a tiny Sepolia gas spend can record any loan
figure, small or arbitrarily large, which is the intended demo behaviour. The V1
validation at `:106-109` checks only `downPaymentPercent <= 100`, positive income,
positive tenor and positive requested loan.

The 70% figure shown in the UI matches the HKMA headline limit standardised on
16 Oct 2024, but is a **demo reference threshold**, not a full HKMA policy implementation
and not an on-chain constraint. Any older "cap" wording in the drawer should be read as
this reference threshold only (see `docs/REGULATORY.md` section 8).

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

Before trusting a configured address, `validateDeployedContractAddress(provider, address)`
in `src/lib/contract.ts:356-385` checks address syntax, that the provider is on Sepolia
(chain ID `11155111`), and that `getCode(address)` returns bytecode rather than `0x`.

## Regenerate the frontend bindings
The ABI and creation bytecode live in `src/lib/contract.ts`. **Never edit these by hand.**
After any future edit to `contracts/SpatialMortgage.sol`, recompile and regenerate:

```sh
npx --yes solc@0.8.26 --abi --bin --optimize \
  -o /tmp/spatial-mortgage-solc contracts/SpatialMortgage.sol
```

Copy the generated `.abi` and `.bin` into `SPATIAL_MORTGAGE_ABI` and
`SPATIAL_MORTGAGE_BYTECODE` in `src/lib/contract.ts`. Keep V1 bindings frozen for the
current demo deployment. There is no V2 source file to compile. `npm run verify:contract`
(`scripts/verify-contract.mjs`, CI at `.github/workflows/ci.yml:19`) recompiles V1 and
fails on any ABI/bytecode mismatch, so this regeneration is now an automated gate.

## Frontend Debug Checklist
- Wallet connected to Sepolia (`11155111` / `0xaa36a7`)
- Contract address present in localStorage (`/deploy` shows "Contract ready")
- Address passes format/chain/code validation (`src/lib/contract.ts:356-385`)
- ABI matches deployed contract (compare with `src/lib/contract.ts`)
- User has testnet ETH for gas
- Function arguments follow contract types (uint256 values are BigInts)
- Region enum values match frontend mapping (HK Island 0, Kowloon 1, NT 2)

## V1 Current Limitations and Threat Table

`SpatialMortgage.sol` is an **uncollateralised application ledger**, not a lending
protocol. It records applications and statuses; it does not create, secure, or recover a
loan. `contracts/SpatialMortgage.sol` is 185 lines; all citations below refer to that file.

| Area | Exact location | Behaviour and risk |
| --- | --- | --- |
| Data model | `struct Application`, `:35-48` | 11 storage slots; HKD values, income, tenor and both timestamps are uint256. No packed types. |
| Events | `:56-74` | `ApplicationSubmitted` carries id, applicant, region, requested loan. Approve/Reject/Cancel carry only id (plus approved amount for approval). No reason codes, no actor for owner decisions. |
| Owner gate | `onlyOwner`, `:76-79` | Single EOA set at deployment; no multisig, timelock or role separation. |
| Applicant gate | `onlyApplicant`, `:81-84` | Checks `applications[appId].applicant == msg.sender` and always reverts `"Not application owner"`, including for a non-existent id (whose stored applicant is the zero address). The `app.id != 0` check in `cancelApplication` (`:170`) is therefore unreachable for a non-owner caller. |
| Constructor | `:86-89` | Sets `owner` and `nextApplicationId = 1`. There is **no** ownership rotation or renouncement function anywhere in the file. |
| Submit | `submitApplication`, `:98-132` | Validates only `:106-109`; writes `propertyValueHKD` verbatim (`:118`), pushes to `applicationsByUser` (`:129`) and emits (`:131`). No LTV/DSR/oracle check. |
| Approve | `approveApplication`, `:138-149` | Owner supplies an arbitrary nonzero `approvedLoanHKD`; no bound relative to requested loan, property value or income. Only status/amount/timestamp change. |
| Reject | `rejectApplication`, `:154-163` | Owner-only pending → rejected; no machine-readable reason. |
| Cancel | `cancelApplication`, `:168-177` | Applicant-only pending → cancelled; inherits the misleading revert reason above. |
| Read | `getUserApplicationIds`, `:182-184` | Returns the entire dynamic array with no pagination; gas grows linearly with a user's history and can exceed `eth_call` limits. |
| Reentrancy | all functions `:98-177` | No external calls and no value transfer; no reentrancy surface today. A future version that pays out funds must add checks-effects-interactions and a guard. |
| Arithmetic | pragma `^0.8.24`, `:2` | Checked arithmetic; no `unchecked` blocks. Risk is logical (arbitrary magnitudes), not overflow. |

These limits are intentional for the frontend-only Sepolia demo and must not be interpreted
as production underwriting, legal compliance, or asset backing. For the full threat model
and gas/indexing recommendations, see `DESIGN.md` sections 5–6.

## Frontend Simulation Strategy (Phase 2/3 Bridge)
The UI previews *proposals* while keeping the V1 Sepolia ABI and `submitApplication`
signature unchanged. These are **display-only conveniences**, not implemented protocol features:

- **Simulated oracle estimate:** the drawer multiplies the selected region's seeded price
  (`REGION_MARKET_DATA`) by a user-adjusted saleable area to produce `oracleValuationHKD`.
  It is labelled a deterministic estimate and is sent as `propertyValueHKD` so the
  displayed LTV matches the receipt; it is not oracle-attested in V1.
- **Reference LTV warning:** the drawer computes loan / estimated value and warns when
  the implied LTV exceeds the **70% demo reference threshold**, without changing the
  contract's validation rules. This is not a full HKMA policy implementation.
- **Preview labels only:** "V2 preview", "Simulated RWA oracle", "Mock Title Deed NFT"
  and collateral-pledged wording in the UI are narrative labels. No NFT is minted,
  transferred or locked, and no V2 contract exists.
- On submission, the frontend sends the same V1 parameters and records a simulated
  on-chain receipt, so the demo remains reproducible.

## Roadmap / not implemented (proposals only)

> **There is no `contracts/SpatialMortgageV2.sol` and no deployed V2 contract.** The
> following are future-work ideas, not descriptions of existing code. None is wired into
> the frontend, and the V1 ABI and bytecode remain frozen.

### Proposal A — Trusted valuation oracle
- Replace self-reported values with an off-chain appraisal: Hong Kong RVD/Lands
  Department transaction data plus a bank or licensed surveyor valuation feed, delivered
  on-chain via a Chainlink-style oracle or a verified appraiser signature with a
  freshness check.
- Derive the maximum loan from the attested valuation and enforce a policy-driven LTV
  cap on-chain. The demo's **70% reference threshold must not be treated as a production
  rule**; the real limit depends on property class, occupancy and borrower obligations
  (see `docs/REGULATORY.md`). Add a revaluation trigger for material market moves.

### Proposal B — ERC-721 title deed and escrow
- Represent each legal property title deed as an ERC-721 NFT backed by a special-purpose
  vehicle (SPV)/legal wrapper that holds the real-world title and makes the NFT legally
  enforceable; map a deed ID to the token.
- On loan activation, transfer the NFT into an escrow contract and keep it locked for
  the life of the loan; release only on full discharge. Restrict transfers while
  encumbered. This would require a new `Repaid` status — V1 has only
  `Pending / Approved / Rejected / Cancelled` (`:28-33`).

### Proposal C — Default and foreclosure
- Track a repayment schedule and missed instalments (on-chain or via verified payment
  attestations), with a defined grace period before declaring default.
- On default, expose a role-limited `foreclose(appId)` that transfers the locked NFT to
  a treasury or starts an auction (English or Dutch), applies proceeds to the debt,
  returns surplus, records any shortfall, and preserves a borrower cure path with
  complete events. Legal enforcement requires an SPV wrapper and court-supervised or
  contractually agreed disposal — code alone is not enough.

### Proposal D — Production controls
- Multi-owner approval with multisig + timelock, bounded approval amounts, ownership
  rotation, full event payloads and paginated reads.
- KYC/AML, sanctions screening, PDPO-safe off-chain storage, APR/fee disclosure and a
  complaints channel. See the owned compliance register in `docs/REGULATORY.md`.

None of Proposals A–D is implemented, audited, or compliant by virtue of being listed here.
