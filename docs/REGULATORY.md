# REGULATORY.md — Hong Kong FinTech / DeFi Regulatory Analysis

> **Educational analysis for the COM3115 project. Not legal advice.** The project is a
> Sepolia testnet simulation with no real lending, no custody, and no customers. This
> document identifies the regimes a real Hong Kong mortgage DeFi product would have to
> consider, and maps each one to what the current codebase does (or deliberately defers).
>
> **Version caveat:** Hong Kong's virtual-asset, stablecoin and AML rules have changed
> rapidly since 2022. Every instrument, threshold, licence condition and penalty quoted
> below must be checked against the current official text before the final report is
> submitted. Where a specific number or commencement date is not safe to assert from
> memory, this document says **"verify current version"** rather than inventing one.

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
| **HKMA mortgage supervision** (Banking Ordinance, Supervisory Policy Manual) | LTV limits, stress testing, debt-servicing ratio and property-valuation controls for authorised institutions. Limits are **differentiated** by property value, occupancy, borrower debt obligations and loan purpose — there is no single universal "70% cap". | `MortgageDrawer.tsx` uses a **70% reference LTV only as a UI warning** (`LTV_CAP_PERCENT` at `:50`, comparison at `:168-169`, warning block at `:540-548`); `src/lib/mortgage.ts` computes health factor and DSR; neither is enforced on chain in V1. | Replace the hardcoded reference with a policy engine parameterised by property class and borrower profile; add rate-shock stress testing (implemented in `rateShockScenarios`) to the approval workflow; document the applicable SPM module and version (**verify current version**). |
| **Money Lenders Ordinance (Cap. 163)** | Licensing and advertising/disclosure requirements for persons carrying on a money-lending business. A peer-to-peer or DAO lender may fall in scope even without a bank. | Not applicable to a testnet demo; no funds are lent (`docs/CONTRACT_NOTES.md:69-89`). | Obtain legal advice on whether the protocol operator, DAO or liquidity providers are "money lenders"; implement disclosure of APR, fees and total cost of credit before drawdown. |
| **AMLO (Cap. 615) — VASP / VATP** | Virtual asset service providers and virtual asset trading platforms must be licensed by the SFC when providing covered services in Hong Kong. Tokenised collateral, secondary transfer of loan notes, or an exchange-like matching engine can trigger this. | No token transfer, no matching engine, no custody (`SpatialMortgage.sol` holds no assets). | If V2 issues or trades transferable tokens, determine licensing scope early; restrict access by jurisdiction; integrate a licensed VATP for any secondary market. |
| **Securities and Futures Ordinance (Cap. 571)** | A tokenised title deed or fractional loan participation may be a "security" depending on its legal and economic substance. | `docs/CONTRACT_NOTES.md` "Roadmap / not implemented" section describes an ERC-721 deed + SPV wrapper as a **proposal only**; no token exists. | Obtain a legal opinion on the token's characterisation; if it is a security, involve SFC-licensed intermediaries and observe offering restrictions. |
| **Stablecoin regime (Stablecoins Ordinance / HKMA)** | If V2 denominates debt in an HKD-referenced stablecoin, issuance and redemption may be regulated. | No stablecoin is used; all HKD figures are integers in state. | Use only a licensed/stablecoin-compliant instrument, or keep debt as internal accounting units with no transferability. **Verify current regime status and commencement.** |
| **PDPO (Cap. 486)** | Wallet address + monthly income + property value is personal data. Blockchain records are permanent and publicly readable. | `submitApplication` writes income and property value to public Sepolia state (`SpatialMortgage.sol:114-127`); `getUserApplicationIds` is world-readable (`:182-184`). | Do not put raw income/valuation on chain in production — store a hash or an attestation reference; disclose purposes, retention and recipients; provide a lawful basis and deletion strategy for off-chain records. |
| **Consumer protection / unfair terms** | Transparent pricing, fee disclosure, affordability assessment and complaints handling. | Drawer shows full repayment, interest and DSR before submission (`MortgageDrawer.tsx:412-574`); labelled "simulated" throughout. | Add a standardised disclosure summary, a clearly identified complaint channel, and prohibit dark patterns in the approval flow. |
| **Sanctions / AML screening** | Screen counterparties and prevent sanctioned addresses from borrowing or liquidating. | None; anyone with a wallet can call `submitApplication`. | Add address screening before approval and before liquidation; maintain an audit trail of decisions and overrides. |

