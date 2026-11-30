import { useCallback, useEffect, useState } from 'react'
import {
  Contract,
  ContractFactory,
  parseEther,
  parseUnits,
  toUtf8Bytes,
  zeroPadValue,
  type ContractTransactionReceipt,
} from 'ethers'
import { Check, Copy, ExternalLink, Rocket, Trash2, Wallet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useWeb3 } from '../../context/Web3Context'
import {
  clearStoredContractAddress,
  readStoredContractAddress,
  SPATIAL_MORTGAGE_ABI,
  SPATIAL_MORTGAGE_BYTECODE,
  validateDeployedContractAddress,
  writeStoredContractAddress,
} from '../../lib/contract'
import { isUserRejection, parseWholeNumber } from '../../lib/wallet'

type DeployStatus = 'idle' | 'deploying' | 'confirming' | 'done' | 'error'

type ApplicationRow = {
  id: bigint
  region: bigint
  requestedLoanHKD: bigint
  ltvBps: bigint
  dsrBps: bigint
  riskScore: bigint
  status: bigint
}

type Params = {
  maxLtvBps: bigint
  maxDsrBps: bigint
  maxTenorYears: bigint
  collateralRatioBps: bigint
  liquidationThresholdBps: bigint
  annualRateBps: bigint
}

const REGION_NAMES = ['Hong Kong Island', 'Kowloon', 'New Territories']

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

