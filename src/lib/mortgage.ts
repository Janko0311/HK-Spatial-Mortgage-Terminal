export type RepaymentInput = {
  principal: number
  annualRate: number
  tenorYears: number
  monthlyIncome: number
}

export type RepaymentFigures = {
  months: number
  monthlyRate: number
  monthlyPayment: number
  totalRepayment: number
  totalInterest: number
  dsrPercent: number
}

export type ScheduleRow = {
  month: number
  payment: number
  interest: number
  principal: number
  balance: number
}

export type Scenario = {
  label: string
  shockBps: number
  annualRate: number
  monthlyPayment: number
  paymentDelta: number
  dsrPercent: number
}

export type RiskBand = 'Low' | 'Moderate' | 'Elevated' | 'High'

export type RiskInput = {
  ltvPercent: number
  dsrPercent: number
  healthFactor: number
  valuationKnown: boolean
}

export type RiskAssessment = {
  band: RiskBand
  score: number
  reasons: string[]
}

export type ApplicationRecord = {
  requestedHKD: number
  approvedHKD: number
  ltvPercent: number
  status: string
}

export type PortfolioMetrics = {
  applicationCount: number
  approvedCount: number
  totalRequestedHKD: number
  approvedTvlHKD: number
  averageLtvPercent: number
  approvalRatePercent: number
}

const finite = (value: number): boolean => Number.isFinite(value)

const positive = (value: number): boolean => finite(value) && value > 0

const safe = (value: number): number => (finite(value) ? value : 0)

const MAX_TENOR_YEARS = 100
const MAX_ANNUAL_RATE = 1

export function calculateRepayment(input: RepaymentInput): RepaymentFigures {
  const principal = safe(input.principal)
  const annualRate = safe(input.annualRate)
  const income = safe(input.monthlyIncome)
  const tenorYears = safe(input.tenorYears)
  const months =
    positive(tenorYears) && tenorYears <= MAX_TENOR_YEARS ? Math.max(1, Math.floor(tenorYears) * 12) : 0

  if (months === 0 || principal <= 0 || annualRate < 0 || annualRate > MAX_ANNUAL_RATE) {
    return {
      months: 0,
      monthlyRate: 0,
      monthlyPayment: 0,
      totalRepayment: 0,
      totalInterest: 0,
      dsrPercent: 0,
    }
  }

  const monthlyRate = annualRate / 12
  const growth = Math.pow(1 + monthlyRate, months)
  const monthlyPayment =
    monthlyRate === 0 ? principal / months : (principal * monthlyRate * growth) / (growth - 1)
  const totalRepayment = monthlyPayment * months

  if (!Number.isFinite(monthlyPayment) || !Number.isFinite(totalRepayment)) {
    return {
      months: 0,
      monthlyRate: 0,
      monthlyPayment: 0,
      totalRepayment: 0,
      totalInterest: 0,
      dsrPercent: 0,
    }
  }

  return {
    months,
    monthlyRate,
    monthlyPayment: safe(monthlyPayment),
    totalRepayment: safe(totalRepayment),
    totalInterest: safe(totalRepayment - principal),
    dsrPercent: positive(income) ? safe((monthlyPayment / income) * 100) : 0,
  }
}

export function calculateEffectiveLoan(loanHKD: number, downPaymentPercent: number): number {
  const loan = safe(loanHKD)
  const downPayment = Math.min(100, Math.max(0, safe(downPaymentPercent)))
  if (loan <= 0) return 0
  return safe(loan * (1 - downPayment / 100))
}

export function calculateLtv(loanHKD: number, valuationHKD: number): number {
  if (!positive(loanHKD) || !positive(valuationHKD)) return 0
  return (loanHKD / valuationHKD) * 100
}

export function calculateHealthFactor(
  loanHKD: number,
  valuationHKD: number,
  maxLtvPercent: number
): number {
  if (!positive(loanHKD) || !positive(valuationHKD) || !positive(maxLtvPercent)) return 0
  return (valuationHKD * (maxLtvPercent / 100)) / loanHKD
}