---

## 3. Enforcement and penalties (why "just a demo" is a real boundary)

The regimes above are not merely paperwork. A production version that crosses into
regulated activity faces the following enforcement exposure:

- **Unlicensed money lending — Cap. 163.** Carrying on a money-lending business without
  a licence is an offence. The Ordinance also controls advertising of loan terms and
  disclosure of the effective rate. For a DeFi wrapper, the question is not "is there a
  bank?" but whether the operator, DAO or liquidity providers *carry on* the business of
  lending. Penalties are financial and can include imprisonment; **verify the current
  statutory maxima and section numbers** rather than quoting a figure from memory.
- **AMLO (Cap. 615) offences.** Providing a regulated virtual asset service without a
  licence, and breaching AML/CFT obligations (CDD, record keeping, suspicious-transaction
  reporting), are offences carrying substantial fines and imprisonment. **Verify the
  current statutory maxima and the operative provisions** before quoting numbers.
- **SFC disciplinary sanctions.** The SFC can reprimand, impose fines, impose conditions
  on or suspend/revoke a licence, and ban individuals from acting as responsible
  officers. These are regulatory sanctions distinct from criminal penalties and can
  apply even where no criminal conviction follows. **Verify current SFC sanction powers
  and procedure.**
- **PDPO (Cap. 486) enforcement.** The Privacy Commissioner for Personal Data (PCPD) can
  investigate, issue warnings and enforcement notices, and bring prosecutions for
  specified offences (for example, disclosure of personal data without consent or
  failure to comply with an enforcement notice). Data subjects also have civil rights of
  access and correction. **Verify current offences and penalties.**
- **HKMA supervisory consequences.** For an authorised institution, a breach of the
  Supervisory Policy Manual (SPM) is a supervisory failure, not just a documentation gap:
  it can trigger intensified supervision, required remediation, conditions on
  authorisation, public reprimands and, in serious cases, restrictions or loss of
  authorisation; separate statutory penalties may also apply. **Verify the current SPM
  module, version and HKMA sanction framework.** The SPM is guidance to AIs, not a
  statute, so a non-bank DeFi demo cannot claim SPM "compliance" by analogy — it can only
  borrow its risk controls as a design reference.

---

## 4. VATP / VASP specificity (what would actually be regulated)

- **Statutory hook.** Hong Kong's virtual asset service provider licensing regime sits in
  **AMLO (Cap. 615), Part 5A**, with the detailed scope of regulated services and
  requirements in **Schedule 3B** (introduced by the 2022 amendment). In outline, a
  person who provides a virtual asset exchange service in Hong Kong, or holds itself out
  as doing so, needs an SFC licence; related activities (custody, brokering, advice,
  management) may be caught under other regimes. **Verify current version, commencement
  and the exact scope of "virtual asset service"** — the definition and exclusions matter
  more than the marketing label "DeFi".
- **SFC VATP Guidelines.** The SFC's *Guidelines for Virtual Asset Trading Platform
  Operators* set expectations on token admission and due diligence, custody and
  segregation, conflicts of interest, ordering/matching, market integrity, and
  customer asset protection. **Verify the current edition/version.** This demo has no
  exchange, no order book and no custody, so none of these controls are engaged today.
- **Licence types that become relevant.** Where a tokenised product touches regulated
  activities, the SFC's licensing types are the practical reference: **Type 1** (dealing
  in securities), **Type 4** (advising on securities), **Type 7** (providing automated
  trading services) and **Type 9** (asset management). A title-deed NFT or fractional
  loan note characterised as a security would pull in Type 1/4; a matching engine pulls
  in Type 7; a managed lending pool pulls in Type 9. **Verify which activities apply to
  the actual token design** before asserting a licensing position.
