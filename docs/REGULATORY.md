# REGULATORY.md — Hong Kong FinTech / DeFi Regulatory Analysis

> **Educational analysis for the COM3115 project. Not legal advice.** The project is a
> Sepolia testnet simulation with no real lending, no custody, and no customers. This
> document identifies the regimes a real Hong Kong mortgage DeFi product would have to
> consider, and maps each one to what the current codebase does (or deliberately defers).
>
> **Version status (checked 30 Nov 2026):** Hong Kong's virtual-asset, stablecoin and
> mortgage rules changed materially after 2022. The dated primary sources checked for
> this revision are listed in section 13. Where a precise penalty, retention period or
> licence condition is not verified from those sources, the text still says
> **"verify current version"** rather than inventing a figure. Re-check the source log
> before final submission.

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
| **HKMA mortgage supervision** (Banking Ordinance, Supervisory Policy Manual) | Since 16 Oct 2024 the HKMA's countercyclical measures standardise the maximum LTV ratio at **70%** and the DSR limit at **50%** for covered property mortgage loans; maximum tenor is 30 years (15 for car parks). Earlier differentiated caps were replaced, and AIs still apply credit risk management, valuation and stress testing under the SPM. | V2 enforces bounded **demo policy parameters** on chain: `maxLtvBps = 7000`, `maxDsrBps = 5000`, `maxTenorYears = 30`, derived from an owner-updated oracle. These are not full HKMA compliance: no property class, occupancy, obligations, MIP exceptions or versioned effective dates. | Replace the parameters with a policy engine keyed by property class, occupancy, purpose, obligations and effective date; add revaluation triggers and documented stress testing; cite the applicable SPM module and version. |
| **Money Lenders Ordinance (Cap. 163)** | Licensing and advertising/disclosure requirements for persons carrying on a money-lending business. A peer-to-peer or DAO lender may fall in scope even without a bank. | No fiat/stablecoin is disbursed; V2 keeps an internal HKD debt ledger and holds Sepolia ETH collateral only (`SpatialMortgageV2.sol`, `borrow`/`repayETH`). This is still a teaching simulation, not a licence claim. | Obtain legal advice on whether the operator/DAO/LPs carry on money lending; implement APR, fee and total-cost disclosure before drawdown. |
| **AMLO (Cap. 615) — VASP / VATP** | VASPs and VATPs must be licensed by the SFC when providing covered services in Hong Kong. Tokenised collateral, secondary transfer of loan notes, or an exchange-like matching engine can trigger this. | No transferable token, matching engine or custody service exists. V2 custodies testnet ETH as collateral under a borrower-specific ledger; no secondary market. | If a transferable loan/title token is introduced, determine licensing scope early; geo-fence; use a licensed VATP for any secondary market. |
| **Securities and Futures Ordinance (Cap. 571)** | A tokenised title deed or fractional loan participation may be a "security" depending on substance. | No ERC-721 deed, SPV token or loan participation exists; `docs/CONTRACT_NOTES.md` states no title NFT moves and tokenisation is out of scope/future work. | Obtain a legal characterisation opinion before tokenisation; involve SFC-licensed intermediaries where required. |
| **Stablecoin regime (Cap. 656 / HKMA)** | The Stablecoins Ordinance came into effect on **1 Aug 2025**. Issuing a specified stablecoin in Hong Kong, or offshore where it references HKD, is regulated unless exempt. | No stablecoin is used; HKD values are non-transferable internal integers and the debt balance is not a token. | Keep debt non-transferable or use a licensed issuer; verify issuer licensing and AML/CFT guidance if an HKD stablecoin is introduced. |
| **PDPO (Cap. 486)** | Wallet address + monthly income + property value/area is personal data. Blockchain records are permanent and publicly readable. | `SpatialMortgageV2.submitApplication` stores income, area, derived valuation, LTV/DSR and risk score on public Sepolia; paginated reads are world-readable. Figures are fictional. | Do not put raw borrower data on chain in production — store hashes/attestations; publish a privacy notice, retention schedule and lawful basis. |
| **Consumer protection / unfair terms** | Transparent pricing, fee disclosure, affordability assessment and complaints handling. | Drawer previews repayment, interest, DSR, LTV, health factor and stress; V2 enforces LTV/DSR caps; there are no fees/APR because no money is lent. | Add a standardised disclosure statement, complaints channel/SLA and vulnerable-borrower policy. |
| **Sanctions / AML screening** | Screen counterparties and prevent sanctioned addresses from borrowing or liquidating. | None; anyone with a wallet can apply, deposit collateral or liquidate. V2 emits actor/applicant data to support a future screening workflow. | Add address screening before approval, borrow and liquidation; retain decision logs and overrides. |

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

