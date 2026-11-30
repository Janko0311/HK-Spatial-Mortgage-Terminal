# REGULATORY.md — Hong Kong FinTech / DeFi Regulatory Analysis

> **Educational analysis for the COM3115 project. Not legal advice.** The project is a
> Sepolia testnet simulation with no real lending, no custody, and no customers. This
> document identifies the regimes a real Hong Kong mortgage DeFi product would have to
> consider, and maps each one to what the current codebase does (or deliberately defers).

---

## 1. Why regulation matters for this project

A mortgage product sits at the intersection of several regulated domains:

1. **Credit / mortgage practice** — who may lend, on what LTV/affordability terms, and
   with what disclosure.
2. **Virtual assets** — whether the loan, collateral or title token is a regulated
   virtual asset or a security.
3. **AML/CFT** — customer due diligence, sanctions screening, record keeping.
4. **Data protection** — income, property value and wallet identity are personal data.
5. **Consumer protection** — fair terms, transparency, complaint handling.

Putting figures on an immutable public blockchain does not remove these obligations; it
usually makes data-minimisation and rectification harder. The demo mitigates this by
using only self-reported, obviously fictional HKD figures and a testnet wallet.

---

## 2. Regulatory map

| Regime / authority | Why it is relevant | Status in this repo | Required before production |
| --- | --- | --- | --- |
| **HKMA mortgage supervision** (Banking Ordinance, Supervisory Policy Manual) | LTV limits, stress testing, debt-servicing ratio and property-valuation controls for authorised institutions. Limits are **differentiated** by property value, occupancy, borrower debt obligations and loan purpose — there is no single universal "70% cap". | `MortgageDrawer.tsx` uses a **70% reference LTV only as a UI warning** (`:47`, `:128`, `:453-469`); `src/lib/mortgage.ts` computes health factor and DSR; neither is enforced on chain in V1. | Replace the hardcoded reference with a policy engine parameterised by property class and borrower profile; add rate-shock stress testing (implemented in `rateShockScenarios`) to the approval workflow; document the applicable SPM module and version. |
| **Money Lenders Ordinance (Cap. 163)** | Licensing and advertising/disclosure requirements for persons carrying on a money-lending business. A peer-to-peer or DAO lender may fall in scope even without a bank. | Not applicable to a testnet demo; no funds are lent (`docs/CONTRACT_NOTES.md:56-76`). | Obtain legal advice on whether the protocol operator, DAO or liquidity providers are "money lenders"; implement disclosure of APR, fees and total cost of credit before drawdown. |
| **AMLO (Cap. 615) — VASP / VATP** | Virtual asset service providers and virtual asset trading platforms must be licensed by the SFC when providing covered services in Hong Kong. Tokenised collateral, secondary transfer of loan notes, or an exchange-like matching engine can trigger this. | No token transfer, no matching engine, no custody (`SpatialMortgage.sol` holds no assets). | If V2 issues or trades transferable tokens, determine licensing scope early; restrict access by jurisdiction; integrate a licensed VATP for any secondary market. |
| **Securities and Futures Ordinance (Cap. 571)** | A tokenised title deed or fractional loan participation may be a "security" depending on its legal and economic substance. | `docs/CONTRACT_NOTES.md:93-112` describes an ERC-721 deed + SPV wrapper as a **roadmap only**; no token exists. | Obtain a legal opinion on the token's characterisation; if it is a security, involve SFC-licensed intermediaries and observe offering restrictions. |
| **Stablecoin regime (Stablecoins Ordinance / HKMA)** | If V2 denominates debt in an HKD-referenced stablecoin, issuance and redemption may be regulated. | No stablecoin is used; all HKD figures are integers in state. | Use only a licensed/stablecoin-compliant instrument, or keep debt as internal accounting units with no transferability. |
| **PDPO (Cap. 486)** | Wallet address + monthly income + property value is personal data. Blockchain records are permanent and publicly readable. | `submitApplication` writes income and property value to public Sepolia state (`SpatialMortgage.sol:114-127`); `getUserApplicationIds` is world-readable (`:182-184`). | Do not put raw income/valuation on chain in production — store a hash or an attestation reference; disclose purposes, retention and recipients; provide a lawful basis and deletion strategy for off-chain records. |
| **Consumer protection / unfair terms** | Transparent pricing, fee disclosure, affordability assessment and complaints handling. | Drawer shows full repayment, interest and DSR before submission; labelled "simulated" throughout. | Add a standardised disclosure summary, a clearly identified complaint channel, and prohibit dark patterns in the approval flow. |
| **Sanctions / AML screening** | Screen counterparties and prevent sanctioned addresses from borrowing or liquidating. | None; anyone with a wallet can call `submitApplication`. | Add address screening before approval and before liquidation; maintain an audit trail of decisions and overrides. |

