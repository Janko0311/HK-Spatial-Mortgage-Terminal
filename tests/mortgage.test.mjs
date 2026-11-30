import test from 'node:test'
import assert from 'node:assert/strict'

import {
  amortizationSchedule,
  assessRisk,
  calculateEffectiveLoan,
  calculateHealthFactor,
  calculateLtv,
  calculateRepayment,
  rateShockScenarios,
  summarizeApplications,
} from '../src/lib/mortgage.ts'

test('calculateRepayment guards invalid terms', () => {
  const result = calculateRepayment({ principal: 1_000_000, annualRate: 0.035, tenorYears: 0, monthlyIncome: 40_000 })
  assert.equal(result.months, 0)
  assert.equal(result.monthlyPayment, 0)
  assert.equal(result.dsrPercent, 0)

  const zeroIncome = calculateRepayment({ principal: 1_000_000, annualRate: 0.035, tenorYears: 30, monthlyIncome: 0 })
  assert.equal(zeroIncome.months, 360)
  assert.equal(zeroIncome.dsrPercent, 0)

  const extremeTenor = calculateRepayment({ principal: 1_000_000, annualRate: 0.035, tenorYears: 101, monthlyIncome: 40_000 })
  assert.equal(extremeTenor.months, 0)
  assert.equal(extremeTenor.monthlyPayment, 0)

  const boundaryTenor = calculateRepayment({ principal: 1_000_000, annualRate: 0.035, tenorYears: 100, monthlyIncome: 40_000 })
  assert.equal(boundaryTenor.months, 1200)
  assert.ok(Number.isFinite(boundaryTenor.monthlyPayment))
  assert.ok(boundaryTenor.monthlyPayment > 0)

  const extremeRate = calculateRepayment({ principal: 1_000_000, annualRate: 1.5, tenorYears: 30, monthlyIncome: 40_000 })
  assert.equal(extremeRate.months, 0)
  assert.equal(extremeRate.monthlyPayment, 0)
})

test('calculateRepayment follows amortisation relationships', () => {
  const result = calculateRepayment({ principal: 1_000_000, annualRate: 0.036, tenorYears: 30, monthlyIncome: 40_000 })
  assert.equal(result.months, 360)
  assert.ok(Math.abs(result.monthlyRate - 0.003) < 1e-12)
  assert.ok(result.monthlyPayment > 1_000_000 / 360)
  assert.ok(result.totalRepayment > 1_000_000)
  assert.ok(result.totalInterest > 0)
  assert.ok(Math.abs(result.dsrPercent - (result.monthlyPayment / 40_000) * 100) < 1e-9)
})

test('calculateLtv and calculateHealthFactor reflect the 70% reference cap', () => {
  assert.equal(calculateLtv(700_000, 1_000_000), 70)
  assert.equal(calculateLtv(100_000, 0), 0)
  assert.equal(calculateHealthFactor(700_000, 1_000_000, 70), 1)
  assert.equal(calculateHealthFactor(800_000, 1_000_000, 70), 0.875)
  assert.equal(calculateHealthFactor(0, 1_000_000, 70), 0)
  assert.equal(calculateEffectiveLoan(1_000_000, 20), 800_000)
  assert.ok(Math.abs(calculateLtv(calculateEffectiveLoan(1_000_000, 20), 1_000_000) - 80) < 1e-9)
})

test('amortizationSchedule reduces balance and respects its row limit', () => {
  const rows = amortizationSchedule({ principal: 1_000_000, annualRate: 0.036, tenorYears: 30, monthlyIncome: 40_000 }, 12)
  assert.equal(rows.length, 12)
  assert.equal(rows[0].month, 1)
  assert.ok(rows[0].interest > 0)
  assert.ok(rows[0].balance < 1_000_000)
  assert.ok(rows[11].balance < rows[0].balance)
})

test('rateShockScenarios increases payment and DSR', () => {
  const input = { principal: 1_000_000, annualRate: 0.035, tenorYears: 30, monthlyIncome: 40_000 }
  const scenarios = rateShockScenarios(input)
  assert.equal(scenarios.length, 3)
  assert.equal(scenarios[0].label, 'Base')
  assert.equal(scenarios[0].paymentDelta, 0)
  assert.ok(scenarios[1].monthlyPayment > scenarios[0].monthlyPayment)
  assert.ok(scenarios[2].dsrPercent > scenarios[1].dsrPercent)
})

test('assessRisk separates low and high risk profiles', () => {
  const low = assessRisk({ ltvPercent: 60, dsrPercent: 25, healthFactor: 1.4, valuationKnown: true })
  const high = assessRisk({ ltvPercent: 85, dsrPercent: 65, healthFactor: 0.8, valuationKnown: false })

  assert.equal(low.band, 'Low')
  assert.equal(high.band, 'High')
  assert.ok(high.score > low.score)
  assert.ok(high.reasons.some((reason) => reason.includes('LTV above 80%')))
})

test('summarizeApplications aggregates portfolio metrics', () => {
  const metrics = summarizeApplications([
    { requestedHKD: 700_000, approvedHKD: 700_000, ltvPercent: 70, status: 'Approved' },
    { requestedHKD: 900_000, approvedHKD: 0, ltvPercent: 90, status: 'Rejected' },
    { requestedHKD: 500_000, approvedHKD: 450_000, ltvPercent: 50, status: 'Approved' },
  ])

  assert.equal(metrics.applicationCount, 3)
  assert.equal(metrics.approvedCount, 2)
  assert.equal(metrics.totalRequestedHKD, 2_100_000)
  assert.equal(metrics.approvedTvlHKD, 1_150_000)
  assert.equal(metrics.averageLtvPercent, 70)
  assert.ok(Math.abs(metrics.approvalRatePercent - 66.6667) < 0.001)
})