- **Transitional and jurisdictional restrictions.** Existing operators were subject to
  transitional arrangements when the VASP regime commenced; those windows and their
  deadlines are historical facts that **must be verified** rather than assumed to be
  still open. A licensed VATP may generally only serve customers in permitted
  jurisdictions under its licence conditions, and the product must geo-fence users in
  jurisdictions where the service would be unlicensed or prohibited. Unlicensed
  offshore marketing to Hong Kong residents is not a workaround.

**Application to this repo:** none of the above is triggered while the system is a
Sepolia registry storing integers with no token transfer and no secondary market. The
moment a transferable loan or title token is introduced, this section becomes the
gating analysis, not an appendix.

---

## 5. KYC / AML mechanics and control ownership

A defensible AML programme assigns each control to a named role. A realistic target
operating model for a production version is:

| Control | What it means in a mortgage-lending context | Owner (role) |
| --- | --- | --- |
| **CDD** (customer due diligence) | Identify and verify the borrower and beneficial owner before onboarding; understand the purpose and nature of the relationship. Wallet addresses alone are not CDD. | MLCO / Compliance lead |
| **EDD** (enhanced due diligence) | Extra scrutiny for higher-risk cases (large loans, politically exposed persons, unusual property/loan patterns, opaque ownership). | MLCO / Compliance lead |
| **Beneficial ownership** | Identify the natural person ultimately owning/controlling the borrower entity; verify, and do not accept a token holder name as proof. | Compliance analyst |
| **Ongoing monitoring** | Periodic review, transaction monitoring and re-screening; refresh KYC on trigger events and at defined intervals. | Compliance analyst |
| **STR / SAR** | Suspicious transaction reports to the relevant HK authority (JFIU/HKPF or SFC as applicable); tipping-off rules apply. | MLCO (escalation), Legal |
| **Record retention** | Keep CDD/EDD and transaction records for the statutory period; **verify the exact retention period under Cap. 615** before committing to a number. | Compliance ops |
| **Sanctions screening** | Screen against **UN**, **OFAC** and **HKSAR** lists at onboarding and on an ongoing basis; include address/entity screening where a wallet is the counterparty. | Compliance ops / Screening vendor |
| **Travel Rule** | For covered virtual asset transfers, obtain and transmit originator/beneficiary information; only relevant if a licensed VATP or transferable VA is in scope. **Verify current SFC requirements.** | MLCO / VATP partner |

**Demo status:** none of these controls exist. `submitApplication`
(`SpatialMortgage.sol:98-132`) is permissionless and writes self-reported figures; the
only checks are `downPaymentPercent <= 100`, positive income, tenor and loan (`:106-109`).
That is precisely why the product is documented as a simulation, not a lending service.

---

## 6. PDPO mechanics (Cap. 486)

- **Data Protection Principles (DDPs), Schedule 1.** DDP1 covers lawful, fair and
  minimally excessive collection (consent where appropriate); DDP2 accuracy and
  retention duration; DDP3 purpose limitation (use only for the collected purpose or a
  directly related one, otherwise seek consent); DDP4 security; DDP5 transparency of
  practices and purposes; DDP6 individual access and correction rights. **Verify the
  current Schedule 1 text** before quoting principle wording verbatim.
- **Lawful basis / consent.** Public blockchain publication is not "consent by using the
  app". A production design needs an explicit, informed purpose notice and a lawful
  basis for each field; special-category data should be avoided entirely.
- **Purpose limitation.** A valuation collected for underwriting cannot be reused for
  marketing or sold to data brokers without a compatible purpose or fresh consent.
- **Retention schedule.** Define per-field retention (application data, KYC records,
  event logs), with deletion/anonymisation at end of retention and a documented
  exception for records that law requires to be kept. The statutory retention period for
  AML records and the PDPO retention principle are different questions — **verify both**.
- **Cross-border transfer (s.33).** The PDPO's section 33 transfer prohibition has
  historically **not been brought into force**; treat its commencement status as
  **"verify current version"** rather than assuming it applies. Even if it is not in
  force, DDP5 transparency and contractual transfer controls still matter for any
  offshore processor or node operator.
