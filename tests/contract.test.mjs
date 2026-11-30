import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Interface } from 'ethers'
import {
  REGION_TO_ENUM,
  SPATIAL_MORTGAGE_ABI,
  SPATIAL_MORTGAGE_BYTECODE,
  SPATIAL_MORTGAGE_DEPLOYED_BYTECODE,
  validateDeployedContractAddress,
} from '../src/lib/contract.ts'

test('SpatialMortgageV2 ABI includes core DeFi functions and events', () => {
  const names = new Set(SPATIAL_MORTGAGE_ABI.map((x) => x.name).filter(Boolean))
  for (const name of [
    'submitApplication',
    'approveApplication',
    'rejectApplication',
    'cancelApplication',
    'depositCollateral',
    'withdrawCollateral',
    'requiredCollateralWei',
    'borrow',
    'repayETH',
    'liquidate',
    'getApplications',
    'getUserApplicationIdsPage',
    'portfolioTotals',
    'setOracle',
    'setRiskParameters',
    'setPaused',
    'owner',
    'oracle',
  ]) {
    assert.ok(names.has(name), `missing ABI name: ${name}`)
  }
  for (const evt of [
    'ApplicationSubmitted',
    'ApplicationApproved',
    'ApplicationRejected',
    'ApplicationCancelled',
    'CollateralDeposited',
    'CollateralWithdrawn',
    'LoanIssued',
    'InterestAccrued',
    'RepaymentMade',
    'LoanRepaid',
    'LoanLiquidated',
    'OracleUpdated',
    'ParametersUpdated',
  ]) {
    assert.ok(names.has(evt), `missing ABI event: ${evt}`)
  }
  assert.ok(!names.has('getUserApplicationIds'), 'V1 unbounded getter must not be in V2 ABI')
})

test('SpatialMortgageV2 creation bytecode is hex and non-empty', () => {
  assert.match(SPATIAL_MORTGAGE_BYTECODE, /^0x[0-9a-fA-F]+$/)
  assert.ok(SPATIAL_MORTGAGE_BYTECODE.length > 1000)
})

