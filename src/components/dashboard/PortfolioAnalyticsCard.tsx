import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { Contract, formatEther } from 'ethers'
import { useWeb3 } from '../../context/Web3Context'
import {
  readStoredContractAddress,
  SPATIAL_MORTGAGE_ABI,
  validateDeployedContractAddress,
} from '../../lib/contract'
import { summarizeApplications, type ApplicationRecord, type PortfolioMetrics } from '../../lib/mortgage'

const CURRENCY = new Intl.NumberFormat('en-HK', { maximumFractionDigits: 0 })
const MAX_ROWS = 50n
const MULTICALL3_ADDRESS = '0xcA11bde05977b3631167028862bE2a173976CA11'
const MULTICALL3_ABI = [
  'function aggregate3((address target, bool allowFailure, bytes callData)[] calls) view returns ((bool success, bytes returnData)[] returnData)',
]

const STATUS_NAMES = [
  'Pending',
  'Approved',
  'Rejected',
  'Cancelled',
  'Active',
  'Repaid',
  'Liquidated',
] as const

type ApplicationRow = {
  propertyValueHKD: bigint
  requestedLoanHKD: bigint
  approvedLoanHKD: bigint
  ltvBps: bigint
  status: bigint
}

type PortfolioTotals = {
  totalApplications: bigint
  requestedHKD: bigint
  approvedHKD: bigint
  debtHKD: bigint
  lockedCollateralWei: bigint
}

const toSafeNumber = (value: bigint) =>
  value > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(value)

export function PortfolioAnalyticsCard() {
  const { provider, isConnected } = useWeb3()
  const [metrics, setMetrics] = useState<PortfolioMetrics | null>(null)
  const [totals, setTotals] = useState<PortfolioTotals | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const activeLoadRef = useRef(0)

  const load = useCallback(async () => {
    const loadId = ++activeLoadRef.current
    const contractAddress = readStoredContractAddress()
    if (!provider || !contractAddress) {
      if (loadId === activeLoadRef.current) {
        setMetrics(null)
        setTotals(null)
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
          setTotals(null)
        }
        return
      }

      const contract = new Contract(contractAddress, SPATIAL_MORTGAGE_ABI, provider)
      const nextId = (await contract.nextApplicationId()) as bigint
      const lastId = nextId - 1n
      let rows: ApplicationRow[] = []

      if (lastId > 0n) {
        const fromId = 1n
        const toId = lastId < MAX_ROWS ? lastId : MAX_ROWS
        const calls = [
          {
            target: contractAddress,
            allowFailure: false,
            callData: contract.interface.encodeFunctionData('getApplications', [fromId, toId]),
          },
        ]

        try {
          const multicall = new Contract(MULTICALL3_ADDRESS, MULTICALL3_ABI, provider)
          const results = (await multicall.aggregate3(calls)) as Array<{
            success: boolean
            returnData: string
          }>
          if (!results[0]?.success) throw new Error('Multicall read failed')
          const decoded = contract.interface.decodeFunctionResult(
            'getApplications',
            results[0].returnData,
          )
          rows = (decoded[0] as ApplicationRow[]).map((row) => ({
            propertyValueHKD: BigInt(row.propertyValueHKD),
            requestedLoanHKD: BigInt(row.requestedLoanHKD),
            approvedLoanHKD: BigInt(row.approvedLoanHKD),
            ltvBps: BigInt(row.ltvBps),
            status: BigInt(row.status),
          }))
        } catch {
          const decoded = (await contract.getApplications(fromId, toId)) as ApplicationRow[]
          rows = decoded.map((row) => ({
            propertyValueHKD: BigInt(row.propertyValueHKD),
            requestedLoanHKD: BigInt(row.requestedLoanHKD),
            approvedLoanHKD: BigInt(row.approvedLoanHKD),
            ltvBps: BigInt(row.ltvBps),
            status: BigInt(row.status),
          }))
        }
      }

      const summary = (await contract.portfolioTotals()) as unknown as {
        totalApplications: bigint
        requestedHKD: bigint
        approvedHKD: bigint
        debtHKD: bigint
        lockedCollateralWei: bigint
      }

      if (loadId !== activeLoadRef.current) return

      const records: ApplicationRecord[] = rows.map((row) => ({
        requestedHKD: toSafeNumber(row.requestedLoanHKD),
        approvedHKD: toSafeNumber(row.approvedLoanHKD),
        ltvPercent: Number(row.ltvBps) / 100,
        status: STATUS_NAMES[Number(row.status)] ?? 'Pending',
      }))
      setMetrics(summarizeApplications(records))
      setTotals({
        totalApplications: summary.totalApplications,
        requestedHKD: summary.requestedHKD,
        approvedHKD: summary.approvedHKD,
        debtHKD: summary.debtHKD,
        lockedCollateralWei: summary.lockedCollateralWei,
      })
    } catch (error: unknown) {
      if (loadId !== activeLoadRef.current) return
      const detail = error instanceof Error ? error.message : 'Unknown error.'
      setError(`Unable to read application data from the configured contract. ${detail}`)
      setMetrics(null)
      setTotals(null)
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
          Deploy V2 on Sepolia (or set VITE_SPATIAL_MORTGAGE_ADDRESS) to load live portfolio metrics.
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
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">Active debt (internal HKD)</div>
              <div className="mono mt-2 text-xl text-white">
                HK${CURRENCY.format(totals ? toSafeNumber(totals.debtHKD) : 0)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
              <div className="text-xs text-slate-400">ETH collateral locked</div>
              <div className="mono mt-2 text-xl text-white">
                {totals ? Number(formatEther(totals.lockedCollateralWei)).toFixed(4) : '0.0000'} ETH
              </div>
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-5 text-slate-500">
            Reads up to {Number(MAX_ROWS)} V2 applications via a bounded paginated call.
            Approved TVL and active debt are internal HKD accounting; the locked ETH is
            real Sepolia testnet collateral. Approval remains owner-controlled for the demo.
          </p>
        </>
      )}
    </div>
  )
}