- **Breach notification.** Hong Kong does not have a general statutory breach-notification
  duty equivalent to GDPR Article 33; the PCPD's guidance/policy expects prompt
  notification where a breach is likely to cause real harm. **Verify current PCPD
  guidance and any legislative development.**
- **Privacy Impact Assessment (PIA).** PCPD recommends PIAs for new systems involving
  significant personal-data processing. A production mortgage dApp should complete a
  documented PIA before launch; the current demo's on-chain HKD figures are fictional,
  but the *pattern* (income + property value + wallet address) is exactly what a PIA
  would flag.

---

## 7. Consumer protection

- **Named instruments / guidance.** Relevant references include the **Trade Descriptions
  Ordinance (Cap. 362)** (misleading descriptions and certain unfair commercial
  practices), **Cap. 163** disclosure controls for money lenders, the **HKMA Code of
  Banking Practice** and HKMA/SFC fair-treatment and sales-practice guidance for
  regulated institutions, and the **Consumer Council** as the external complaints
  body. **Verify which instrument applies to the actual lender entity** — a non-bank
  fintech is not bound by the Banking Ordinance merely because its UI resembles a bank.
- **APR / fee disclosure.** Show a standardised disclosure statement with APR/effective
  rate, all fees, total cost of credit, repayment schedule and the assumptions used,
  before the customer is committed. The drawer already shows repayment, interest and DSR
  before signing (`MortgageDrawer.tsx:412-574`), but it has no fees or APR because no
  money is lent.
- **Complaints channel and SLA.** Publish a named channel and an internal service level
  (for example: acknowledge within 2 business days, substantive response within 14 days,
  with escalation to the MLCO where the complaint is AML-related). These SLAs are a
  **proposed design control**, not a statutory deadline; align them with whichever
  regulator governs the eventual entity and **verify the current requirements**.
- **Vulnerable borrowers.** Adopt a fair-treatment policy: plain-language disclosure,
  affordability checks that account for existing obligations, no preselected
  "accept" dark patterns, extra assistance routes, and documented overrides with a
  human review path. Treat this as a control to design in, not a claim of compliance.

---

## 8. The "70% LTV" wording — resolving the UI contradiction