- **Statutory hook.** Hong Kong's VASP licensing regime sits in **AMLO (Cap. 615), Part 5B**
  ("Regulation of Activities Involving Virtual Assets"), with the regulated service
  defined in **Schedule 3B** and key definitions in ss. 53ZR/53ZRA/53ZRB. Operating a VA
  exchange is a VA service where offers are regularly made or accepted through electronic
  facilities resulting in binding transactions and client money or client VA comes into
  the provider's possession. The regime commenced on **1 Jun 2023** under the SFC's
  implementation circular. The current consolidated e-Legislation text is dated
  **24 Sep 2026**; re-check the point-in-time text before submission.
- **SFC VATP Guidelines.** The SFC's *Guidelines for Virtual Asset Trading Platform
  Operators* (June 2023) set expectations on token admission and due diligence, custody
  and segregation, conflicts of interest, ordering/matching, market integrity, and
  customer asset protection. The SFC's VATP page (updated 16 Jan 2025) states that
  centralised VATPs carrying on business in Hong Kong or actively marketing to Hong Kong
  investors must be licensed: **Type 1 + Type 7** under the SFO for security tokens, and
  provision of a VA service under AMLO for non-security tokens. A token's classification
  may change, so dual licensing is the practical design assumption. This demo has no
  exchange, no order book and no custody, so none of these controls are engaged today.
- **Licence types that become relevant.** Where a tokenised product touches regulated
  activities, the SFC's licensing types are the practical reference: **Type 1** (dealing
  in securities), **Type 4** (advising on securities), **Type 7** (providing automated
  trading services) and **Type 9** (asset management). A title-deed NFT or fractional
  loan note characterised as a security would pull in Type 1/4; a matching engine pulls
  in Type 7; a managed lending pool pulls in Type 9. **Verify which activities apply to
  the actual token design** before asserting a licensing position.
- **Transitional and jurisdictional restrictions.** The VASP regime commenced on
  1 Jun 2023; historic "deemed licensed" transitional windows are not a current route to
  compliance. Licensed VATPs are listed on the SFC website, and applicants are expressly
  not licensed. A licensed VATP serves customers only under its licence conditions, and
  the product must geo-fence jurisdictions where the service would be unlicensed or
  prohibited. Unlicensed offshore marketing to Hong Kong residents is not a workaround.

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

**Demo status:** none of these controls exist. `SpatialMortgageV2.submitApplication`
is permissionless and stores wallet-linked financial figures on public Sepolia. The
contract adds bounded LTV/DSR/tenor/area checks and emits actor/applicant data, but that
is financial underwriting, not CDD/EDD or sanctions screening. The product is therefore
documented as a teaching simulation, not a lending service.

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
  before signing (`MortgageDrawer.tsx:610-692`), but it has no fees or APR because no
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

The older claim that "there is no universal 70% cap" is **no longer the current HKMA
position**. Following the HKMA circular of **16 Oct 2024**, the maximum LTV ratio for
residential properties is standardised at **70%** regardless of property value or
self-occupation, the DSR limit is **50%**, and the HKMA mortgages page (revised 5 Feb
2026) states a 30-year maximum tenor (15 years for car parks). Earlier differentiated
LTV caps applied before that change but were replaced.

