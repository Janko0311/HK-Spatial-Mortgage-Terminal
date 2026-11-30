import { useMemo } from 'react'
import { Activity, AlertTriangle, ShieldCheck } from 'lucide-react'
import {
  amortizationSchedule,
  assessRisk,
  calculateHealthFactor,
  calculateLtv,
  rateShockScenarios,
  type RiskBand,
} from '../../lib/mortgage'

type Props = {
  loanHKD: number
  valuationHKD: number
  valuationKnown: boolean
  annualRate: number
  monthlyIncome: number
  tenorYears: number
  maxLtvPercent: number
  compact?: boolean
  showDsr?: boolean
}

const BAND_STYLE: Record<RiskBand, string> = {
  Low: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200',
  Moderate: 'border-sky-400/25 bg-sky-400/10 text-sky-200',
  Elevated: 'border-amber-400/25 bg-amber-400/10 text-amber-200',
  High: 'border-rose-400/25 bg-rose-400/10 text-rose-200',
}

const CURRENCY = new Intl.NumberFormat('en-HK', { maximumFractionDigits: 0 })

export function RiskAnalyticsPanel({
  loanHKD,
  valuationHKD,
  valuationKnown,
  annualRate,
  monthlyIncome,
  tenorYears,
  maxLtvPercent,
  compact = false,
  showDsr = true,
}: Props) {
  const analysis = useMemo(() => {
    const ltvPercent = calculateLtv(loanHKD, valuationHKD)
    const healthFactor = calculateHealthFactor(loanHKD, valuationHKD, maxLtvPercent)
    const income = monthlyIncome > 0 ? monthlyIncome : 0
    const baseFigures = rateShockScenarios(
      { principal: loanHKD, annualRate, tenorYears, monthlyIncome },
      [0]
    )[0]
    const scenarios = rateShockScenarios(
      { principal: loanHKD, annualRate, tenorYears, monthlyIncome },
      [0, 100, 200]
    ).map((scenario) => ({
      ...scenario,
      dsrPercent: income > 0 ? (scenario.monthlyPayment / income) * 100 : 0,
    }))
    const dsrPercent = income > 0 ? (baseFigures.monthlyPayment / income) * 100 : 0
    const completeRisk = assessRisk({ ltvPercent, dsrPercent, healthFactor, valuationKnown })
    const schedule = amortizationSchedule(
      { principal: loanHKD, annualRate, tenorYears, monthlyIncome },
      compact ? 4 : 6
    )

    return { ltvPercent, healthFactor, scenarios, schedule, risk: completeRisk }
  }, [
    annualRate,
    compact,
    loanHKD,
    maxLtvPercent,
    monthlyIncome,
    tenorYears,
    valuationHKD,
    valuationKnown,
  ])

  const hfWidth = Math.max(0, Math.min(100, (analysis.healthFactor / 2) * 100))

  return (
    <div className="glass-soft rounded-[24px] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="section-eyebrow">Quant Risk Engine</div>
        <span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-violet-200">
          Simulated
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-2">
          <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400">Risk score</div>
          <div className="mono mt-1 text-lg text-white">{analysis.risk.score}</div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-2">
          <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400">Health</div>
          <div className="mono mt-1 text-lg text-white">{analysis.healthFactor.toFixed(2)}x</div>
        </div>
        <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-2">
          <div className="text-[10px] uppercase tracking-[0.14em] text-slate-400">LTV</div>
          <div className="mono mt-1 text-lg text-white">{analysis.ltvPercent.toFixed(1)}%</div>
        </div>
      </div>

      <div
        className={`mt-3 flex items-center gap-2 rounded-full border px-3 py-2 text-[11px] ${BAND_STYLE[analysis.risk.band]}`}
      >
        {analysis.risk.band === 'Low' ? (
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{analysis.risk.band} risk · rule-based score (not a credit decision)</span>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex justify-between text-[10px] uppercase tracking-[0.14em] text-slate-400">
          <span>Collateral buffer</span>
          <span className="mono">target ≥ 1.25x</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/8">
          <div
            className={`h-full rounded-full ${analysis.healthFactor >= 1.25 ? 'bg-emerald-400' : analysis.healthFactor >= 1 ? 'bg-amber-400' : 'bg-rose-400'}`}
            style={{ width: `${hfWidth}%` }}
          />
        </div>
      </div>

      {analysis.risk.reasons.length > 0 && (
        <ul className="mt-3 space-y-1 text-[11px] leading-5 text-slate-400">
          {analysis.risk.reasons.slice(0, compact ? 2 : 4).map((reason) => (
            <li key={reason}>· {reason}</li>
          ))}
        </ul>
      )}

      <div className="mt-5">
        <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-400">
          <Activity className="h-3.5 w-3.5" />
          Rate shock scenarios
        </div>
        <div className="overflow-hidden rounded-2xl border border-white/8">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-white/5 text-slate-400">
              <tr>
                <th className="px-3 py-2 font-normal">Scenario</th>
                <th className="px-3 py-2 text-right font-normal">Rate</th>
                <th className="px-3 py-2 text-right font-normal">Monthly</th>
                {showDsr && <th className="px-3 py-2 text-right font-normal">DSR</th>}
              </tr>
            </thead>
            <tbody>
              {analysis.scenarios.map((scenario) => (
                <tr key={scenario.label} className="border-t border-white/8">
                  <td className="px-3 py-2 text-white">{scenario.label}</td>
                  <td className="mono px-3 py-2 text-right text-slate-300">
                    {(scenario.annualRate * 100).toFixed(3)}%
                  </td>
                  <td className="mono px-3 py-2 text-right text-white">
                    HK${CURRENCY.format(scenario.monthlyPayment)}
                  </td>
                  {showDsr && (
                    <td
                      className={`mono px-3 py-2 text-right ${scenario.dsrPercent > 50 ? 'text-rose-300' : 'text-emerald-300'}`}
                    >
                      {scenario.dsrPercent.toFixed(1)}%
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {!compact && (
        <div className="mt-5">
          <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-slate-400">
            Amortisation preview (first {analysis.schedule.length} months)
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/8">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="px-3 py-2 font-normal">Month</th>
                  <th className="px-3 py-2 text-right font-normal">Payment</th>
                  <th className="px-3 py-2 text-right font-normal">Interest</th>
                  <th className="px-3 py-2 text-right font-normal">Balance</th>
                </tr>
              </thead>
              <tbody>
                {analysis.schedule.map((row) => (
                  <tr key={row.month} className="border-t border-white/8">
                    <td className="mono px-3 py-2 text-slate-300">{row.month}</td>
                    <td className="mono px-3 py-2 text-right text-white">
                      HK${CURRENCY.format(row.payment)}
                    </td>
                    <td className="mono px-3 py-2 text-right text-slate-300">
                      HK${CURRENCY.format(row.interest)}
                    </td>
                    <td className="mono px-3 py-2 text-right text-slate-300">
                      HK${CURRENCY.format(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="mt-3 text-[10px] leading-4 text-slate-500">
        Deterministic rule-based score from simulated inputs. Not a credit decision, not
        oracle-attested, and not sent to the contract.
      </p>
    </div>
  )
}
