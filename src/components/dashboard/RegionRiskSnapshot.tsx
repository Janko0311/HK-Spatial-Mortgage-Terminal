import { RiskAnalyticsPanel } from './RiskAnalyticsPanel'
import { REGION_MARKET_DATA, type RegionKey } from '../map/regionData'
import { parseMarketPrice } from '../../lib/wallet'

type Props = {
  selectedRegion: RegionKey | null
}

const MAX_LTV_PERCENT = 70

export function RegionRiskSnapshot({ selectedRegion }: Props) {
  if (!selectedRegion) {
    return (
      <div className="glass-soft rounded-[32px] p-6">
        <div className="section-eyebrow">Regional Risk Snapshot</div>
        <h3 className="mt-3 text-2xl font-semibold text-white">Quant view by region</h3>
        <div className="mt-6 rounded-2xl border border-white/8 bg-white/5 p-8 text-center text-sm text-slate-400">
          Select a region to see its health factor, rate shocks and amortisation preview.
        </div>
      </div>
    )
  }

  const data = REGION_MARKET_DATA[selectedRegion]
  const pricePerSqFt = parseMarketPrice(data.avgPrice)
  const valuation = pricePerSqFt * 500
  const loan = valuation * (MAX_LTV_PERCENT / 100)
  const annualRate = Number(data.mortgageRate.replace(/[^0-9.]/g, '')) / 100

  return (
    <div className="glass-card rounded-[32px] p-5">
      <div className="section-eyebrow">Regional Risk Snapshot · {data.title}</div>
      <div className="mt-3">
        <RiskAnalyticsPanel
          loanHKD={loan}
          valuationHKD={valuation}
          valuationKnown
          annualRate={annualRate}
          monthlyIncome={0}
          tenorYears={30}
          maxLtvPercent={MAX_LTV_PERCENT}
          showDsr={false}
        />
      </div>
      <p className="mt-3 text-[11px] leading-5 text-slate-500">
        DSR is not shown here: no verified borrower income is available for this regional preview.
      </p>
    </div>
  )
}