The 70% in this codebase matches the current headline limit and is now an **on-chain demo
policy parameter** (`maxLtvBps = 7000` in `SpatialMortgageV2.sol`), paired with a 50% DSR
cap and a 30-year tenor cap. It is still not full HKMA compliance: there is no property
class, occupancy, obligations, net-worth-based lending, Mortgage Insurance Programme
exception or versioned effective-date policy table. The drawer and docs label these as
teaching parameters, and no legal title escrow exists.

**Read every "70%" in this project as a bounded simulation parameter, not a production
HKMA determination.** A real system needs the versioned policy table described in section 10.

---

## 9. Code-traceable decisions already in place

These are real, reviewable choices already in the code — useful talking points for the viva:

- **Bounded on-chain underwriting, no disbursement.** `SpatialMortgageV2.submitApplication`
  derives valuation from an owner-updated oracle and enforces LTV/DSR/tenor bounds;
  `borrow` opens only an internal HKD debt ledger. No fiat or token is lent.
- **Simulation-only personal data.** Figures are deliberately fictional; production must
  replace raw income/valuation with hashes/attestations (`docs/CONTRACT_NOTES.md`).
- **Pre-contractual disclosure.** `MortgageDrawer` shows repayment, interest, DSR, LTV,
  health factor and +100/+200 bps stress before each signature, and labels the HKD loan
  as internal accounting.
- **Risk transparency.** `RiskAnalyticsPanel` labels its score rule-based and not a credit
  decision; V2 stores a bounded rule score derived from LTV/DSR bands. No trained model
  is claimed.
- **Enriched audit trail.** Application, collateral, loan, repayment, liquidation, oracle
  and parameter events carry actors, amounts, timestamps and reason codes, supporting a
  compliance audit log without trusting the frontend.
- **Access control.** Owner/oracle roles, two-step ownership, pause and applicant guards
  provide basic segregation for the demo. This is not a multisig or a KYC-controlled
  process (see `DESIGN.md` section 6).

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
| 2 | No VASP/VATP scope decision | Token characterisation memo; determination under AMLO Cap. 615 Part 5B/Schedule 3B; jurisdiction/geo-fence policy | Legal counsel + MLCO | M1 | Signed memo; licence mapping to SFC Types 1/4/7/9 where relevant; geo-fence config |
| 3 | No CDD/EDD | Onboarding flow with identity + beneficial-ownership verification; risk-tiered EDD | MLCO | M1–M2 | Approved KYC vendor contract; SOP document; 10 sample case files reviewed |
| 4 | No sanctions screening | UN/OFAC/HKSAR list screening at onboarding, approval and liquidation; periodic re-screen | Compliance ops | M1–M2 | Vendor configuration export; screening log; false-positive adjudication SOP |
| 5 | No STR/SAR process | Reporting workflow, tipping-off training, escalation matrix | MLCO + Legal | M2 | Signed SOP; training attestations; tabletop drill record |
| 6 | No retention schedule | Per-field retention/AML record schedule; deletion or anonymisation jobs | DPO + Compliance ops | M2 | Approved schedule; job logs; retention test report |
| 7 | Raw income/valuation on public chain | Replace with hash/attestation reference; off-chain encrypted store with access control | Engineering lead + DPO | M2 | Contract diff/ABI update; storage encryption review; sample record showing no raw PII on chain |
| 8 | No PIA / privacy notice | PIA covering DDP1–DDP6, purposes, recipients, transfers; published privacy notice | DPO | M1–M2 | Signed PIA; notice published; DDP5 transparency checklist |
| 9 | s.33 / cross-border transfer unassessed | Confirm commencement status; processor contracts and transfer controls regardless | Legal counsel + DPO | M2 | Written confirmation of current s.33 status; data-flow map; processor DPAs |
| 10 | No breach process | Incident runbook with PCPD notification decision tree and evidence preservation | Security lead + DPO | M2 | Runbook; tabletop exercise report; contact list verified |
| 11 | Owner/oracle key risk | Multisig + timelock, bounded approval rule, documented override log, ownership rotation procedure | Protocol owner + Security lead | M2 | Audited V2 report; multisig configuration; override log sample |
| 12 | Bounded demo policy mistaken for full HKMA policy | Policy engine parameterised by property class/occupancy/obligations/loan purpose with versioned effective dates; revaluation triggers; UI wording fixed | Product owner + Legal counsel | M1–M2 | Policy table + version history; UI screenshot with "demo parameter" wording; test vectors for 70%/50%/30yr rules |
| 13 | No APR/fee disclosure | Standardised disclosure statement and total-cost calculation before signature | Product owner + Legal counsel | M2 | Signed-off disclosure template; UI screenshot; calculator test vectors |
| 14 | No complaints channel/SLA | Published channel, 2-day acknowledgement / 14-day response target, escalation and log | Support lead + Compliance | M1–M2 | Published contact page; complaint log with SLA metrics; escalation SOP |
| 15 | Vulnerable-borrower treatment | Fair-treatment policy, plain-language copy, human review path, no dark patterns | Product owner + Compliance | M2 | Policy document; UX review record; override statistics |
| 16 | Contract drift gate | Compile `SpatialMortgageV2.sol` with solc 0.8.26 `--optimize + viaIR` and compare ABI/bytecode/runtime hash with `src/lib/contract.ts` in CI via `npm run verify:contract` | Engineering lead | M1 | Passing CI job with drift check; failure demo on a purposely changed source |
| 17 | No regulatory version control | Quarterly review of Cap. 163, Cap. 615, Cap. 486, Cap. 362, SFC VATP Guidelines and HKMA SPM | Legal counsel + MLCO | M3 | Dated review log with "verify current version" resolutions |