The regulatory position stated in section 2 is correct: **there is no universal 70% cap
for every Hong Kong mortgage.** The 70% figure in this codebase is a **demo reference
threshold** used to trigger a warning and a risk-band score; it is not an HKMA rule
claim and is not enforced by the V1 contract. Cap-like phrasing (for example "Exceeds
standard HKMA collateral cap" and "Title Deed Escrow Eligible") was removed from
`MortgageDrawer.tsx`; the drawer now uses reference-threshold wording and says no escrow
exists in V1.
**Whatever the current UI string says, read every "70%" in this project as a simulated
reference threshold for the demo only.** The documentation does not assert that HKMA
sets a single 70% limit, and no production policy should be derived from the constant
at `MortgageDrawer.tsx:50`. **Verify the current HKMA mortgage policy for the relevant
property class before making any real-world claim.**

---

## 9. Code-traceable decisions already in place

These are real, reviewable choices already in the code — useful talking points for the viva:

- **No real underwriting or disbursement.** `SpatialMortgage.sol` only records applications;
  `approveApplication` (`:138-149`) changes status, not ownership of funds. This avoids
  creating an unlicensed lending business in the demo.
- **No personal-data optimisation.** Figures are deliberately fictional and amounts are
  free-form, so no borrower's real financial position is inferable.
- **Pre-contractual disclosure.** `MortgageDrawer.tsx:412-574` shows monthly repayment,
  total interest, DSR, LTV and collateral status *before* the transaction is signed.
- **Risk transparency.** `RiskAnalyticsPanel.tsx` labels its score "rule-based" and
  "not a credit decision", and `rateShockScenarios` exposes +100/+200 bps affordability
  stress — the same category of analysis HKMA expects from lenders. The score is a
  deterministic threshold function (`src/lib/mortgage.ts:184-242`), not a trained model.
- **Immutable audit trail.** Every status change emits an event
  (`ApplicationSubmitted`, `ApplicationApproved`, `ApplicationRejected`,
  `ApplicationCancelled`) with timestamps on the indexed record, supporting a compliance
  audit log (`SpatialMortgage.sol:56-74`).
- **Access control.** `onlyOwner` (`:76-79`) gates approval/rejection; `onlyApplicant`
  (`:81-84`) gates cancellation, providing a basic segregation of duties in the
  simulation. It is not production-grade segregation (see the threat analysis in
  `DESIGN.md`).

---

## 10. Concrete compliance strategy register

"Required before production" is replaced below by an owned, sequenced register. Each row
has a gap, a control, an accountable role, a milestone and acceptance evidence. M0 is the
current demo state; M1 is a closed pilot; M2 is any production launch; M3 is ongoing
operation. Dates are deliberately not invented — milestones are gates, not calendar
promises.

| # | Gap | Control to add | Owner (role) | Milestone | Acceptance evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Lending-activity characterisation unclear | Written legal memo on whether operator/DAO/LPs carry on money lending under Cap. 163; licence or restructuring if yes | Legal counsel (external) + Protocol owner | M1 | Signed legal opinion; board/owner acknowledgement; link in `docs/CONTRACT_NOTES.md` |
| 2 | No VASP/VATP scope decision | Token characterisation memo; determination under AMLO Cap. 615 Part 5A/Schedule 3B; jurisdiction/geo-fence policy | Legal counsel + MLCO | M1 | Signed memo; licence mapping to SFC Types 1/4/7/9 where relevant; geo-fence config |
| 3 | No CDD/EDD | Onboarding flow with identity + beneficial-ownership verification; risk-tiered EDD | MLCO | M1–M2 | Approved KYC vendor contract; SOP document; 10 sample case files reviewed |
| 4 | No sanctions screening | UN/OFAC/HKSAR list screening at onboarding, approval and liquidation; periodic re-screen | Compliance ops | M1–M2 | Vendor configuration export; screening log; false-positive adjudication SOP |
| 5 | No STR/SAR process | Reporting workflow, tipping-off training, escalation matrix | MLCO + Legal | M2 | Signed SOP; training attestations; tabletop drill record |
| 6 | No retention schedule | Per-field retention/AML record schedule; deletion or anonymisation jobs | DPO + Compliance ops | M2 | Approved schedule; job logs; retention test report |
| 7 | Raw income/value on public chain | Replace with hash/attestation reference; off-chain encrypted store with access control | Engineering lead + DPO | M2 | Contract diff/ABI update; storage encryption review; sample record showing no raw PII on chain |
| 8 | No PIA / privacy notice | PIA covering DDP1–DDP6, purposes, recipients, transfers; published privacy notice | DPO | M1–M2 | Signed PIA; notice published; DDP5 transparency checklist |
| 9 | s.33 / cross-border transfer unassessed | Confirm commencement status; processor contracts and transfer controls regardless | Legal counsel + DPO | M2 | Written confirmation of current s.33 status; data-flow map; processor DPAs |
| 10 | No breach process | Incident runbook with PCPD notification decision tree and evidence preservation | Security lead + DPO | M2 | Runbook; tabletop exercise report; contact list verified |
| 11 | Arbitrary approved loan / owner key risk | Multisig + timelock, bounded approval rule, documented override log, ownership rotation procedure | Protocol owner + Security lead | M2 | Audited contract report; multisig configuration; override log sample |
| 12 | Reference LTV presented as policy | Policy engine parameterised by property class/occupancy/obligations with versioned effective dates; UI wording fixed | Product owner + Legal counsel | M1–M2 | Policy table + version history; UI screenshot with "reference threshold" wording; test vectors |
| 13 | No APR/fee disclosure | Standardised disclosure statement and total-cost calculation before signature | Product owner + Legal counsel | M2 | Signed-off disclosure template; UI screenshot; calculator test vectors |
| 14 | No complaints channel/SLA | Published channel, 2-day acknowledgement / 14-day response target, escalation and log | Support lead + Compliance | M1–M2 | Published contact page; complaint log with SLA metrics; escalation SOP |
| 15 | Vulnerable-borrower treatment | Fair-treatment policy, plain-language copy, human review path, no dark patterns | Product owner + Compliance | M2 | Policy document; UX review record; override statistics |
| 16 | No contract drift gate | Compile `SpatialMortgage.sol` and compare generated ABI/bytecode with `src/lib/contract.ts` in CI | Engineering lead | M1 | Passing CI job with drift check; failure demo on a purposely changed source |
| 17 | No regulatory version control | Quarterly review of Cap. 163, Cap. 615, Cap. 486, Cap. 362, SFC VATP Guidelines and HKMA SPM | Legal counsel + MLCO | M3 | Dated review log with "verify current version" resolutions |

---

## 11. Known non-compliance (explicitly deferred)

| Gap | Why it is acceptable for the demo | What an A-grade production design would add |
| --- | --- | --- |
| No KYC/AML or sanctions screening | No real value or customers | On/off-ramp KYC via a licensed provider; address screening; risk-based CDD/EDD; STR/SAR process. |
| Public income data on chain | Sepolia, fictional figures | Hash or zero-knowledge attestation; off-chain encrypted store under PDPO controls with a retention schedule. |
| Owner-only approval, no multi-sig | Single demo operator | Multi-sig / timelock, role separation, decision logging and appeal path. |
| No legal foreclosure process | No collateral exists | SPV legal wrapper, enforceable title NFT, court-supervised or contractually agreed disposal with surplus returned. |
| "70% LTV" presented as a cap | Clearly marked as a reference in UI and docs | Policy table keyed to property value, occupancy and borrower obligations, with versioning and effective dates. |
| No APR/fee disclosure standard | No funds lent | Standardised disclosure statement computed from the on-chain rate and fee model. |
| No complaint channel or SLA | No customers | Published channel with measured SLA and AML escalation. |

---

## 12. Suggested viva answer (30 seconds)

> "We built the regulatory constraints into the *design narrative* rather than pretending a
> testnet demo is compliant. The contract deliberately holds no funds and no real personal
> data, so we are not operating as a money lender or VASP. Where a production system would
> need HKMA-style LTV and stress testing, we implemented a transparent, rule-based risk
> panel with a health factor and +100/+200 bps scenarios, and we explicitly label it as a
> simulation. Our documentation maps each regime — HKMA mortgage policy, Money Lenders
> Ordinance, AMLO/SFC VASP and VATP licensing, PDPO and consumer disclosure — to what is
> implemented and what is deferred, with an owned compliance register and an explicit
> 'verify current version' rule. The 70% figure is a demo reference threshold, not a
> claimed HKMA cap."

---

## 13. Sources to cite in the report

- Hong Kong Monetary Authority — *Supervisory Policy Manual* (mortgage lending, credit risk
  management and property valuation modules). **Verify current module and version.**
- Hong Kong Government — *Anti-Money Laundering and Counter-Terrorist Financing Ordinance*
  (Cap. 615), Part 5A and Schedule 3B. **Verify current version and commencement.**
- Securities and Futures Commission — *Guidelines for Virtual Asset Trading Platform
  Operators* and tokenisation circulars. **Verify current edition.**
- Securities and Futures Commission — licensing types 1, 4, 7 and 9 under the SFO regime.
- **Money Lenders Ordinance** (Cap. 163). **Verify current version.**
- **Personal Data (Privacy) Ordinance** (Cap. 486), Schedule 1 DDPs and s.33.
  **Verify current version and commencement of s.33.**
- PCPD — privacy impact assessment and data-breach guidance. **Verify current guidance.**
- **Trade Descriptions Ordinance** (Cap. 362) and Consumer Council complaint information.
- **Securities and Futures Ordinance** (Cap. 571).
- Hong Kong Government — *Stablecoins Ordinance* and related HKMA guidance.
  **Verify current regime status.**

> **Final caveat:** verify the current version and effective date of every instrument
> before submitting the report. Do not quote a penalty, LTV rule, retention period or
> commencement date that has not been checked against the current official text. This
> document is educational analysis, not legal advice.
