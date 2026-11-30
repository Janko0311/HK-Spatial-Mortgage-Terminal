import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { id } from 'ethers'

const source = readFileSync(new URL('../contracts/SpatialMortgage.sol', import.meta.url), 'utf8')
const bindings = readFileSync(new URL('../src/lib/contract.ts', import.meta.url), 'utf8')

const bytecode = bindings.match(/SPATIAL_MORTGAGE_BYTECODE = '(0x[0-9a-fA-F]+)'/)?.[1] ?? ''
const abiJson = bindings.match(/SPATIAL_MORTGAGE_ABI =\s*(\[[\s\S]*?\])\s*as const/)?.[1] ?? ''
const abi = JSON.parse(abiJson)

const functionSignatures = [
  'applications(uint256)',
  'applicationsByUser(address,uint256)',
  'approveApplication(uint256,uint256)',
  'cancelApplication(uint256)',
  'getUserApplicationIds(address)',
  'nextApplicationId()',
  'owner()',
  'rejectApplication(uint256)',
  'submitApplication(uint8,uint256,uint256,uint256,uint256,uint256)',
]

const eventSignatures = [
  'ApplicationApproved(uint256,uint256)',
  'ApplicationCancelled(uint256)',
  'ApplicationRejected(uint256)',
  'ApplicationSubmitted(uint256,address,uint8,uint256)',
]

test('bundled ABI matches the SpatialMortgage public surface', () => {
  const functions = abi.filter((item) => item.type === 'function').map((item) => item.name).sort()
  const events = abi.filter((item) => item.type === 'event').map((item) => item.name).sort()

  assert.deepEqual(functions, functionSignatures.map((item) => item.split('(')[0]).sort())
  assert.deepEqual(events, eventSignatures.map((item) => item.split('(')[0]).sort())
  assert.equal(abi.find((item) => item.type === 'constructor')?.inputs.length, 0)

  for (const name of functions) {
    const declared =
      source.includes(`function ${name}(`) || new RegExp(`public\\s+${name}\\b`).test(source)
    assert.ok(declared, `${name} missing from Solidity source`)
  }

  const submit = abi.find((item) => item.name === 'submitApplication')
  assert.deepEqual(
    submit.inputs.map((item) => item.type),
    ['uint8', 'uint256', 'uint256', 'uint256', 'uint256', 'uint256'],
  )
  assert.deepEqual(
    submit.outputs.map((item) => item.type),
    ['uint256'],
  )
})

test('bundled bytecode contains every function and event selector', () => {
  assert.match(bytecode, /^0x[0-9a-fA-F]+$/)
  const runtime = bytecode.slice(2)

  for (const signature of [...functionSignatures, ...eventSignatures]) {
    assert.ok(runtime.includes(id(signature).slice(2, 10)), `selector for ${signature} missing`)
  }
})

test('region enum order in the UI matches the Solidity enum', () => {
  const enumBlock = source.match(/enum Region \{([\s\S]*?)\}/)?.[1] ?? ''
  const names = enumBlock
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const keys = bindings.match(/export const REGION_TO_ENUM = \{([\s\S]*?)\} as const/)?.[1] ?? ''
  const values = [...keys.matchAll(/:\s*(\d+)/g)].map((match) => Number(match[1]))

  assert.deepEqual(values, names.map((_, index) => index))
  assert.equal(names.length, 3)
})
