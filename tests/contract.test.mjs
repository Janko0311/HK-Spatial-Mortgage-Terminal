import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Interface } from 'ethers'
import {
  REGION_TO_ENUM,
  SPATIAL_MORTGAGE_ABI,
  SPATIAL_MORTGAGE_BYTECODE,
  validateDeployedContractAddress,
} from '../src/lib/contract.ts'

test('SpatialMortgage ABI includes core V1 functions and events', () => {
  const names = new Set(SPATIAL_MORTGAGE_ABI.map((x) => x.name).filter(Boolean))
  for (const name of [
    'submitApplication',
    'approveApplication',
    'rejectApplication',
    'cancelApplication',
    'getUserApplicationIds',
    'applications',
    'owner',
  ]) {
    assert.ok(names.has(name), `missing ABI name: ${name}`)
  }
  for (const evt of ['ApplicationSubmitted', 'ApplicationApproved', 'ApplicationRejected', 'ApplicationCancelled']) {
    assert.ok(names.has(evt), `missing ABI event: ${evt}`)
  }
})

test('SpatialMortgage creation bytecode is hex and non-empty', () => {
  assert.match(SPATIAL_MORTGAGE_BYTECODE, /^0x[0-9a-fA-F]+$/)
  assert.ok(SPATIAL_MORTGAGE_BYTECODE.length > 100)
})

test('SpatialMortgage.sol keeps V1 demo guardrails', () => {
  const src = readFileSync(new URL('../contracts/SpatialMortgage.sol', import.meta.url), 'utf8')
  assert.match(src, /pragma solidity \^0\.8\.24;/)
  assert.match(src, /testnet-only mortgage simulation contract/i)
  assert.match(src, /onlyOwner/)
  assert.match(src, /onlyApplicant/)
  assert.match(src, /No actual funds are transferred/)
  assert.match(src, /function approveApplication/)
  assert.match(src, /function rejectApplication/)
  assert.match(src, /function cancelApplication/)
  assert.ok(!src.includes('transfer('))
  assert.ok(!src.includes('call{value'))
  assert.ok(!src.includes('selfdestruct'))
})

test('SpatialMortgage ABI selectors match the frozen V1 dispatch table', () => {
  const iface = new Interface(SPATIAL_MORTGAGE_ABI)
  const expected = {
    submitApplication: '0xedddb9a0',
    approveApplication: '0x4633f488',
    rejectApplication: '0xc5e83e97',
    cancelApplication: '0x3d331586',
    getUserApplicationIds: '0xaaac6180',
    applications: '0xdfefadff',
    nextApplicationId: '0x625338cb',
    owner: '0x8da5cb5b',
  }
  for (const [name, selector] of Object.entries(expected)) {
    assert.equal(iface.getFunction(name).selector, selector, `selector drift: ${name}`)
  }
})

test('frontend region and status mappings match Solidity enum order', () => {
  const src = readFileSync(new URL('../contracts/SpatialMortgage.sol', import.meta.url), 'utf8')
  const regionNames = (src.match(/enum Region \{([\s\S]*?)\}/)?.[1] ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
  const statusNames = (src.match(/enum Status \{([\s\S]*?)\}/)?.[1] ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)

  assert.deepEqual(regionNames, ['HongKongIsland', 'Kowloon', 'NewTerritories'])
  assert.deepEqual(statusNames, ['Pending', 'Approved', 'Rejected', 'Cancelled'])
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

  const valid = await validateDeployedContractAddress(provider(11155111n, '0x60806040'), address)
  assert.deepEqual(valid, { ok: true })
})
