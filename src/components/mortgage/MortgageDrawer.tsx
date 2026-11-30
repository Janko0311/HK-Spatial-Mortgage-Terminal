import { useEffect, useMemo, useRef, useState } from 'react'
import { Contract, formatEther, parseEther, type ContractTransactionReceipt } from 'ethers'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ExternalLink,
  Info,
  Loader2,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWeb3 } from '../../context/Web3Context'
import {
  readStoredContractAddress,
  REGION_LABELS,
  REGION_TO_ENUM,
  SPATIAL_MORTGAGE_ABI,
  validateDeployedContractAddress,
} from '../../lib/contract'
import { calculateEffectiveLoan, calculateLtv, calculateRepayment } from '../../lib/mortgage'
import { isUserRejection, parseMarketPrice, parseWholeNumber } from '../../lib/wallet'
import { RiskAnalyticsPanel } from '../dashboard/RiskAnalyticsPanel'
import { REGION_MARKET_DATA } from '../map/regionData'
import type { RegionKey } from '../map/regionData'

type Props = {
  open: boolean
  onClose: () => void
  selectedRegion: RegionKey | null
}

type SubmissionReceipt = {
  appId: string | null
  txHash: string
  loanHKD: string
  gasEth: string
  explorerUrl: string
  valuationHKD: string
  ltvPercent: string
  dsrPercent: string
  riskScore: string
}

const LOAN_PRESETS = ['100', '1,000', '100,000', '10,000,000']

const LTV_CAP_PERCENT = 70
const MAX_INPUT_VALUE = Number.MAX_SAFE_INTEGER
const MAX_TENOR_YEARS = 30

const sanitizeDigits = (value: string) => value.replace(/[^0-9]/g, '')

const sanitizeDecimal = (value: string) => {
  const normalized = value.replace(/,/g, '').replace(/[^0-9.]/g, '')
  const [whole = '', fraction] = normalized.split('.')
  if (fraction === undefined) return whole
  return `${whole}.${fraction.slice(0, 18)}`
}

const isWithinSafeInteger = (value: string) => {
  const digits = sanitizeDigits(value)
  if (!digits) return true
  if (digits.length > 16) return false
  return BigInt(digits) <= BigInt(Number.MAX_SAFE_INTEGER)
}

const toBigInt = (value: string) => BigInt(sanitizeDigits(value) || '0')

const parseEthAmount = (value: string): bigint | null => {
  const normalized = value.replace(/,/g, '').trim()
  if (!/^\d*(\.\d*)?$/.test(normalized) || normalized === '' || normalized === '.') return null
  try {
    const amount = parseEther(normalized)
    return amount > 0n ? amount : null
  } catch {
    return null
  }
}

const findEventArg = (
  receipt: ContractTransactionReceipt | null,
  contract: Contract,
  eventName: string,
  argName: string
): string | null => {
  for (const log of receipt?.logs ?? []) {
    try {
      const parsed = contract.interface.parseLog(log)
      if (parsed?.name === eventName) {
        const value = parsed.args[argName]
        return value === undefined || value === null ? null : value.toString()
      }
    } catch {
      continue
    }
  }
  return null
}

const formatHKD = (value: number) =>
  new Intl.NumberFormat('en-HK', { maximumFractionDigits: 0 }).format(
    Number.isFinite(value) ? value : 0
  )

const waitWithTimeout = async <T,>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error('Confirmation timed out. Check the transaction on Sepolia Etherscan.')),
          timeoutMs
        )
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

