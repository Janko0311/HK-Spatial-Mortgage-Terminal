import { readFileSync } from 'node:fs'
import { assessRisk, calculateHealthFactor, calculateLtv, calculateRepayment, rateShockScenarios } from '../src/lib/mortgage.ts'

function parseRegionData() {
  const src = readFileSync(new URL('../src/components/map/regionData.ts', import.meta.url), 'utf8')
  const keys = ['hong-kong-island', 'kowloon', 'new-territories']
  const positions = keys.map((k) => {
    const quoted = src.indexOf(`'${k}': {`)
    const unquoted = src.indexOf(`${k}: {`)
    const i = [quoted, unquoted].filter((x) => x >= 0).sort((a, b) => a - b)[0]
    return { k, i }
  }).filter((x) => typeof x.i === 'number').sort((a, b) => a.i - b.i)
  return positions.map((p, idx) => {
    const body = src.slice(p.i, positions[idx + 1]?.i ?? src.length)
    const title = body.match(/title: '([^']+)'/)?.[1] ?? p.k
    const avgPrice = Number((body.match(/avgPrice: 'HK\$ ([0-9,]+)'/)?.[1] ?? '0').replace(/,/g, ''))
    const rate = Number(body.match(/mortgageRate: '([0-9.]+)%'/)?.[1] ?? '0') / 100
    const history = [...body.matchAll(/\{ month: '([^']+)', value: ([0-9]+) \}/g)].map((m) => ({ month: m[1], value: Number(m[2]) }))
    return { key: p.k, title, avgPrice, annualRate: rate, history }
  }).filter((r) => r.history.length > 0)
}

const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
const std = (values) => { const m = mean(values); return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / values.length) }
const mae = (actual, predicted) => mean(actual.map((value, index) => Math.abs(value - predicted[index])))
const rmse = (actual, predicted) => Math.sqrt(mean(actual.map((value, index) => (value - predicted[index]) ** 2)))
const mape = (actual, predicted) => mean(actual.map((value, index) => Math.abs((value - predicted[index]) / value))) * 100
const avgAbsoluteMonthChange = (values) => mean(values.slice(1).map((value, index) => Math.abs(value - values[index]) / values[index])) * 100
const rankValues = (values) => {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value)
  const ranks = Array(values.length)
  let i = 0
  while (i < order.length) {
    let j = i
    while (j + 1 < order.length && order[j + 1].value === order[i].value) j += 1
    const averageRank = (i + j) / 2 + 1
    for (let k = i; k <= j; k += 1) ranks[order[k].index] = averageRank
    i = j + 1
  }
  return ranks
}
const spearman = (a, b) => {
  const ra = rankValues(a), rb = rankValues(b), ma = mean(ra), mb = mean(rb)
  let num = 0, da = 0, db = 0
  for (let i = 0; i < ra.length; i++) {
    num += (ra[i] - ma) * (rb[i] - mb)
    da += (ra[i] - ma) ** 2
    db += (rb[i] - mb) ** 2
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db)
}
const brierScore = (predicted, actual) => mean(predicted.map((value, index) => (value - actual[index]) ** 2))
const sigmoid = (value) => 1 / (1 + Math.exp(-value))
function linearRegression(values) {
  const n = values.length, xs = values.map((_, i) => i), xMean = mean(xs), yMean = mean(values)
  let num = 0, den = 0
  for (let i = 0; i < n; i++) { num += (xs[i] - xMean) * (values[i] - yMean); den += (xs[i] - xMean) ** 2 }
  const slope = den === 0 ? 0 : num / den
  const intercept = yMean - slope * xMean
  return { slope, predict: (x) => intercept + slope * x }
}

const regions = parseRegionData()
const trainSize = 8
const sampleArea = 500
const ltvPercent = 70
const dsrLimitPercent = 50
const income = 80000
const tenor = 30
const shocksBps = [0, 100, 200]

const results = regions.map((r) => {
  const values = r.history.map((h) => h.value)
  const first = values[0], last = values[values.length - 1]
  const pctChange = ((last - first) / first) * 100
  const vol = std(values)
  const avg = mean(values)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const cv = (vol / avg) * 100
  const mom = avgAbsoluteMonthChange(values)
  const reg = linearRegression(values)
  const predicted = reg.predict(values.length)
  const predChange = ((predicted - last) / last) * 100
  const train = values.slice(0, trainSize)
  const test = values.slice(trainSize)
  const regTrain = linearRegression(train)
  const naivePredictions = test.map(() => train[train.length - 1])
  const linearPredictions = test.map((_, index) => regTrain.predict(train.length + index))
  const holdout = {
    naiveMae: mae(test, naivePredictions),
    naiveRmse: rmse(test, naivePredictions),
    naiveMape: mape(test, naivePredictions),
    linearMae: mae(test, linearPredictions),
    linearRmse: rmse(test, linearPredictions),
    linearMape: mape(test, linearPredictions),
  }
  const valuation = r.avgPrice * sampleArea
  const sampleLoan = valuation * (ltvPercent / 100)
  const repayment = calculateRepayment({ principal: sampleLoan, annualRate: r.annualRate, tenorYears: tenor, monthlyIncome: income })
  const shocks = rateShockScenarios({ principal: sampleLoan, annualRate: r.annualRate, tenorYears: tenor, monthlyIncome: income }, shocksBps)
  return { ...r, values, pctChange, vol, avg, min, max, cv, mom, slope: reg.slope, predicted, predChange, holdout, sampleLoan, valuation, repayment, shocks }
})

