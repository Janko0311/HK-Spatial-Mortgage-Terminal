# Demo Analytics & Baseline Model (MILO d)

## Scope
This repo includes a **deterministic, demo-only** analytics artifact to support the COM3115 data-analytics deliverable. It is **not** production ML, not financial advice, and not an underwriting model.

## Dataset
- **Source**: seeded 12-month HK$/sq.ft values in `src/components/map/regionData.ts`.
- **Regions**: Hong Kong Island, Kowloon, New Territories.
- **Nature**: static demo data, no external market feed, no live oracle. Values are illustrative.

## Method
- **EDA**: 12M percentage change, standard deviation (volatility), trend slope.
- **Baseline model**: simple linear regression on month index (0..11) to produce a next-month point estimate. This is a transparent baseline, not a robust forecast.
- **Affordability stress**: deterministic mortgage math from `src/lib/mortgage.ts` on a sample 500 sqft, 70% LTV, HK$80k/month income, 30-year tenor; +100/+200bps rate shocks.

## How to run
```bash
npm run analytics
```

## Limitations / honesty
- Small seeded dataset (12 points/region) — insufficient for robust ML claims.
- No train/validation/test split, no hyperparameter tuning, no cross-validation, no external validation.
- Linear regression assumes linear trend and ignores seasonality, macro shocks, policy, liquidity, and transaction-level heterogeneity.
- Outputs are **demo decision-support visuals/calculations only**; they must not be used for real lending decisions.
- On-chain V1 registry stores application figures verbatim; it performs no underwriting, KYC/AML, collateral, or fund movement.