function Field({
  label,
  hint,
  value,
  onChange,
  prefix,
  decimal = false,
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  prefix?: string
  decimal?: boolean
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
          {label}
        </span>
        {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
      </div>
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 focus-within:border-sky-400/50">
        {prefix && <span className="text-sm text-slate-400">{prefix}</span>}
        <input
          type="text"
          value={value}
          onChange={(event) =>
            onChange(decimal ? sanitizeDecimal(event.target.value) : sanitizeDigits(event.target.value))
          }
          inputMode={decimal ? 'decimal' : 'numeric'}
          className="mono w-full bg-transparent text-lg text-white outline-none"
        />
      </div>
    </label>
  )
}

export function MortgageDrawer({ open, onClose, selectedRegion }: Props) {
  const { isConnected, isConnecting, address, signer, provider, connectWallet } = useWeb3()
  const [region, setRegion] = useState<RegionKey>('hong-kong-island')
  const [loanInput, setLoanInput] = useState('100000')
  const [incomeInput, setIncomeInput] = useState('50000')
  const [tenorInput, setTenorInput] = useState('30')
  const [saleableAreaSqFt, setSaleableAreaSqFt] = useState(500)
  const [downPaymentInput, setDownPaymentInput] = useState('0')
  const [deployedAddress, setDeployedAddress] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null)
  const [appIdInput, setAppIdInput] = useState('')
  const [collateralInput, setCollateralInput] = useState('0.02')
  const [loanIdInput, setLoanIdInput] = useState('')
  const [repayInput, setRepayInput] = useState('0.01')
  const [requiredCollateral, setRequiredCollateral] = useState<string | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const dialogRef = useRef<HTMLElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (selectedRegion) setRegion(selectedRegion)
  }, [selectedRegion, open])

  useEffect(() => {
    if (!open) return
    setDeployedAddress(readStoredContractAddress())
    setStatus('idle')
    setErrorMessage(null)
    setReceipt(null)
    setActionMessage(null)
  }, [open])

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => {
      ;(closeButtonRef.current ?? dialogRef.current)?.focus()
    }, 0)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previousFocusRef.current?.focus()
    }
  }, [open, onClose])

  const loan = parseWholeNumber(loanInput)
  const income = parseWholeNumber(incomeInput)
  const tenor = parseWholeNumber(tenorInput)
  const downPaymentPercent = Math.min(100, Math.max(0, parseWholeNumber(downPaymentInput)))

  const pricePerSqFt = parseMarketPrice(REGION_MARKET_DATA[region].avgPrice)
  const annualRate = Number(REGION_MARKET_DATA[region].mortgageRate.replace(/[^0-9.]/g, '')) / 100

  const oracleValuationHKD = pricePerSqFt * saleableAreaSqFt
  const effectiveLoan = calculateEffectiveLoan(loan, downPaymentPercent)
  const ltvPercent = calculateLtv(effectiveLoan, oracleValuationHKD)
  const highLtv = ltvPercent > LTV_CAP_PERCENT

  const figures = useMemo(
    () =>
      calculateRepayment({
        principal: effectiveLoan,
        annualRate,
        tenorYears: tenor,
        monthlyIncome: income,
      }),
    [annualRate, effectiveLoan, income, tenor]
  )

  useEffect(() => {
    let cancelled = false
    const loadRequired = async () => {
      const appIdNumber = parseWholeNumber(appIdInput)
      if (!provider || !deployedAddress || appIdNumber <= 0) {
        if (!cancelled) setRequiredCollateral(null)
        return
      }
      const validation = await validateDeployedContractAddress(provider, deployedAddress)
      if (!validation.ok || cancelled) return
      try {
        const contract = new Contract(deployedAddress, SPATIAL_MORTGAGE_ABI, provider)
        const wei = (await contract.requiredCollateralWei(BigInt(appIdNumber))) as bigint
        if (!cancelled) setRequiredCollateral(Number(formatEther(wei)).toFixed(6))
      } catch {
        if (!cancelled) setRequiredCollateral(null)
      }
    }
    void loadRequired()
    return () => {
      cancelled = true
    }
  }, [appIdInput, provider, deployedAddress])

  const sendAction = async (
    label: string,
    action: (contract: Contract) => Promise<any>,
    eventName?: string,
    argName?: string
  ) => {
    if (!signer || !provider || !deployedAddress || !isConnected) {
      setActionMessage('Connect your wallet and configure V2 before running loan actions.')
      return
    }
    setActionBusy(true)
    setActionMessage(null)
    try {
      const validation = await validateDeployedContractAddress(provider, deployedAddress)
      if (!validation.ok) throw new Error(validation.reason ?? 'Contract validation failed.')
      const contract = new Contract(deployedAddress, SPATIAL_MORTGAGE_ABI, signer)
      const tx = await action(contract)
      const result = (await waitWithTimeout(tx.wait(), 120000)) as ContractTransactionReceipt | null
      const extracted = eventName && argName ? findEventArg(result, contract, eventName, argName) : null
      setActionMessage(
        `${label} confirmed on Sepolia.${extracted ? ` ${argName}: #${extracted}` : ''} Tx: ${tx.hash}`
      )
    } catch (err: any) {
      const detail = isUserRejection(err)
        ? 'You rejected the transaction in MetaMask.'
        : err?.shortMessage ?? err?.message ?? `${label} failed.`
      setActionMessage(detail)
    } finally {
      setActionBusy(false)
    }
  }

  const handleSubmit = async () => {
    if (!signer || !provider || !deployedAddress || !isConnected) {
      setStatus('error')
      setErrorMessage(
        !isConnected
          ? 'Connect your wallet to Sepolia before submitting.'
          : !deployedAddress
            ? 'No contract is configured. Deploy one at /deploy or set VITE_SPATIAL_MORTGAGE_ADDRESS.'
            : 'Wallet signer unavailable. Reconnect MetaMask and try again.'
      )
      return
    }

    if (
      !Number.isFinite(loan) ||
      !Number.isFinite(income) ||
      !Number.isFinite(tenor) ||
      !Number.isFinite(downPaymentPercent) ||
      !isWithinSafeInteger(loanInput) ||
      !isWithinSafeInteger(incomeInput) ||
      !isWithinSafeInteger(tenorInput) ||
      !isWithinSafeInteger(downPaymentInput)
    ) {
      setStatus('error')
      setErrorMessage(`Inputs must be whole numbers within safe integer range (<= ${MAX_INPUT_VALUE}).`)
      return
    }

    if (loan <= 0 || income <= 0 || tenor <= 0) {
      setStatus('error')
      setErrorMessage('Loan amount, monthly income and tenor must all be greater than zero.')
      return
    }
    if (tenor > MAX_TENOR_YEARS) {
      setStatus('error')
      setErrorMessage(`Tenor cannot exceed ${MAX_TENOR_YEARS} years.`)
      return
    }
    if (downPaymentPercent > 100) {
      setStatus('error')
      setErrorMessage('Down payment cannot exceed 100%.')
      return
    }

    const validation = await validateDeployedContractAddress(provider, deployedAddress)
    if (!validation.ok) {
      setStatus('error')
      setErrorMessage(validation.reason ?? 'Contract address validation failed.')
      return
    }

    setStatus('submitting')
    setErrorMessage(null)
    setReceipt(null)

    let submittedTxHash: string | null = null

    try {
      const contract = new Contract(deployedAddress, SPATIAL_MORTGAGE_ABI, signer)
      const tx = await contract.submitApplication(
        REGION_TO_ENUM[region],
        toBigInt(String(saleableAreaSqFt)),
        toBigInt(String(Math.round(downPaymentPercent))),
        toBigInt(incomeInput),
        toBigInt(tenorInput),
        toBigInt(loanInput)
      )
      submittedTxHash = tx.hash
      const result = (await waitWithTimeout(
        tx.wait(),
        120000
      )) as ContractTransactionReceipt | null

      const appId = findEventArg(result, contract, 'ApplicationSubmitted', 'id')
      const propertyValue = findEventArg(result, contract, 'ApplicationSubmitted', 'propertyValueHKD')
      const ltvBps = findEventArg(result, contract, 'ApplicationSubmitted', 'ltvBps')
      const dsrBps = findEventArg(result, contract, 'ApplicationSubmitted', 'dsrBps')
      const score = findEventArg(result, contract, 'ApplicationSubmitted', 'riskScore')
      const gasPrice = (result as any)?.gasPrice ?? (tx as any)?.gasPrice ?? 0n
      const gasWei = ((result as any)?.gasUsed ?? 0n) * gasPrice

      if (appId) setAppIdInput(appId)
      setReceipt({
        appId,
        txHash: tx.hash,
        loanHKD: formatHKD(loan),
        gasEth: Number(formatEther(gasWei)).toFixed(6),
        explorerUrl: `https://sepolia.etherscan.io/tx/${tx.hash}`,
        valuationHKD: propertyValue ? `HK$${formatHKD(Number(propertyValue))}` : 'Unavailable',
        ltvPercent: ltvBps ? `${(Number(ltvBps) / 100).toFixed(1)}%` : 'Unavailable',
        dsrPercent: dsrBps ? `${(Number(dsrBps) / 100).toFixed(1)}%` : 'Unavailable',
        riskScore: score ?? 'Unavailable',
      })
      setStatus('done')
    } catch (err: any) {
      setStatus('error')
      const detail = isUserRejection(err)
        ? 'You rejected the transaction in MetaMask.'
        : err?.shortMessage ?? err?.message ?? 'Submission failed.'
      setErrorMessage(submittedTxHash ? `${detail} Tx: ${submittedTxHash}` : detail)
    }
  }

  const ready = isConnected && Boolean(deployedAddress) && Boolean(signer)

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mortgage application drawer"
            tabIndex={-1}
            initial={{ x: 480, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 480, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className="fixed right-4 top-4 z-[80] flex h-[calc(100vh-2rem)] w-[min(460px,95vw)] flex-col rounded-[30px] glass-card outline-none"
          >
            <div className="flex items-start justify-between border-b border-white/8 p-6">
              <div>
                <div className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  Mortgage Terminal
                </div>
                <h2 className="mt-2 text-2xl font-semibold text-white">
                  Apply Mortgage <span className="text-slate-400">(借錢)</span>
                </h2>
              </div>
              <button
                ref={closeButtonRef}
                onClick={onClose}
                aria-label="Close mortgage drawer"
                className="rounded-full border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div
                className={`rounded-2xl border px-4 py-3 text-xs ${
                  ready
                    ? 'border-emerald-400/25 bg-emerald-400/8 text-emerald-200'
                    : 'border-amber-400/25 bg-amber-400/8 text-amber-200'
                }`}
              >
                {!isConnected ? (
                  <div className="flex items-center justify-between gap-3">
                    <span>Wallet not connected</span>
                    <button
                      onClick={connectWallet}
                      disabled={isConnecting}
                      className="rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-950 disabled:opacity-50"
                    >
                      {isConnecting ? 'Connecting...' : 'Connect'}
                    </button>
                  </div>
                ) : !deployedAddress ? (
                  <div className="flex items-center justify-between gap-3">
                    <span>Contract not deployed on Sepolia</span>
                    <Link
                      to="/deploy"
                      className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-950"
                    >
                      Deploy <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5" />
                      Contract ready · {deployedAddress.slice(0, 6)}...{deployedAddress.slice(-4)}
                    </span>
                    <span className="mono">{address?.slice(0, 6)}...{address?.slice(-4)}</span>
                  </div>
                )}
              </div>

              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.18em] text-slate-400">
                  Region
                </span>
                <select
                  value={region}
                  onChange={(event) => setRegion(event.target.value as RegionKey)}
                  className="w-full rounded-2xl border border-white/10 bg-[#0b1224] px-4 py-3 text-sm text-white outline-none focus:border-sky-400/50"
                >
                  {(Object.keys(REGION_LABELS) as RegionKey[]).map((key) => (
                    <option key={key} value={key}>
                      {REGION_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>

              <div className="glass-soft rounded-[24px] p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="section-eyebrow">Simulated RWA oracle</div>
                  <span className="rounded-full border border-sky-400/25 bg-sky-400/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-sky-200">
                    V2 preview
                  </span>
                </div>
                <div className="mt-4">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <span className="text-xs uppercase tracking-[0.18em] text-slate-400">
                      Saleable area
                    </span>
                    <span className="mono text-sm text-white">
                      {formatHKD(saleableAreaSqFt)} sq.ft.
                    </span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={2000}
                    step={50}
                    value={saleableAreaSqFt}
                    onChange={(event) => setSaleableAreaSqFt(event.target.valueAsNumber)}
                    aria-label="Saleable area in square feet"
                    className="w-full accent-sky-400"
                  />
                  <div className="mono mt-1 flex justify-between text-[10px] text-slate-500">
                    <span>200</span>
                    <span>2,000 sq.ft.</span>
                  </div>
                </div>
                  <div className="mt-4 grid gap-2 rounded-2xl border border-white/8 bg-black/20 px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400">Preview valuation</span>
                      <span className="mono text-sm text-white">
                        HK${formatHKD(oracleValuationHKD)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-400">Valuation source</span>
                      <span className="mono text-[11px] text-sky-200">
                        V2 oracle · contract authoritative
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-slate-400">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Preview uses {REGION_LABELS[region]} at HK${formatHKD(pricePerSqFt)}/sq.ft.
                    V2 derives its own valuation from area and its fresh oracle price, then
                    enforces LTV and DSR on chain.
                  </p>
              </div>

              <div>
                <Field
                  label="Requested loan"
                  hint="whole HKD · bounded by on-chain LTV/DSR"
                  value={loanInput}
                  onChange={setLoanInput}
                  prefix="HK$"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {LOAN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setLoanInput(sanitizeDigits(preset))}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-slate-300 transition hover:bg-white/10 hover:text-white"
                    >
                      HK${preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Monthly income"
                  value={incomeInput}
                  onChange={setIncomeInput}
                  prefix="HK$"
                />
                <Field label="Tenor" value={tenorInput} onChange={setTenorInput} hint="years" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                    Property value
                  </div>
                  <div className="mono mt-1 text-lg text-white">
                    HK${formatHKD(oracleValuationHKD)}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    Preview only · V2 oracle authoritative
                  </div>
                </div>
                <Field
                  label="Down payment %"
                  hint="applied to effective LTV"
                  value={downPaymentInput}
                  onChange={setDownPaymentInput}
                />
              </div>

              <div className="rounded-[24px] border border-sky-400/15 bg-sky-400/5 p-5">
                <div className="section-eyebrow">Live calculation</div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Monthly repayment</div>
                    <div className="mono mt-1 text-xl text-white">
                      HK${formatHKD(figures.monthlyPayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">DSR</div>
                    <div
                      className={`mono mt-1 text-xl ${
                        figures.dsrPercent > 50 ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {figures.dsrPercent.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">LTV (after down payment)</div>
                    <div
                      className={`mono mt-1 text-xl ${
                        highLtv ? 'text-rose-300' : 'text-emerald-300'
                      }`}
                    >
                      {ltvPercent.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Effective loan</div>
                    <div className="mono mt-1 text-sm text-slate-200">
                      HK${formatHKD(effectiveLoan)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Total repayment</div>
                    <div className="mono mt-1 text-sm text-slate-200">
                      HK${formatHKD(figures.totalRepayment)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Total interest</div>
                    <div className="mono mt-1 text-sm text-slate-200">
                      HK${formatHKD(figures.totalInterest)}
                    </div>
                  </div>
                </div>
                {highLtv ? (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[11px] leading-5 text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                       High LTV Warning (&gt;70%): V2 will reject this preview if its
                       own oracle valuation gives the same result. This is a bounded demo
                       parameter, not a full HKMA policy engine.
                    </span>
                  </div>
                ) : (
                  <div className="mt-4 flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/8 px-3 py-2 text-[11px] text-emerald-200">
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Within 70% demo LTV · collateral required after approval
                    </span>
                  </div>
                )}
                <p className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-slate-400">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Indicative amortization at {(annualRate * 100).toFixed(3)}% p.a. The
                  preview reflects local market data; V2 recomputes valuation, LTV and DSR
                  from its oracle before accepting the application.
                </p>
              </div>

              <RiskAnalyticsPanel
                loanHKD={effectiveLoan}
                valuationHKD={oracleValuationHKD}
                valuationKnown={oracleValuationHKD > 0}
                annualRate={annualRate}
                monthlyIncome={income}
                tenorYears={tenor}
                maxLtvPercent={LTV_CAP_PERCENT}
                compact
              />

              <button
                onClick={handleSubmit}
                disabled={!ready || status === 'submitting'}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-4 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {status === 'submitting' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting to Sepolia...
                  </>
                ) : highLtv ? (
                  <>
                    Submit Demo Application
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    Submit on-chain application
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
              <p className="text-center text-[11px] leading-5 text-slate-500">
                Sepolia demo only — V2 enforces 70% LTV, 50% DSR and 30-year teaching
                parameters. After owner approval you deposit ETH collateral, borrow an
                internal HKD balance and repay in ETH.
              </p>

              {errorMessage && (
                <div className="flex items-start gap-2 rounded-2xl border border-rose-400/25 bg-rose-400/8 px-4 py-3 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {receipt && (
                <div className="rounded-[24px] border border-emerald-400/25 bg-emerald-400/8 p-5">
                  <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                    <Check className="h-4 w-4" />
                    On-chain receipt
                  </div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">Application ID</span>
                      <span className="mono text-white">#{receipt.appId ?? '—'}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">Loan recorded</span>
                      <span className="mono text-white">HK${receipt.loanHKD}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">Gas spent</span>
                      <span className="mono text-white">{receipt.gasEth} ETH</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">Oracle valuation</span>
                      <span className="mono text-white">{receipt.valuationHKD}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">LTV / DSR</span>
                      <span className="mono text-white">
                        {receipt.ltvPercent} / {receipt.dsrPercent}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-400">Rule risk score</span>
                      <span className="mono text-white">{receipt.riskScore}</span>
                    </div>
                  </div>
                  <a
                    href={receipt.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mono mt-4 flex break-all text-[11px] text-sky-300 hover:underline"
                  >
                    {receipt.txHash} <ExternalLink className="ml-1 h-3 w-3 shrink-0" />
                  </a>
                  <p className="mt-3 text-[11px] leading-5 text-emerald-200/70">
                    V2 derives valuation from its own oracle and emits LTV, DSR and risk
                    score. Approval happens from the owner console on /deploy.
                  </p>
                </div>
              )}

              <div className="rounded-[24px] border border-white/8 bg-white/5 p-5">
                <div className="section-eyebrow">V2 loan controls</div>
                <p className="mt-3 text-[11px] leading-5 text-slate-400">
                  After the owner approves the application, deposit the required Sepolia
                  ETH, draw the internal HKD loan, then repay in ETH.
                </p>
                <div className="mt-4 space-y-3">
                  <Field
                    label="Application ID"
                    hint="from submission receipt"
                    value={appIdInput}
                    onChange={setAppIdInput}
                  />
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-400/15 bg-sky-400/5 px-4 py-3 text-xs">
                    <span className="text-slate-400">Required collateral</span>
                    <span className="mono text-sky-200">
                      {requiredCollateral ? `${requiredCollateral} ETH` : 'Unavailable'}
                    </span>
                  </div>
                  <Field
                    label="Deposit collateral"
                    hint="ETH · available balance"
                    value={collateralInput}
                    onChange={setCollateralInput}
                    prefix="Ξ"
                    decimal
                  />
                  <button
                    onClick={() =>
                      void sendAction('Collateral deposit', async (contract) => {
                        const amount = parseEthAmount(collateralInput)
                        if (amount === null) throw new Error('Enter a positive ETH amount.')
                        return contract.depositCollateral({ value: amount })
                      }, 'CollateralDeposited', 'amountWei')
                    }
                    disabled={!ready || actionBusy}
                    className="w-full rounded-full border border-white/10 bg-white/10 px-5 py-3 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-40"
                  >
                    Deposit ETH collateral
                  </button>
                  <button
                    onClick={() =>
                      void sendAction('Loan draw', async (contract) => {
                        const id = parseWholeNumber(appIdInput)
                        if (id <= 0) throw new Error('Enter a valid application ID.')
                        return contract.borrow(BigInt(id))
                      }, 'LoanIssued', 'loanId')
                    }
                    disabled={!ready || actionBusy}
                    className="w-full rounded-full bg-white px-5 py-3 text-xs font-semibold text-slate-950 transition hover:scale-[1.01] disabled:opacity-40"
                  >
                    Draw simulated loan
                  </button>
                  <Field
                    label="Loan ID"
                    hint="from LoanIssued event"
                    value={loanIdInput}
                    onChange={setLoanIdInput}
                  />
                  <Field
                    label="Repay ETH"
                    hint="ETH · converted at V2 oracle rate"
                    value={repayInput}
                    onChange={setRepayInput}
                    prefix="Ξ"
                    decimal
                  />
                  <button
                    onClick={() =>
                      void sendAction('ETH repayment', async (contract) => {
                        const id = parseWholeNumber(loanIdInput)
                        const amount = parseEthAmount(repayInput)
                        if (id <= 0) throw new Error('Enter a valid loan ID.')
                        if (amount === null) throw new Error('Enter a positive ETH amount.')
                        return contract.repayETH(BigInt(id), { value: amount })
                      }, 'RepaymentMade', 'loanId')
                    }
                    disabled={!ready || actionBusy}
                    className="w-full rounded-full border border-emerald-400/25 bg-emerald-400/10 px-5 py-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/15 disabled:opacity-40"
                  >
                    Repay with ETH
                  </button>
                </div>
                {actionMessage && (
                  <div className="mt-4 rounded-2xl border border-white/8 bg-black/20 px-4 py-3 text-[11px] leading-5 text-slate-300">
                    {actionMessage}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