---

## 3. Present-day design decisions traceable to regulation

These are real, reviewable choices already in the code — useful talking points for the viva:

- **No real underwriting or disbursement.** `SpatialMortgage.sol` only records applications;
  `approveApplication` (`:138-149`) changes status, not ownership of funds. This avoids
  creating an unlicensed lending business in the demo.
- **No personal-data optimisation.** Figures are deliberately fictional and amounts are
  free-form, so no borrower's real financial position is inferable.
- **Pre-contractual disclosure.** `MortgageDrawer.tsx:411-476` shows monthly repayment,
  total interest, DSR, LTV and collateral status *before* the transaction is signed.
- **Risk transparency.** `RiskAnalyticsPanel.tsx` labels its score "rule-based" and
  "not a credit decision", and `rateShockScenarios` exposes +100/+200 bps affordability
  stress — the same category of analysis HKMA expects from lenders.
- **Immutable audit trail.** Every status change emits an event
  (`ApplicationSubmitted`, `ApplicationApproved`, `ApplicationRejected`,
  `ApplicationCancelled`) with timestamps, supporting a compliance audit log.
- **Access control.** `onlyOwner` gates approval/rejection; `onlyApplicant` gates
  cancellation, providing a basic segregation of duties in the simulation.

---

## 4. Known non-compliance (explicitly deferred)

| Gap | Why it is acceptable for the demo | What an A-grade production design would add |
| --- | --- | --- |
| No KYC/AML or sanctions screening | No real value or customers | On/off-ramp KYC via a licensed provider; address screening; risk-based CDD. |
| Public income data on chain | Sepolia, fictional figures | Hash or zero-knowledge attestation; off-chain encrypted store under PDPO controls. |
| Owner-only approval, no multi-sig | Single demo operator | Multi-sig / timelock, role separation, decision logging and appeal path. |
| No legal foreclosure process | No collateral exists | SPV legal wrapper, enforceable title NFT, court-supervised or contractually agreed disposal with surplus returned. |
| "70% LTV" presented as a cap | Clearly marked as a reference in UI | Policy table keyed to property value, occupancy and borrower obligations, with versioning and effective dates. |
| No APR/fee disclosure standard | No funds lent | Standardised disclosure statement computed from the on-chain rate and fee model. |

---

## 5. Suggested viva answer (30 seconds)

> "We built the regulatory constraints into the *design narrative* rather than pretending a
> testnet demo is compliant. The contract deliberately holds no funds and no real personal
> data, so we are not operating as a money lender or VASP. Where a production system would
> need HKMA-style LTV and stress testing, we implemented a transparent, rule-based risk
> panel with a health factor and +100/+200 bps scenarios, and we explicitly label it as a
> simulation. Our documentation maps each regime — HKMA mortgage policy, Money Lenders
> Ordinance, AMLO/SFC, PDPO and consumer disclosure — to what is implemented and what is
> deferred, so the compliance boundary is clear rather than hidden."

---

## 6. Sources to cite in the report

- Hong Kong Monetary Authority — *Supervisory Policy Manual* (mortgage lending, credit risk
  management and property valuation modules).
- Hong Kong Monetary Authority / Government — *Anti-Money Laundering and Counter-Terrorist
  Financing Ordinance* (Cap. 615) and the SFC *Virtual Asset Trading Platform* regime.
- Securities and Futures Commission — *Guidelines for Virtual Asset Trading Platform
  Operators* and tokenisation circulars.
- **Money Lenders Ordinance** (Cap. 163).
- **Personal Data (Privacy) Ordinance** (Cap. 486).
- **Securities and Futures Ordinance** (Cap. 571).
- Hong Kong Government — *Stablecoins Ordinance* and related HKMA guidance.

> Verify the current version and effective date of each instrument before submitting the
> final report; regulatory positions in Hong Kong have changed rapidly since 2022.