---

## 11. Known non-compliance (explicitly deferred)

| Gap | Why it is acceptable for the demo | What an A-grade production design would add |
| --- | --- | --- |
| No KYC/AML or sanctions screening | Sepolia-only collateral, fictional borrowers, no customers | On/off-ramp KYC via a licensed provider; address screening before approval/borrow/liquidation; risk-based CDD/EDD; STR/SAR process. |
| Public income data on chain | Sepolia, fictional figures | Hash or zero-knowledge attestation; off-chain encrypted store under PDPO controls with a retention schedule. |
| Owner-only approval, no multi-sig | Single demo operator; V2 adds two-step transfer and separate oracle role | Multi-sig / timelock, role separation, decision logging and appeal path. |
| No legal foreclosure process | V2 liquidates Sepolia ETH collateral only; no property title or legal claim exists | SPV legal wrapper, enforceable title NFT, court-supervised or contractually agreed disposal with surplus returned. |
| "70% LTV" as on-chain demo parameter | Bounded simulation parameter, explicitly not full HKMA policy | Policy table keyed to property class, occupancy and borrower obligations, with versioning and effective dates. |
| No APR/fee disclosure standard | Internal HKD accounting, no funds lent | Standardised disclosure statement computed from the on-chain rate and fee model. |
| No complaint channel or SLA | No customers | Published channel with measured SLA and AML escalation. |

---

## 12. Suggested viva answer (30 seconds)

> "We built the regulatory constraints into the design narrative rather than pretending a
> testnet demo is compliant. V2 holds Sepolia ETH collateral as a teaching mechanic, but
> the HKD loan is internal accounting, no fiat or token is disbursed, and all personal
> figures are fictional — so we are not operating as a money lender or VASP. The contract
> enforces bounded 70% LTV, 50% DSR and 30-year demo parameters from an owner-updated
> oracle, and the UI adds a transparent rule-based risk panel with health factor and
> +100/+200 bps stress. We explicitly label this as a simulation. Our docs map HKMA
> mortgage policy, Cap. 163, AMLO/SFC VASP/VATP licensing, PDPO and consumer disclosure
> to what is implemented and deferred, with an owned register and verified source log.
> The 70% matches the current HKMA headline but is not a full policy engine."