export function amortizationSchedule(input: RepaymentInput, maxRows = 12): ScheduleRow[] {
  const figures = calculateRepayment(input)
  if (figures.months === 0) return []

  let balance = safe(input.principal)
  const rows: ScheduleRow[] = []
  const limit = Math.min(Math.max(1, Math.floor(maxRows)), figures.months)

  for (let month = 1; month <= limit; month += 1) {
    const interest = balance * figures.monthlyRate
    const payment = Math.min(figures.monthlyPayment, balance + interest)
    const principalPaid = Math.max(0, payment - interest)
    balance = Math.max(0, balance - principalPaid)
    rows.push({
      month,
      payment: safe(payment),
      interest: safe(interest),
      principal: safe(principalPaid),
      balance: safe(balance),
    })
  }

  return rows
}

export function rateShockScenarios(input: RepaymentInput, shocksBps: number[] = [0, 100, 200]): Scenario[] {
  const base = calculateRepayment(input)

  return shocksBps.map((shockBps) => {
    const annualRate = Math.max(0, safe(input.annualRate) + safe(shockBps) / 10000)
    const shocked = calculateRepayment({ ...input, annualRate })

    return {
      label: shockBps === 0 ? 'Base' : `+${shockBps} bps`,
      shockBps,
      annualRate,
      monthlyPayment: shocked.monthlyPayment,
      paymentDelta: shocked.monthlyPayment - base.monthlyPayment,
      dsrPercent: shocked.dsrPercent,
    }
  })
}

export function assessRisk(input: RiskInput): RiskAssessment {
  const reasons: string[] = []
  let score = 0

  const ltv = safe(input.ltvPercent)
  if (ltv > 80) {
    score += 65
    reasons.push('LTV above 80% — no standard collateral buffer')
  } else if (ltv > 70) {
    score += 45
    reasons.push('LTV above the 70% reference cap')
  } else if (ltv > 60) {
    score += 25
    reasons.push('LTV in the 60–70% watch band')
  } else if (ltv > 50) {
    score += 10
  }

  const dsr = safe(input.dsrPercent)
  if (dsr > 60) {
    score += 60
    reasons.push('DSR above 60% — affordability stress')
  } else if (dsr > 50) {
    score += 45
    reasons.push('DSR above 50%')
  } else if (dsr > 40) {
    score += 25
    reasons.push('DSR in the 40–50% watch band')
  } else if (dsr > 30) {
    score += 10
  }

  const hf = safe(input.healthFactor)
  if (hf <= 0) {
    score += 65
    reasons.push('Health factor unavailable — collateral not verified')
  } else if (hf < 0.9) {
    score += 65
    reasons.push('Health factor below liquidation threshold')
  } else if (hf < 1) {
    score += 45
    reasons.push('Health factor below 1.0')
  } else if (hf < 1.25) {
    score += 25
    reasons.push('Collateral buffer below 25%')
  } else if (hf < 1.5) {
    score += 10
  }

  if (!input.valuationKnown) {
    score += 20
    reasons.push('Valuation is simulated, not oracle-attested')
  }

  const bounded = Math.max(0, Math.min(100, score))
  const band: RiskBand = bounded < 25 ? 'Low' : bounded < 50 ? 'Moderate' : bounded < 75 ? 'Elevated' : 'High'

  return { band, score: bounded, reasons }
}

export function summarizeApplications(records: ApplicationRecord[]): PortfolioMetrics {
  const totalRequestedHKD = records.reduce((sum, item) => sum + safe(item.requestedHKD), 0)
  const approved = records.filter((item) => item.status === 'Approved')
  const approvedTvlHKD = approved.reduce((sum, item) => sum + safe(item.approvedHKD), 0)
  const ltvSum = records.reduce((sum, item) => sum + safe(item.ltvPercent), 0)

  return {
    applicationCount: records.length,
    approvedCount: approved.length,
    totalRequestedHKD,
    approvedTvlHKD,
    averageLtvPercent: records.length ? ltvSum / records.length : 0,
    approvalRatePercent: records.length ? (approved.length / records.length) * 100 : 0,
  }
}
