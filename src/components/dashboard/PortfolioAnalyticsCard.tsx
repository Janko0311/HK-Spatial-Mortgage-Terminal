import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { Contract } from 'ethers'
import { useWeb3 } from '../../context/Web3Context'
import {
  readStoredContractAddress,
  SPATIAL_MORTGAGE_ABI,
  validateDeployedContractAddress,
} from '../../lib/contract'
import { summarizeApplications, type ApplicationRecord, type PortfolioMetrics } from '../../lib/mortgage'

const CURRENCY = new Intl.NumberFormat('en-HK', { maximumFractionDigits: 0 })
const MAX_ROWS = 25n

export function PortfolioAnalyticsCard() {
  const { provider, isConnected } = useWeb3()
  const [metrics, setMetrics] = useState<PortfolioMetrics | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const activeLoadRef = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++activeLoadRef.current
    const contractAddress = readStoredContractAddress()
    if (!provider || !contractAddress) {
      if (loadId === activeLoadRef.current) {
        setMetrics(null)
        setError(null)
        setLoading(false)
      }
      return
    }

    setLoading(true)
    setError(null)

    try {
      const validation = await validateDeployedContractAddress(provider, contractAddress)
      if (!validation.ok) {
        if (loadId === activeLoadRef.current) {
          setError(validation.reason ?? 'Contract address validation failed.')
          setMetrics(null)
        }
        return
      }

      const contract = new Contract(contractAddress, SPATIAL_MORTGAGE_ABI, provider)
      const nextId = (await contract.nextApplicationId()) as bigint
      if (loadId !== activeLoadRef.current) return
      const lastId = nextId < MAX_ROWS + 1n ? nextId : MAX_ROWS + 1n
      const records: ApplicationRecord[] = []

        for (let id = 1n; id < lastId; id += 1n) {
          const app = await contract.applications(id)
          if (loadId !== activeLoadRef.current) return
          const propertyValue = BigInt(app.propertyValueHKD)
          const requested = BigInt(app.requestedLoanHKD)
          const approved = BigInt(app.approvedLoanHKD)
          const statusNumber = Number(app.status)
          const ltvPercent =
            propertyValue > 0n ? Number((requested * 10000n) / propertyValue) / 100 : 0

          records.push({
            requestedHKD: Number(requested),
            approvedHKD: Number(approved),
            ltvPercent,
            status: ['Pending', 'Approved', 'Rejected', 'Cancelled'][statusNumber] ?? 'Pending',
          })
        }

      if (loadId !== activeLoadRef.current) return
      setMetrics(summarizeApplications(records))
    } catch {
      if (loadId !== activeLoadRef.current) return
      setError('Unable to read application data from the configured contract.')
      setMetrics(null)
    } finally {
      if (loadId === activeLoadRef.current) setLoading(false)
    }
  }, [provider])

  useEffect(() => {
    void load()
    return () => {
      activeLoadRef.current += 1
    }
  }, [load, isConnected])

  return (
    <div className="glass-soft rounded-[32px] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="section-eyebrow">Portfolio Analytics</div>
          <h3 className="mt-3 text-2xl font-semibold text-white">On-chain application book</h3>
        </div>
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-300" />
          <button
            onClick={() => void load()}
            disabled={loading}
            className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 disabled:opacity-40"
            aria-label="Refresh portfolio analytics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-2xl border border-rose-400/25 bg-rose-400/8 px-4 py-3 text-xs text-rose-200">
          {error}
        </p>
      )}

      {!metrics && !error && (
        <p className="mt-4 rounded-2xl border border-white/8 bg-white/5 px-4 py-3 text-sm text-slate-400">
          Deploy the contract on Sepolia (or set VITE_SPATIAL_MORTGAGE_ADDRESS) to load
          live portfolio metrics.
        </p>
      )}

      {metrics && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">Approved TVL (simulated)</div>
              <div className="mono mt-2 text-xl text-white">
                HK${CURRENCY.format(metrics.approvedTvlHKD)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">Applications read</div>
              <div className="mono mt-2 text-xl text-white">{metrics.applicationCount}</div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">Average LTV</div>
              <div className="mono mt-2 text-xl text-white">
                {metrics.averageLtvPercent.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">Approval rate</div>
              <div className="mono mt-2 text-xl text-white">
                {metrics.approvalRatePercent.toFixed(1)}%
              </div>
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-slate-500">
            Reads up to {Number(MAX_ROWS)} applications from the deployed V1 registry.
            TVL is the sum of approved HKD figures — no funds are escrowed. V1 is a
            centralized demo admin registry; approvals are not underwriting decisions.
          </p>
        </>
      )}
    </div>
  )
}
