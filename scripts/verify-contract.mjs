import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const source = join(root, 'contracts/SpatialMortgage.sol')
const bindings = readFileSync(join(root, 'src/lib/contract.ts'), 'utf8')

const expectedBytecode = bindings.match(/SPATIAL_MORTGAGE_BYTECODE = '(0x[0-9a-fA-F]+)'/)?.[1] ?? ''
const expectedAbi = JSON.parse(
  bindings.match(/SPATIAL_MORTGAGE_ABI =\s*(\[[\s\S]*?\])\s*as const/)?.[1] ?? '[]',
)

if (!expectedBytecode || expectedAbi.length === 0) {
  throw new Error('Could not read bundled ABI/bytecode from src/lib/contract.ts')
}

const out = mkdtempSync(join(tmpdir(), 'spatial-mortgage-solc-'))

try {
  execFileSync(
    'npx',
    ['--yes', 'solc@0.8.26', '--abi', '--bin', '--optimize', source, '-o', out],
    { cwd: root, stdio: 'pipe' },
  )

  const files = readdirSync(out)
  const binFile = files.find((name) => name.endsWith('.bin'))
  const abiFile = files.find((name) => name.endsWith('.abi'))
  if (!binFile || !abiFile) throw new Error('solc did not emit .bin and .abi artifacts')

  const compiledBytecode = `0x${readFileSync(join(out, binFile), 'utf8').trim()}`
  const compiledAbi = JSON.parse(readFileSync(join(out, abiFile), 'utf8'))

  assert.equal(
    compiledBytecode,
    expectedBytecode,
    'Bundled bytecode drifted from contracts/SpatialMortgage.sol — regenerate src/lib/contract.ts',
  )

  const sortAbi = (items) =>
    [...items].sort((a, b) => `${a.type}:${a.name ?? ''}`.localeCompare(`${b.type}:${b.name ?? ''}`))
  assert.deepEqual(
    sortAbi(compiledAbi),
    sortAbi(expectedAbi),
    'Bundled ABI drifted from contracts/SpatialMortgage.sol — regenerate src/lib/contract.ts',
  )

  console.log('Contract bindings verified: ABI and bytecode match solc 0.8.26 (--optimize).')
} finally {
  rmSync(out, { recursive: true, force: true })
}