const riskRows = results.flatMap((r) => r.shocks.map((scenario) => {
  const ltv = calculateLtv(r.sampleLoan, r.valuation)
  const healthFactor = calculateHealthFactor(r.sampleLoan, r.valuation, ltvPercent)
  const risk = assessRisk({ ltvPercent: ltv, dsrPercent: scenario.dsrPercent, healthFactor, valuationKnown: false })
  const stressFlag = scenario.dsrPercent >= dsrLimitPercent - 0.05 || ltv > ltvPercent ? 1 : 0
  const calibrated = sigmoid((scenario.dsrPercent - dsrLimitPercent) / 5 + (ltv - ltvPercent) / 10)
  return { region: r.title, scenario: scenario.label, dsrPercent: scenario.dsrPercent, ltv, healthFactor, risk, stressFlag, calibrated }
}))

const stressScores = riskRows.filter((row) => row.stressFlag === 1).map((row) => row.risk.score)
const calmScores = riskRows.filter((row) => row.stressFlag === 0).map((row) => row.risk.score)
const riskSummary = {
  rows: riskRows.length,
  stressRate: (riskRows.filter((row) => row.stressFlag === 1).length / riskRows.length) * 100,
  meanStressScore: stressScores.length ? mean(stressScores) : 0,
  meanCalmScore: calmScores.length ? mean(calmScores) : 0,
  spearman: spearman(riskRows.map((row) => row.risk.score), riskRows.map((row) => row.dsrPercent)),
  brier: brierScore(riskRows.map((row) => row.calibrated), riskRows.map((row) => row.stressFlag)),
  bandCounts: riskRows.reduce((acc, row) => ({ ...acc, [row.risk.band]: (acc[row.risk.band] ?? 0) + 1 }), {}),
}

console.log('# Demo Market Analytics (seeded data, deterministic)\n')
console.log('> Dataset: seeded 12-month HK$/sq.ft values in `src/components/map/regionData.ts` (demo only, no external feed).')
console.log('> Method: EDA + naive-vs-linear time-ordered holdout + deterministic rule-risk validation. Not ML, not predictive advice.\n')

console.log('## EDA\n')
console.log('| Region | Mean | Min | Max | σ | CV | Avg |MoM| |')
console.log('|---|---:|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | ${r.avg.toFixed(1)} | ${r.min.toFixed(0)} | ${r.max.toFixed(0)} | ${r.vol.toFixed(1)} | ${r.cv.toFixed(2)}% | ${r.mom.toFixed(2)}% |`)
}

console.log('\n## Trend models\n')
console.log('| Region | 12M change | Volatility (σ) | Trend slope (HK$/sqft/mo) | Linear next-month est. | Est. change |')
console.log('|---|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | ${r.pctChange.toFixed(2)}% | ${r.vol.toFixed(1)} | ${r.slope.toFixed(2)} | HK$ ${Math.round(r.predicted).toLocaleString()} | ${r.predChange.toFixed(2)}% |`)
}

console.log('\n## Naive vs linear holdout (first 8 months train, last 4 test)\n')
console.log('| Region | Naive MAE | Naive RMSE | Naive MAPE | Linear MAE | Linear RMSE | Linear MAPE |')
console.log('|---|---:|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | ${r.holdout.naiveMae.toFixed(1)} | ${r.holdout.naiveRmse.toFixed(1)} | ${r.holdout.naiveMape.toFixed(2)}% | ${r.holdout.linearMae.toFixed(1)} | ${r.holdout.linearRmse.toFixed(1)} | ${r.holdout.linearMape.toFixed(2)}% |`)
}

console.log('\n## Affordability stress (sample 500 sqft, 70% LTV, HK$80k/mo income, 30yr)\n')
console.log('| Region | Sample loan | Base monthly | Base DSR | +100bps DSR | +200bps DSR |')
console.log('|---|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | HK$ ${Math.round(r.sampleLoan).toLocaleString()} | HK$ ${Math.round(r.repayment.monthlyPayment).toLocaleString()} | ${r.repayment.dsrPercent.toFixed(1)}% | ${r.shocks[1].dsrPercent.toFixed(1)}% | ${r.shocks[2].dsrPercent.toFixed(1)}% |`)
}

console.log('\n## Rule-engine risk validation (deterministic, not default prediction)\n')
console.log('| Region | Scenario | DSR | LTV | Rule score | Band | Calibrated stress prob. | Stress flag |')
console.log('|---|---|---:|---:|---:|---|---:|---:|')
for (const row of riskRows) {
  console.log(`| ${row.region} | ${row.scenario} | ${row.dsrPercent.toFixed(1)}% | ${row.ltv.toFixed(1)}% | ${row.risk.score.toFixed(0)} | ${row.risk.band} | ${row.calibrated.toFixed(3)} | ${row.stressFlag} |`)
}
console.log(`\nRisk summary: ${riskSummary.rows} scenario rows; stress rate ${riskSummary.stressRate.toFixed(1)}%; mean rule score stress ${riskSummary.meanStressScore.toFixed(1)} vs calm ${riskSummary.meanCalmScore.toFixed(1)} (gap ${(riskSummary.meanStressScore - riskSummary.meanCalmScore).toFixed(1)}); Spearman(score, DSR) ${riskSummary.spearman.toFixed(3)}; Brier(self-consistency) ${riskSummary.brier.toFixed(4)}; bands ${JSON.stringify(riskSummary.bandCounts)}.`)
console.log('\n_Calibration is a fixed sigmoid, not fitted; labels are rule-derived from DSR >= 50% (0.05pp rounding tolerance) or LTV > 70. Brier here checks internal consistency, not predictive default accuracy._')
console.log('\n_Generated for COM3115 demo; deterministic from seeded data._')
