# Demo Analytics & Baseline Model (MILO d)

## Scope
This repo includes a **deterministic, demo-only** analytics artifact to support the COM3115 data-analytics deliverable. It is **not** production ML, not financial advice, and not an underwriting model. The script now reports EDA, a time-ordered naive-vs-linear baseline comparison, affordability stress, and rule-engine validation metrics.

## Dataset
- **Source**: seeded 12-month HK$/sq.ft values in `src/components/map/regionData.ts`.
- **Regions**: Hong Kong Island, Kowloon, New Territories.
- **Nature**: static demo data, no external market feed, no live oracle, no borrower outcomes. Values are illustrative.

## Method
- **EDA**: mean, min, max, population standard deviation (σ), coefficient of variation (CV), average absolute month-over-month change, 12M percentage change, and ordinary-least-squares trend slope.
- **Forecast validation**: strict time-ordered split — first 8 months train, last 4 months test. Compare a naive last-value carry-forward with a linear regression fitted on the training window using MAE, RMSE and MAPE on the holdout. No shuffling, so no look-ahead leakage.
- **Affordability stress**: deterministic mortgage math from `src/lib/mortgage.ts` on a sample 500 sqft, 70% LTV, HK$80k/month income, 30-year tenor; +100/+200 bps rate shocks.
- **Rule-risk validation**: for each region × scenario, run `assessRisk` (`src/lib/mortgage.ts`) on LTV, DSR, health factor and simulated-valuation status. A stress flag is set at DSR ≥ 50% (the HKMA headline limit, with a 0.05pp rounding tolerance) or LTV > 70%. A fixed (not fitted) sigmoid maps DSR/LTV to a calibration-style probability; Spearman rank correlation and Brier score measure **internal consistency only**, not default prediction.

## How to run
```bash
npm run analytics
```

## Reproduced output (checked 30 Nov 2026)

### EDA

| Region | Mean | Min | Max | σ | CV | Avg \|MoM\| |
|---|---:|---:|---:|---:|---:|---:|
| Hong Kong Island | 19,435.0 | 18,980 | 19,850 | 271.0 | 1.39% | 0.62% |
| Kowloon | 16,186.7 | 15,880 | 16,420 | 155.8 | 0.96% | 0.44% |
| New Territories | 12,474.2 | 12,360 | 12,640 | 88.1 | 0.71% | 0.25% |

### Trend models

| Region | 12M change | Trend slope (HK$/sqft/mo) | Linear next-month est. | Est. change |
|---|---:|---:|---:|---:|
| Hong Kong Island | 4.58% | 76.01 | HK$ 19,929 | 0.40% |
| Kowloon | 3.40% | 42.87 | HK$ 16,465 | 0.28% |
| New Territories | -2.06% | -24.51 | HK$ 12,315 | -0.53% |

### Naive vs linear holdout (8 train / 4 test)

| Region | Naive MAE | Naive RMSE | Naive MAPE | Linear MAE | Linear RMSE | Linear MAPE |
|---|---:|---:|---:|---:|---:|---:|
| Hong Kong Island | 97.5 | 117.4 | 0.49% | 153.4 | 158.8 | 0.78% |
| Kowloon | 60.0 | 73.1 | 0.37% | 135.0 | 138.7 | 0.83% |
| New Territories | 52.5 | 55.9 | 0.42% | 64.3 | 69.0 | 0.52% |

### Affordability stress

| Region | Sample loan | Base monthly | Base DSR | +100bps DSR | +200bps DSR |
|---|---:|---:|---:|---:|---:|
| Hong Kong Island | HK$ 6,947,500 | HK$ 31,684 | 39.6% | 44.6% | 50.0% |
| Kowloon | HK$ 5,747,000 | HK$ 26,209 | 32.8% | 36.9% | 41.4% |
| New Territories | HK$ 4,333,000 | HK$ 19,761 | 24.7% | 27.8% | 31.2% |

### Rule-risk validation

| Region | Scenario | DSR | LTV | Rule score | Band | Calibrated stress prob. | Stress flag |
|---|---|---:|---:|---:|---|---:|---:|
| Hong Kong Island | Base | 39.6% | 70.0% | 80 | High | 0.111 | 0 |
| Hong Kong Island | +100 bps | 44.6% | 70.0% | 95 | High | 0.255 | 0 |
| Hong Kong Island | +200 bps | 50.0% | 70.0% | 95 | High | 0.500 | 1 |
| Kowloon | Base | 32.8% | 70.0% | 80 | High | 0.031 | 0 |
| Kowloon | +100 bps | 36.9% | 70.0% | 80 | High | 0.068 | 0 |
| Kowloon | +200 bps | 41.4% | 70.0% | 95 | High | 0.151 | 0 |
| New Territories | Base | 24.7% | 70.0% | 70 | Elevated | 0.006 | 0 |
| New Territories | +100 bps | 27.8% | 70.0% | 70 | Elevated | 0.012 | 0 |
| New Territories | +200 bps | 31.2% | 70.0% | 80 | High | 0.023 | 0 |

Summary: **9** scenario rows, **11.1%** stress rate, mean rule score **95.0** in stress vs **81.3** in non-stress (gap **13.8**), Spearman(score, DSR) **0.935**, Brier(self-consistency) **0.0397**, bands **High: 7 / Elevated: 2**.

## Interpretation
- The **naive baseline beats linear regression on every holdout metric** for all three regions. With only eight training points, the linear trend overfits the seeded path; the honest conclusion is that this dataset provides no evidence that linear regression is better than carrying the last value forward.
- Hong Kong Island has the highest dispersion (σ 271.0, CV 1.39%) and is the only sample that reaches the 50% DSR stress line under +200 bps. New Territories is the cheapest and the only region with a negative 12M seeded change (-2.06%).
- The rule score is monotonically aligned with DSR across the scenario grid (Spearman 0.935), and the single stress row scores 13.8 points above the non-stress mean. This demonstrates **internal coherence**, not predictive accuracy.

## Limitations / honesty
- Small seeded dataset (12 points/region, 8/4 split) — insufficient for robust ML claims.
- No default/repayment outcomes, no hyperparameter tuning, no cross-validation, no external validation, and no fitted calibration.
- The Brier score uses labels derived from the same DSR/LTV inputs as the fixed calibration, so it is a self-consistency check only. It must not be reported as an out-of-sample default-prediction score.
- Linear regression assumes a linear trend and ignores seasonality, macro shocks, policy, liquidity, and transaction-level heterogeneity.
- Outputs are **demo decision-support visuals/calculations only**; they must not be used for real lending decisions.
- The V1 on-chain registry stores application figures verbatim; it performs no underwriting, KYC/AML, collateral, or fund movement.