---

## 13. Verified source log (checked 30 Nov 2026)

- HKMA — *Prudential Measures for Property Mortgage Loans*, circular issued **16 Oct 2024**
  (file `20241119-2-EN.pdf`). Confirms 70% LTV and 50% DSR from 16 Oct 2024:
  `https://brdr.hkma.gov.hk/eng/doc-ldg/docId/getPdf/20241119-2-EN/20241119-2-EN.pdf`
- HKMA — *Mortgages* consumer page, last revision **5 Feb 2026**. Summarises 70% LTV,
  50% DSR and 30-year/15-year tenor limits:
  `https://www.hkma.gov.hk/eng/smart-consumers/mortgages`
- HKMA — *Countercyclical Macroprudential Measures for Property Mortgage Loans*, press
  release **16 Oct 2024**:
  `https://www.hkma.gov.hk/eng/news-and-media/press-releases/2024/10/20241016-4`
- Hong Kong e-Legislation — Cap. 615 consolidated text, version date **24 Sep 2026**.
  Part 5B is "Regulation of Activities Involving Virtual Assets"; Part 5A concerns
  trustee/company service providers, **not VATPs**:
  `https://www.elegislation.gov.hk/hk/cap615`
- Hong Kong e-Legislation — Cap. 615 s.53ZR and Schedule 3B (VA service / VA exchange):
  `https://www.elegislation.gov.hk/hk/cap615/s53ZR` and
  `https://www.elegislation.gov.hk/hk/cap615/sch3B`
- SFC — *Virtual asset trading platform operators*, page updated **16 Jan 2025**. Confirms
  SFO Type 1/Type 7 and AMLO licensing for centralised VATPs including active marketing to
  Hong Kong investors:
  `https://www.sfc.hk/en/Rules-and-standards/Virtual-assets/Virtual-asset-trading-platforms-operators`
- SFC — *Guidelines for Virtual Asset Trading Platform Operators*, **June 2023**:
  `https://www.sfc.hk/-/media/EN/assets/components/codes/files-current/web/guidelines/Guidelines-for-Virtual-Asset-Trading-Platform-Operators/Guidelines-for-Virtual-Asset-Trading-Platform-Operators.pdf`
- SFC — *Circular on implementation of new licensing regime for virtual asset trading
  platforms*, **31 May 2023**, regime effective **1 Jun 2023**:
  `https://apps.sfc.hk/edistributionWeb/gateway/EN/circular/doc?refNo=23EC28`
- HKMA — *Implementation of regulatory regime for stablecoin issuers*, press release
  **29 Jul 2025**, regime effective **1 Aug 2025**:
  `https://www.hkma.gov.hk/eng/news-and-media/press-releases/2025/07/20250729-4`
- HKMA — *Explanatory Notes on Transitional Provisions for Pre-existing Stablecoin
  Issuers*, **29 Jul 2025**:
  `https://www.hkma.gov.hk/media/eng/doc/key-functions/ifc/stablecoin-issuers/Explanatory_Notes_on_Transitional_Provisions_for_Pre-existing_Stablecoin_Issuers_eng.pdf`
- Hong Kong e-Legislation — *Stablecoins Ordinance* (Cap. 656):
  `https://www.elegislation.gov.hk/hk/cap656`
- Other instruments in this document — Cap. 163, Cap. 486, Cap. 362, Cap. 571, SPM modules
  and PCPD guidance — were not individually re-verified in this pass and remain marked
  **"verify current version"**.

> **Final caveat:** verify the current version and effective date of every instrument
> before submitting the report. Do not quote a penalty, LTV rule, retention period or
> commencement date that has not been checked against the current official text. This
> document is educational analysis, not legal advice.
