# ANALYTICS_ML.md

## Status and scope

This project does **not** implement trained machine learning. It implements deterministic rule-based underwriting and an offline reproducibility/stress script. The honest viva answer is: "our risk score is a transparent rule function, our analytics script checks internal coherence and stress behaviour, and we do not claim predictive accuracy."

- On-chain authority: `SpatialMortgageV2.sol` derives valuation from an owner-updated oracle, enforces bounded LTV/DSR/tenor rules and stores a bounded rule score on each application.
- Pre-signature UI preview: `src/lib/mortgage.ts` computes amortisation, risk bands, health factor and rate-shock scenarios.
- Offline report: `scripts/analytics.mjs` prints deterministic EDA, a naive-vs-linear baseline, affordability stress and rule-risk validation.
- Raw dataset: twelve seeded monthly HK$/sq.ft observations per region parsed from `src/components/map/regionData.ts`. No real borrower outcomes, external market feed or credit bureau data are bundled.

## Reproducibility

```bash
npm run analytics
```

The script prints a deterministic Markdown report to stdout. It does not write CSVs or depend on generated files. `npm test` covers the reference equations in `src/lib/mortgage.ts`, not analytics output files.

Inputs:

- `src/components/map/regionData.ts`: 12 monthly price observations for Hong Kong Island, Kowloon and New Territories.
- Fixed scenario constants in `scripts/analytics.mjs`: sample area 500 sq.ft., 70% LTV, HK$80,000 monthly income, 30-year tenor, rate shocks of 0/100/200 bps.
- Valuation/rate assumptions come from the same region data used by the UI; they are teaching values, not a market feed.

## EDA — what the script checks

| Region | Mean | Min | Max | σ | CV | Avg \|MoM\| |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Hong Kong Island | 19,435.0 | 18,980 | 19,850 | 271.0 | 1.39% | 0.62% |
| Kowloon | 16,186.7 | 15,880 | 16,420 | 155.8 | 0.96% | 0.44% |
| New Territories | 12,474.2 | 12,360 | 12,640 | 88.1 | 0.71% | 0.25% |

Interpretation: the seeded series is smooth and regionally separated. It is useful for repeatable UI/report demonstrations but too small and too regular to support claims about real market volatility or forecasting.

Trend summary from the same series:

| Region | 12M change | Trend slope (HK$/sq.ft./mo) | Linear next-month estimate | Est. change |
| --- | ---: | ---: | ---: | ---: |
| Hong Kong Island | 4.58% | 76.01 | HK$19,929 | 0.40% |
| Kowloon | 3.40% | 42.87 | HK$16,465 | 0.28% |
| New Territories | -2.06% | -24.51 | HK$12,315 | -0.53% |

## Predictive baseline — honest result

- Target: monthly price level within each region's seeded 12-month series.
- Split: first 8 months train, last 4 months test, per region (`time_ordered_holdout`).
- Model 1: naive last-observed price.
- Model 2: OLS linear trend on month index, fitted with a closed-form solve.
- Metrics: MAE, RMSE and MAPE on the holdout. R² is not reported because the holdout is too small to support a meaningful claim.

| Region | Naive MAE / RMSE / MAPE | Linear MAE / RMSE / MAPE |
| --- | --- | --- |
| Hong Kong Island | 97.5 / 117.4 / 0.49% | 153.4 / 158.8 / 0.78% |
| Kowloon | 60.0 / 73.1 / 0.37% | 135.0 / 138.7 / 0.83% |
| New Territories | 52.5 / 55.9 / 0.42% | 64.3 / 69.0 / 0.52% |

Result: the naive baseline beats the linear trend on **all three metrics in all three regions**. Therefore:

- Do not claim the regression "predicts" prices.
- Do not use the regression output for approval or valuation.
- The purpose of the comparison is to show why an explicit simple baseline is required before calling anything predictive.
- V2 deliberately uses its own oracle price, not this offline model, for on-chain valuation.

## Affordability stress

A fixed synthetic case (500 sq.ft., 70% LTV, HK$80,000 monthly income, 30-year tenor) is evaluated at base, +100 bps and +200 bps:

| Region | Sample loan | Base monthly | Base DSR | +100bps DSR | +200bps DSR |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hong Kong Island | HK$6,947,500 | HK$31,684 | 39.6% | 44.6% | 50.0% |
| Kowloon | HK$5,747,000 | HK$26,209 | 32.8% | 36.9% | 41.4% |
| New Territories | HK$4,333,000 | HK$19,761 | 24.7% | 27.8% | 31.2% |

This demonstrates why the 50% DSR cap and rate shocks matter. The case is synthetic and uses regionData rates; it is not a borrower-level forecast.

## Rule-based risk validation

The TS `assessRisk` bands are evaluated for nine deterministic scenario rows: three regions × three rate shocks. The script prints DSR, LTV, rule score, band, a fixed-sigmoid stress probability and a rule-derived stress flag for each row.

Current summary:

- Rows: 9.
- Stress rate: 11.1% (one row, Hong Kong Island at +200 bps).
- Mean rule score: 95.0 for stress rows vs 81.3 for calm rows; gap 13.8.
- Spearman(score, DSR): 0.935.
- Brier(self-consistency): 0.0397.
- Bands: High 7, Elevated 2.

These figures show internal consistency between the rule score and the stress definition. They are **not** outcome validation: the sigmoid is fixed, not fitted, and the stress label is derived from DSR ≥ 50% or LTV > 70%. V2 computes a bounded on-chain score from LTV/DSR bands; the TS bands remain the richer pre-signature preview.

## Integrity checks and limitations

- `npm run analytics` is deterministic from seeded `regionData.ts`; no random seeds or network calls are involved.
- The holdout has 4 test points per region; it demonstrates baseline discipline, not statistical power.
- No real credit outcomes, no borrower default labels, no accepted/rejected historical decisions and no external market feed.
- No AUC/KS, no outcome calibration, no fairness by protected group, no backtest of liquidation outcomes, no drift monitoring and no model card.
- Brier here is a self-consistency check for a fixed sigmoid, not a predictive default calibration result.
- The 50% DSR parameter matches the 2024 HKMA headline but is a demo parameter in this codebase (`docs/REGULATORY.md`, section 8).
- V2 holds Sepolia ETH collateral and exposes a liquidation trigger, but the offline analytics script does not model liquidation outcomes. "TVL" in the UI is internal HKD accounting, not escrowed value.

## A-grade improvement plan (future work)

| Gap | Control | Acceptance evidence |
| --- | --- | --- |
| No real dataset | De-identified application/outcome data with lawful basis and DPIA | Data dictionary, lawful-basis record, train/validation/test manifest |
| No outcome metrics | AUC/KS, calibrated PD, Brier/log-loss against observed outcomes | Backtest report with out-of-time holdout |
| No fairness | Group-wise performance and adverse-impact review | Fairness report with remediation decisions |
| No drift | Monthly PSI and throughput metrics | Dashboard plus alert runbook |
| No governance | Model card, approver, change log, override policy | Signed model card and release record |
| No indexer | Event-driven subgraph for applications/loans | Query tests and reconciliation against on-chain state |

Until these are implemented, the rule score must be labelled an explainable teaching indicator, not a credit decision or a prediction.
