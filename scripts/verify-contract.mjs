import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { keccak256 } from 'ethers'

const root = resolve(import.meta.dirname, '..')
const sourcePath = join(root, 'contracts/SpatialMortgageV2.sol')
const bindings = readFileSync(join(root, 'src/lib/contract.ts'), 'utf8')

const expectedBytecode = bindings.match(/SPATIAL_MORTGAGE_BYTECODE = '(0x[0-9a-fA-F]+)'/)?.[1] ?? ''
const expectedDeployedBytecode =
  bindings.match(/SPATIAL_MORTGAGE_DEPLOYED_BYTECODE = '(0x[0-9a-fA-F]+)'/)?.[1] ?? ''
const expectedRuntimeCodeHash =
  bindings.match(/SPATIAL_MORTGAGE_RUNTIME_CODE_HASH = '(0x[0-9a-fA-F]+)'/)?.[1] ?? ''
const expectedAbi = JSON.parse(
  bindings.match(/SPATIAL_MORTGAGE_ABI =\s*(\[[\s\S]*?\])\s*as const/)?.[1] ?? '[]',
)

if (!expectedBytecode || !expectedDeployedBytecode || !expectedRuntimeCodeHash || expectedAbi.length === 0) {
  throw new Error('Could not read bundled ABI/bytecode/runtime hash from src/lib/contract.ts')
}

const input = {
  language: 'Solidity',
  sources: {
    'SpatialMortgageV2.sol': { content: readFileSync(sourcePath, 'utf8') },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    viaIR: true,
    outputSelection: {
      '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] },
    },
  },
}

const scratch = mkdtempSync(join(tmpdir(), 'spatial-verify-'))
const inputPath = join(scratch, 'input.json')
const outputPath = join(scratch, 'output.json')

let result
try {
  writeFileSync(inputPath, JSON.stringify(input))
  execFileSync(
    'bash',
    ['-c', `npx --yes solc@0.8.26 --standard-json < "${inputPath}" > "${outputPath}"`],
    { cwd: root, stdio: 'pipe' },
  )
  const stdout = readFileSync(outputPath, 'utf8')
  result = JSON.parse(stdout.slice(stdout.indexOf('{')))
} finally {
  rmSync(scratch, { recursive: true, force: true })
}

const fatal = (result.errors ?? []).filter((error) => error.severity === 'error')
if (fatal.length > 0) {
  throw new Error(fatal.map((error) => error.formattedMessage).join('\n'))
}

const compiled = result.contracts['SpatialMortgageV2.sol']?.SpatialMortgageV2
if (!compiled?.abi || !compiled.evm?.bytecode?.object || !compiled.evm?.deployedBytecode?.object) {
  throw new Error('solc did not emit SpatialMortgageV2 ABI and bytecode')
}

const compiledBytecode = `0x${compiled.evm.bytecode.object}`
const compiledDeployedBytecode = `0x${compiled.evm.deployedBytecode.object}`
assert.equal(
  compiledBytecode,
  expectedBytecode,
  'Bundled bytecode drifted from contracts/SpatialMortgageV2.sol — run npm run generate:bindings',
)
assert.equal(
  compiledDeployedBytecode,
  expectedDeployedBytecode,
  'Bundled runtime bytecode drifted from contracts/SpatialMortgageV2.sol — run npm run generate:bindings',
)
assert.equal(
  keccak256(compiledDeployedBytecode),
  expectedRuntimeCodeHash,
  'Bundled runtime hash drifted from contracts/SpatialMortgageV2.sol — run npm run generate:bindings',
)

const sortAbi = (items) =>
  [...items].sort((a, b) => `${a.type}:${a.name ?? ''}`.localeCompare(`${b.type}:${b.name ?? ''}`))
assert.deepEqual(
  sortAbi(compiled.abi),
  sortAbi(expectedAbi),
  'Bundled ABI drifted from contracts/SpatialMortgageV2.sol — run npm run generate:bindings',
)

console.log('Contract bindings verified: V2 ABI and bytecode match solc 0.8.26 (--optimize + viaIR).')
