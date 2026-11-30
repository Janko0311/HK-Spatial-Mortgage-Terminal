import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { keccak256 } from 'ethers'

const root = resolve(import.meta.dirname, '..')
const sourcePath = join(root, 'contracts/SpatialMortgageV2.sol')
const bindingsPath = join(root, 'src/lib/contract.ts')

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

const scratch = mkdtempSync(join(tmpdir(), 'spatial-bindings-'))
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

const errors = result.errors ?? []
const fatal = errors.filter((error) => error.severity === 'error')
if (fatal.length > 0) {
  throw new Error(fatal.map((error) => error.formattedMessage).join('\n'))
}

const compiled = result.contracts['SpatialMortgageV2.sol']?.SpatialMortgageV2
if (!compiled?.abi || !compiled.evm?.bytecode?.object || !compiled.evm?.deployedBytecode?.object) {
  throw new Error('solc did not emit SpatialMortgageV2 ABI and bytecode')
}

const abiJson = JSON.stringify(compiled.abi, null, 2)
  .split('\n')
  .map((line, index) => (index === 0 ? line : `  ${line}`))
  .join('\n')
const bytecode = `0x${compiled.evm.bytecode.object}`
const deployedBytecode = `0x${compiled.evm.deployedBytecode.object}`
const runtimeCodeHash = keccak256(deployedBytecode)

let bindings = readFileSync(bindingsPath, 'utf8')
const abiStart = bindings.indexOf('export const SPATIAL_MORTGAGE_ABI =')
const abiEndMarker = '] as const'
const abiEnd = bindings.indexOf(abiEndMarker, abiStart)
if (abiStart === -1 || abiEnd === -1) {
  throw new Error('Could not locate SPATIAL_MORTGAGE_ABI in src/lib/contract.ts')
}

bindings =
  bindings.slice(0, abiStart) +
  `export const SPATIAL_MORTGAGE_ABI = ${abiJson} as const` +
  bindings.slice(abiEnd + abiEndMarker.length)

bindings = bindings.replace(
  /export const SPATIAL_MORTGAGE_BYTECODE = '0x[0-9a-fA-F]*'/,
  `export const SPATIAL_MORTGAGE_BYTECODE = '${bytecode}'`,
)

if (!bindings.includes(`SPATIAL_MORTGAGE_BYTECODE = '${bytecode}'`)) {
  throw new Error('Could not update SPATIAL_MORTGAGE_BYTECODE in src/lib/contract.ts')
}

const runtimeConstants =
  `export const SPATIAL_MORTGAGE_DEPLOYED_BYTECODE = '${deployedBytecode}'\n` +
  `export const SPATIAL_MORTGAGE_RUNTIME_CODE_HASH = '${runtimeCodeHash}'`

if (bindings.includes('export const SPATIAL_MORTGAGE_DEPLOYED_BYTECODE =')) {
  bindings = bindings.replace(
    /export const SPATIAL_MORTGAGE_DEPLOYED_BYTECODE = '0x[0-9a-fA-F]*'\nexport const SPATIAL_MORTGAGE_RUNTIME_CODE_HASH = '0x[0-9a-fA-F]*'/,
    runtimeConstants,
  )
} else {
  bindings = bindings.replace(
    `export const SPATIAL_MORTGAGE_BYTECODE = '${bytecode}'`,
    `export const SPATIAL_MORTGAGE_BYTECODE = '${bytecode}'\n${runtimeConstants}`,
  )
}

if (!bindings.includes(`SPATIAL_MORTGAGE_RUNTIME_CODE_HASH = '${runtimeCodeHash}'`)) {
  throw new Error('Could not update runtime code hash in src/lib/contract.ts')
}

writeFileSync(bindingsPath, bindings)
console.log(`Generated V2 bindings: ${compiled.abi.length} ABI entries, ${bytecode.length / 2 - 1} bytecode bytes.`)
