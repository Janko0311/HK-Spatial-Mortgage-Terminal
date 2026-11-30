import { readFileSync } from 'node:fs'
import { calculateRepayment, rateShockScenarios } from '../src/lib/mortgage.ts'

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
function linearRegression(values) {
  const n = values.length, xs = values.map((_, i) => i), xMean = mean(xs), yMean = mean(values)
  let num = 0, den = 0
  for (let i = 0; i < n; i++) { num += (xs[i] - xMean) * (values[i] - yMean); den += (xs[i] - xMean) ** 2 }
  const slope = den === 0 ? 0 : num / den
  const intercept = yMean - slope * xMean
  return { slope, predict: (x) => intercept + slope * x }
}

const regions = parseRegionData()
const results = regions.map((r) => {
  const values = r.history.map((h) => h.value)
  const first = values[0], last = values[values.length - 1]
  const pctChange = ((last - first) / first) * 100
  const vol = std(values)
  const reg = linearRegression(values)
  const predicted = reg.predict(values.length)
  const predChange = ((predicted - last) / last) * 100
  const sampleLoan = r.avgPrice * 500 * 0.7
  const income = 80000, tenor = 30
  const repayment = calculateRepayment({ principal: sampleLoan, annualRate: r.annualRate, tenorYears: tenor, monthlyIncome: income })
  const shocks = rateShockScenarios({ principal: sampleLoan, annualRate: r.annualRate, tenorYears: tenor, monthlyIncome: income }, [0, 100, 200])
  return { ...r, pctChange, vol, slope: reg.slope, predicted, predChange, sampleLoan, repayment, shocks }
})

console.log('# Demo Market Analytics (seeded data, deterministic)\n')
console.log('> Dataset: seeded 12-month HK$/sq.ft values in `src/components/map/regionData.ts` (demo only, no external feed).')
console.log('> Method: descriptive stats + simple linear regression + mortgage stress scenarios. Not ML, not predictive advice.\n')
console.log('| Region | 12M change | Volatility (σ) | Trend slope (HK$/sqft/mo) | Linear next-month est. | Est. change |')
console.log('|---|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | ${r.pctChange.toFixed(2)}% | ${r.vol.toFixed(1)} | ${r.slope.toFixed(2)} | HK$ ${Math.round(r.predicted).toLocaleString()} | ${r.predChange.toFixed(2)}% |`)
}
console.log('\n## Affordability stress (sample 500 sqft, 70% LTV, HK$80k/mo income, 30yr)\n')
console.log('| Region | Sample loan | Base monthly | Base DSR | +100bps DSR | +200bps DSR |')
console.log('|---|---:|---:|---:|---:|---:|')
for (const r of results) {
  console.log(`| ${r.title} | HK$ ${Math.round(r.sampleLoan).toLocaleString()} | HK$ ${Math.round(r.repayment.monthlyPayment).toLocaleString()} | ${r.repayment.dsrPercent.toFixed(1)}% | ${r.shocks[1].dsrPercent.toFixed(1)}% | ${r.shocks[2].dsrPercent.toFixed(1)}% |`)
}
console.log('\n_Generated for COM3115 demo; deterministic from seeded data._')