export function ContractDeployer() {
  const { isConnected, isConnecting, address, provider, signer, connectWallet } = useWeb3()
  const [deployedAddress, setDeployedAddress] = useState<string | null>(null)
  const [status, setStatus] = useState<DeployStatus>('idle')
  const [txHash, setTxHash] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [ownerAddress, setOwnerAddress] = useState<string | null>(null)
  const [pendingOwner, setPendingOwner] = useState<string | null>(null)
  const [oracleAddress, setOracleAddress] = useState<string | null>(null)
  const [paused, setPaused] = useState(false)
  const [oracleFresh, setOracleFresh] = useState(false)
  const [oracleUpdatedAt, setOracleUpdatedAt] = useState(0n)
  const [params, setParams] = useState<Params | null>(null)
  const [pendingRows, setPendingRows] = useState<ApplicationRow[]>([])
  const [actionBusy, setActionBusy] = useState(false)
  const [hkdPerEthInput, setHkdPerEthInput] = useState('20000')
  const [hkiPriceInput, setHkiPriceInput] = useState('120000')
  const [klnPriceInput, setKlnPriceInput] = useState('110000')
  const [ntPriceInput, setNtPriceInput] = useState('90000')
  const [approveIdInput, setApproveIdInput] = useState('')
  const [reasonInput, setReasonInput] = useState('MANUAL')
  const [loanIdInput, setLoanIdInput] = useState('')
  const [liquidationEthInput, setLiquidationEthInput] = useState('0.1')
  const [newOwnerInput, setNewOwnerInput] = useState('')

  useEffect(() => {
    setDeployedAddress(readStoredContractAddress())
  }, [])

  const loadConsole = useCallback(async () => {
    if (!provider || !deployedAddress) {
      setOwnerAddress(null)
      setPendingOwner(null)
      setOracleAddress(null)
      setParams(null)
      setPendingRows([])
      return
    }
    const validation = await validateDeployedContractAddress(provider, deployedAddress)
    if (!validation.ok) {
      setOwnerAddress(null)
      setPendingOwner(null)
      setOracleAddress(null)
      setParams(null)
      setPendingRows([])
      return
    }
    try {
      const contract = new Contract(deployedAddress, SPATIAL_MORTGAGE_ABI, provider)
      const [owner, pending, oracleAddressValue, pausedValue, fresh, updatedAt] = await Promise.all([
        contract.owner(),
        contract.pendingOwner(),
        contract.oracle(),
        contract.paused(),
        contract.oracleIsFresh(),
        contract.oracleUpdatedAt(),
      ])
      const paramsValue = (await contract.params()) as unknown as Params
      const nextId = (await contract.nextApplicationId()) as bigint
      const lastId = nextId - 1n
      let rows: ApplicationRow[] = []
      if (lastId > 0n) {
        const fromId = 1n
        const toId = lastId < 50n ? lastId : 50n
        const decoded = (await contract.getApplications(fromId, toId)) as ApplicationRow[]
        rows = decoded.map((row) => ({
          id: BigInt(row.id),
          region: BigInt(row.region),
          requestedLoanHKD: BigInt(row.requestedLoanHKD),
          ltvBps: BigInt(row.ltvBps),
          dsrBps: BigInt(row.dsrBps),
          riskScore: BigInt(row.riskScore),
          status: BigInt(row.status),
        }))
      }
      setOwnerAddress(owner as string)
      setPendingOwner(pending as string)
      setOracleAddress(oracleAddressValue as string)
      setPaused(Boolean(pausedValue))
      setOracleFresh(Boolean(fresh))
      setOracleUpdatedAt(BigInt(updatedAt))
      setParams(paramsValue)
      setPendingRows(rows.filter((row) => row.status === 0n))
    } catch {
      setOwnerAddress(null)
      setOracleAddress(null)
      setParams(null)
      setPendingRows([])
    }
  }, [provider, deployedAddress])

  useEffect(() => {
    void loadConsole()
  }, [loadConsole, address])

  const isOwner = Boolean(
    ownerAddress && address && ownerAddress.toLowerCase() === address.toLowerCase(),
  )
  const isPendingOwner = Boolean(
    pendingOwner && address && pendingOwner.toLowerCase() === address.toLowerCase(),
  )

  const runAction = async (label: string, action: (contract: Contract) => Promise<any>) => {
    if (!signer || !provider || !deployedAddress || !isConnected) {
      setMessage('Connect your wallet and configure V2 before running owner actions.')
      return
    }
    setActionBusy(true)
    setMessage(null)
    try {
      const validation = await validateDeployedContractAddress(provider, deployedAddress)
      if (!validation.ok) throw new Error(validation.reason ?? 'Contract validation failed.')
      const contract = new Contract(deployedAddress, SPATIAL_MORTGAGE_ABI, signer)
      const tx = await action(contract)
      await waitWithTimeout(tx.wait(), 120000) as ContractTransactionReceipt | null
      await loadConsole()
      setMessage(`${label} confirmed on Sepolia. Tx: ${tx.hash}`)
    } catch (err: any) {
      const detail = isUserRejection(err)
        ? 'You rejected the transaction in MetaMask.'
        : err?.shortMessage ?? err?.message ?? `${label} failed.`
      setMessage(detail)
    } finally {
      setActionBusy(false)
    }
  }

  const handleDeploy = async () => {
    if (!signer || !isConnected) return

    setStatus('deploying')
    setMessage(null)
    setTxHash(null)
    setCopied(false)

    try {
      const factory = new ContractFactory(SPATIAL_MORTGAGE_ABI, SPATIAL_MORTGAGE_BYTECODE, signer)
      const contract = await factory.deploy()
      const deploymentTx = contract.deploymentTransaction()
      setTxHash(deploymentTx?.hash ?? null)
      setStatus('confirming')

      await contract.waitForDeployment()
      const nextAddress = await contract.getAddress()

      writeStoredContractAddress(nextAddress)
      setDeployedAddress(nextAddress)
      setStatus('done')
      setMessage('SpatialMortgageV2 deployed. Use the console below to seed the oracle and approve applications.')
    } catch (err: any) {
      setStatus('error')
      if (err?.code === 'ACTION_REJECTED' || err?.code === 4001) {
        setMessage('You rejected the deployment in MetaMask.')
      } else {
        setMessage(err?.shortMessage ?? err?.message ?? 'Deployment failed.')
      }
    }
  }

  const handleCopy = async () => {
    if (!deployedAddress) return
    try {
      await navigator.clipboard.writeText(deployedAddress)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setMessage('Clipboard unavailable. Select the address and copy it manually.')
    }
  }

  const handleClear = () => {
    clearStoredContractAddress()
    setDeployedAddress(null)
    setTxHash(null)
    setCopied(false)
    setStatus('idle')
    setMessage('Stored contract address cleared.')
  }

  const busy = status === 'deploying' || status === 'confirming' || actionBusy

  return (
    <div className="site-shell">
      <div className="mx-auto max-w-5xl space-y-5 py-8">
        <div className="glass-card rounded-[32px] p-8">
          <div className="section-eyebrow">Developer Console / Sepolia</div>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em] text-white">
            Deploy SpatialMortgageV2
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-300">
            MetaMask signs deployment and owner actions. V2 holds Sepolia ETH collateral,
            while HKD debt remains internal accounting. No private key or API key is in the repo.
          </p>

          <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-300">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
              Network: Sepolia (0xaa36a7)
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
              Bytecode: bundled from SpatialMortgageV2.sol
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5">
              Runtime identity check: enabled
            </span>
          </div>
        </div>

        <div className="glass-soft rounded-[32px] p-8">
          {!isConnected ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3 text-white">
                <Wallet className="h-5 w-5 text-sky-300" />
                <span className="text-lg font-medium">Connect your wallet first</span>
              </div>
              <p className="text-sm leading-6 text-slate-300">
                Connect MetaMask on Sepolia to deploy V2 and become its owner.
              </p>
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.02] disabled:opacity-50"
              >
                {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Deployer</div>
                <div className="mono mt-2 break-all text-sm text-white">{address}</div>
              </div>

              {deployedAddress ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/8 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-300">
                      <Check className="h-4 w-4" />
                      SpatialMortgageV2 ready
                    </div>
                    <div className="mono mt-3 break-all text-sm text-white">{deployedAddress}</div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied' : 'Copy address'}
                      </button>
                      <a
                        href={`https://sepolia.etherscan.io/address/${deployedAddress}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/10"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Etherscan
                      </a>
                      <button
                        onClick={handleClear}
                        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Forget
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleDeploy}
                  disabled={busy}
                  className="flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Rocket className="h-4 w-4" />
                  {status === 'deploying'
                    ? 'Waiting for MetaMask...'
                    : status === 'confirming'
                      ? 'Waiting for confirmation...'
                      : 'Deploy V2 to Sepolia'}
                </button>
              )}

              {txHash && (
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-slate-400">Transaction</div>
                  <a
                    href={`https://sepolia.etherscan.io/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mono mt-2 flex break-all text-xs text-sky-300 hover:underline"
                  >
                    {txHash}
                  </a>
                </div>
              )}

              {message && (
                <div
                  className={`rounded-2xl border px-4 py-3 text-sm ${
                    status === 'error'
                      ? 'border-rose-400/25 bg-rose-400/8 text-rose-200'
                      : 'border-white/8 bg-white/5 text-slate-300'
                  }`}
                >
                  {message}
                </div>
              )}
            </div>
          )}
        </div>

        {isConnected && deployedAddress && (
          <div className="space-y-5">
            <div className="glass-soft rounded-[32px] p-8">
              <div className="section-eyebrow">Contract state</div>
              <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <div className="text-slate-400">Owner</div>
                  <div className="mono mt-2 break-all text-white">{ownerAddress ?? 'Unavailable'}</div>
                  <div className="mt-2 text-emerald-300">{isOwner ? 'You are owner' : 'Viewer'}</div>
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <div className="text-slate-400">Oracle</div>
                  <div className="mono mt-2 break-all text-white">{oracleAddress ?? 'Unavailable'}</div>
                  <div className={`mt-2 ${oracleFresh ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {oracleFresh ? 'Fresh price' : 'Stale or unset'}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <div className="text-slate-400">Paused</div>
                  <div className="mono mt-2 text-white">{paused ? 'Yes' : 'No'}</div>
                  <button
                    onClick={() =>
                      void runAction(paused ? 'Unpause' : 'Pause', (contract) =>
                        contract.setPaused(!paused)
                      )
                    }
                    disabled={!isOwner || busy}
                    className="mt-3 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] text-white disabled:opacity-40"
                  >
                    {paused ? 'Unpause contract' : 'Pause contract'}
                  </button>
                </div>
                <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                  <div className="text-slate-400">Oracle timestamp</div>
                  <div className="mono mt-2 text-white">
                    {oracleUpdatedAt > 0n
                      ? new Date(Number(oracleUpdatedAt) * 1000).toLocaleString()
                      : 'Never updated'}
                  </div>
                  <div className="mt-2 text-slate-500">Max age: 30 days</div>
                </div>
              </div>
              {params && (
                <div className="mono mt-4 grid gap-2 rounded-2xl border border-white/8 bg-black/20 p-4 text-[11px] text-slate-300 sm:grid-cols-3">
                  <span>Max LTV: {Number(params.maxLtvBps) / 100}%</span>
                  <span>Max DSR: {Number(params.maxDsrBps) / 100}%</span>
                  <span>Max tenor: {params.maxTenorYears.toString()}y</span>
                  <span>Collateral: {Number(params.collateralRatioBps) / 100}%</span>
                  <span>Liquidation: {Number(params.liquidationThresholdBps) / 100}%</span>
                  <span>Rate: {Number(params.annualRateBps) / 100}%</span>
                </div>
              )}
            </div>

            <div className="glass-soft rounded-[32px] p-8">
              <div className="section-eyebrow">Oracle update</div>
              <p className="mt-3 text-xs leading-6 text-slate-400">
                Owner or oracle role only. Values are simulated; timestamps are on chain.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[
                  { label: 'HKD per ETH', value: hkdPerEthInput, set: setHkdPerEthInput },
                  { label: 'HK Island HKD/sq.ft.', value: hkiPriceInput, set: setHkiPriceInput },
                  { label: 'Kowloon HKD/sq.ft.', value: klnPriceInput, set: setKlnPriceInput },
                  { label: 'New Territories HKD/sq.ft.', value: ntPriceInput, set: setNtPriceInput },
                ].map((field) => (
                  <label key={field.label} className="block">
                    <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                      {field.label}
                    </span>
                    <input
                      value={field.value}
                      onChange={(event) => field.set(event.target.value.replace(/[^0-9.]/g, ''))}
                      className="mono mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none focus:border-sky-400/50"
                    />
                  </label>
                ))}
              </div>
              <button
                onClick={() =>
                  void runAction('Oracle update', async (contract) => {
                    const hkdPerEthWad = parseUnits(hkdPerEthInput || '0', 18)
                    const hki = parseWholeNumber(hkiPriceInput)
                    const kln = parseWholeNumber(klnPriceInput)
                    const nt = parseWholeNumber(ntPriceInput)
                    if (hkdPerEthWad <= 0n || hki <= 0 || kln <= 0 || nt <= 0) {
                      throw new Error('Enter positive oracle values.')
                    }
                    return contract.setOracle(hkdPerEthWad, BigInt(hki), BigInt(kln), BigInt(nt))
                  })
                }
                disabled={!isOwner || busy}
                className="mt-5 rounded-full bg-white px-5 py-3 text-xs font-semibold text-slate-950 disabled:opacity-40"
              >
                Update oracle
              </button>
            </div>

            <div className="glass-soft rounded-[32px] p-8">
              <div className="section-eyebrow">Pending applications</div>
              {pendingRows.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">No pending applications on this V2 instance.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {pendingRows.map((row) => (
                    <div
                      key={row.id.toString()}
                      className="rounded-2xl border border-white/8 bg-white/5 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="mono text-sm text-white">
                          #{row.id.toString()} · {REGION_NAMES[Number(row.region)] ?? 'Unknown'}
                        </div>
                        <div className="mono text-slate-300">
                          HK${row.requestedLoanHKD.toString()} · LTV {Number(row.ltvBps) / 100}% · DSR{' '}
                          {Number(row.dsrBps) / 100}% · risk {row.riskScore.toString()}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={() =>
                            void runAction(`Approve #${row.id}`, (contract) =>
                              contract.approveApplication(row.id)
                            )
                          }
                          disabled={!isOwner || busy}
                          className="rounded-full bg-emerald-400/15 px-4 py-2 text-[11px] font-semibold text-emerald-200 disabled:opacity-40"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() =>
                            void runAction(`Reject #${row.id}`, (contract) =>
                              contract.rejectApplication(
                                row.id,
                                zeroPadValue(toUtf8Bytes(reasonInput || 'REJECT'), 32)
                              )
                            )
                          }
                          disabled={!isOwner || busy}
                          className="rounded-full border border-rose-400/25 bg-rose-400/8 px-4 py-2 text-[11px] text-rose-200 disabled:opacity-40"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    Application ID
                  </span>
                  <input
                    value={approveIdInput}
                    onChange={(event) => setApproveIdInput(event.target.value.replace(/[^0-9]/g, ''))}
                    className="mono mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    Reject reason code
                  </span>
                  <input
                    value={reasonInput}
                    onChange={(event) => setReasonInput(event.target.value)}
                    className="mono mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
                  />
                </label>
              </div>
              <button
                onClick={() =>
                  void runAction(`Approve #${approveIdInput}`, (contract) => {
                    const id = parseWholeNumber(approveIdInput)
                    if (id <= 0) throw new Error('Enter a valid application ID.')
                    return contract.approveApplication(BigInt(id))
                  })
                }
                disabled={!isOwner || busy}
                className="mt-4 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-xs font-semibold text-white disabled:opacity-40"
              >
                Approve by ID
              </button>
            </div>

            <div className="glass-soft rounded-[32px] p-8">
              <div className="section-eyebrow">Liquidation</div>
              <p className="mt-3 text-xs leading-6 text-slate-400">
                Any wallet may liquidate an unhealthy loan. You supply debt repayment in ETH;
                any excess is refunded and the locked collateral is sent to you.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Loan ID</span>
                  <input
                    value={loanIdInput}
                    onChange={(event) => setLoanIdInput(event.target.value.replace(/[^0-9]/g, ''))}
                    className="mono mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                    Liquidation ETH
                  </span>
                  <input
                    value={liquidationEthInput}
                    onChange={(event) => setLiquidationEthInput(event.target.value.replace(/[^0-9.]/g, ''))}
                    className="mono mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
                  />
                </label>
              </div>
              <button
                onClick={() =>
                  void runAction(`Liquidate #${loanIdInput}`, (contract) => {
                    const id = parseWholeNumber(loanIdInput)
                    const amount = parseEther(liquidationEthInput || '0')
                    if (id <= 0 || amount <= 0n) throw new Error('Enter a valid loan ID and ETH amount.')
                    return contract.liquidate(BigInt(id), { value: amount })
                  })
                }
                disabled={busy || paused}
                className="mt-4 rounded-full border border-amber-400/25 bg-amber-400/10 px-5 py-3 text-xs font-semibold text-amber-200 disabled:opacity-40"
              >
                Liquidate unhealthy loan
              </button>
            </div>

            <div className="glass-soft rounded-[32px] p-8">
              <div className="section-eyebrow">Ownership rotation</div>
              <div className="mono mt-4 break-all text-xs text-slate-300">
                Pending owner: {pendingOwner && pendingOwner !== '0x0000000000000000000000000000000000000000'
                  ? pendingOwner
                  : 'None'}
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <input
                  value={newOwnerInput}
                  onChange={(event) => setNewOwnerInput(event.target.value)}
                  placeholder="0x..."
                  className="mono min-w-[260px] flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
                />
                <button
                  onClick={() =>
                    void runAction('Transfer ownership', (contract) => {
                      if (!/^0x[a-fA-F0-9]{40}$/.test(newOwnerInput)) {
                        throw new Error('Enter a valid owner address.')
                      }
                      return contract.transferOwnership(newOwnerInput)
                    })
                  }
                  disabled={!isOwner || busy}
                  className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Propose owner
                </button>
                <button
                  onClick={() => void runAction('Accept ownership', (contract) => contract.acceptOwnership())}
                  disabled={!isPendingOwner || busy}
                  className="rounded-full bg-white px-5 py-3 text-xs font-semibold text-slate-950 disabled:opacity-40"
                >
                  Accept ownership
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="glass-card rounded-[32px] p-8 text-sm leading-7 text-slate-300">
          <div className="section-eyebrow">Demo semantics</div>
          <p className="mt-3">
            V2 validates area, income, tenor, LTV and DSR from a fresh oracle, then holds
            Sepolia ETH collateral. The HKD debt is internal accounting — no fiat, stablecoin
            or title NFT is transferred. Liquidation is a testnet collateral mechanism,
            not legal foreclosure.
          </p>
          <Link to="/dashboard" className="mt-4 inline-block text-sky-300 hover:underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
