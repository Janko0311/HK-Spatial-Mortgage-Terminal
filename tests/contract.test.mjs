import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SPATIAL_MORTGAGE_ABI, SPATIAL_MORTGAGE_BYTECODE } from '../src/lib/contract.ts'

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