test('SpatialMortgageV2.sol keeps teaching-simulation DeFi guardrails', () => {
  const src = readFileSync(new URL('../contracts/SpatialMortgageV2.sol', import.meta.url), 'utf8')
  assert.match(src, /pragma solidity 0\.8\.26;/)
  assert.match(src, /Sepolia teaching simulation/i)
  assert.match(src, /onlyOwner/)
  assert.match(src, /onlyOracle/)
  assert.match(src, /nonReentrant/)
  assert.match(src, /_oracleIsFresh/)
  assert.match(src, /liquidationThresholdBps/)
  assert.match(src, /call\{value/)
  assert.match(src, /function approveApplication/)
  assert.match(src, /function repayETH/)
  assert.match(src, /function liquidate/)
  assert.ok(!src.includes('selfdestruct'))
})

test('SpatialMortgageV2 converts WAD-scaled HKD/ETH rates without wei truncation', () => {
  const src = readFileSync(new URL('../contracts/SpatialMortgageV2.sol', import.meta.url), 'utf8')
  assert.match(src, /return \(requiredValueHKD \* WAD \* WAD\) \/ hkdPerEthWad;/)
  assert.equal((src.match(/\((?:loan\.)?collateralWei \* hkdPerEthWad\) \/ \(WAD \* WAD\)/g) ?? []).length, 2)
  assert.match(src, /\(msg\.value \* hkdPerEthWad\) \/ \(WAD \* WAD\)/)
  assert.equal((src.match(/\(debt \* WAD \* WAD\) \/ hkdPerEthWad/g) ?? []).length, 2)
  assert.doesNotMatch(src, /\(requiredValueHKD \* WAD\) \/ hkdPerEthWad/)

  const wad = 10n ** 18n
  const hkdPerEthWad = 200000n * wad
  const approvedLoanHKD = 100000n
  const collateralRatioBps = 2000n
  const requiredValueHKD = (approvedLoanHKD * collateralRatioBps) / 10000n
  const requiredWei = (requiredValueHKD * wad * wad) / hkdPerEthWad
  assert.equal(requiredWei, 100000000000000000n)
})

test('SpatialMortgageV2 ABI selectors match the current dispatch table', () => {
  const iface = new Interface(SPATIAL_MORTGAGE_ABI)
  const expected = {
    submitApplication: '0xedddb9a0',
    approveApplication: '0x213fbf1b',
    rejectApplication: '0xfb3079da',
    cancelApplication: '0x3d331586',
    depositCollateral: '0x6f758140',
    withdrawCollateral: '0x6112fe2e',
    requiredCollateralWei: '0x3985b10e',
    borrow: '0xc5ebeaec',
    getLoan: '0x504006ca',
    accrueInterest: '0xe0dc1750',
    loanHealthFactorBps: '0x12a9843a',
    repayETH: '0x2247463e',
    liquidate: '0x415f1240',
    getApplications: '0x41702a16',
    getUserApplicationIdsPage: '0xbaa9dd0d',
    portfolioTotals: '0xe8455215',
    setOracle: '0x701c08f4',
    setRiskParameters: '0x7adf764d',
    setPaused: '0x16c38b3c',
    transferOwnership: '0xf2fde38b',
    acceptOwnership: '0x79ba5097',
    owner: '0x8da5cb5b',
  }
  for (const [name, selector] of Object.entries(expected)) {
    assert.equal(iface.getFunction(name).selector, selector, `selector drift: ${name}`)
  }
})

test('frontend region and status mappings match V2 Solidity enum order', () => {
  const src = readFileSync(new URL('../contracts/SpatialMortgageV2.sol', import.meta.url), 'utf8')
  const regionNames = (src.match(/enum Region \{([\s\S]*?)\}/)?.[1] ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
  const statusNames = (src.match(/enum Status \{([\s\S]*?)\}/)?.[1] ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

  assert.deepEqual(regionNames, ['HongKongIsland', 'Kowloon', 'NewTerritories'])
  assert.deepEqual(statusNames, ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Active', 'Repaid', 'Liquidated'])
  assert.deepEqual(Object.values(REGION_TO_ENUM), [0, 1, 2])

  const portfolio = readFileSync(
    new URL('../src/components/dashboard/PortfolioAnalyticsCard.tsx', import.meta.url),
    'utf8'
  )
  for (const status of statusNames) {
    assert.ok(portfolio.includes(`'${status}'`), `missing status decode: ${status}`)
  }
})

test('validateDeployedContractAddress enforces format, chain and code', async () => {
  const address = '0x1111111111111111111111111111111111111111'
  const provider = (chainId, code) => ({
    getNetwork: async () => ({ chainId }),
    getCode: async () => code,
  })

  const malformed = await validateDeployedContractAddress(provider(11155111n, '0x6000'), '0x123')
  assert.equal(malformed.ok, false)

  const wrongChain = await validateDeployedContractAddress(provider(1n, '0x6000'), address)
  assert.equal(wrongChain.ok, false)
  assert.match(wrongChain.reason, /Wrong network/)

  const noCode = await validateDeployedContractAddress(provider(11155111n, '0x'), address)
  assert.equal(noCode.ok, false)
  assert.match(noCode.reason, /No contract code/)

  const wrongCode = await validateDeployedContractAddress(provider(11155111n, '0x60806040'), address)
  assert.equal(wrongCode.ok, false)
  assert.match(wrongCode.reason, /Runtime code does not match/)

  const valid = await validateDeployedContractAddress(
    provider(11155111n, SPATIAL_MORTGAGE_DEPLOYED_BYTECODE),
    address,
  )
  assert.deepEqual(valid, { ok: true })
})
