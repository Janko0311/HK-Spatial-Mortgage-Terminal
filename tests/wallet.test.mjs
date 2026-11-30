import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isChainNotRecognizedError,
  isUserRejection,
  normalizeChainId,
  parseMarketPrice,
  parseWholeNumber,
} from '../src/lib/wallet.ts'

test('normalizeChainId accepts hex, decimal and numeric forms', () => {
  assert.equal(normalizeChainId('0xAA36A7'), '0xaa36a7')
  assert.equal(normalizeChainId('11155111'), '0xaa36a7')
  assert.equal(normalizeChainId(11155111), '0xaa36a7')
  assert.equal(normalizeChainId(11155111n), '0xaa36a7')
  assert.equal(normalizeChainId('not-a-chain'), null)
  assert.equal(normalizeChainId(null), null)
})

test('isUserRejection recognises wallet rejection shapes', () => {
  assert.equal(isUserRejection({ code: 4001 }), true)
  assert.equal(isUserRejection({ code: '4001' }), true)
  assert.equal(isUserRejection({ code: 'ACTION_REJECTED' }), true)
  assert.equal(isUserRejection({ message: 'User rejected the request.' }), true)
  assert.equal(isUserRejection({ code: -32000, message: 'insufficient funds' }), false)
})

test('isChainNotRecognizedError recognises add-chain error shapes', () => {
  assert.equal(isChainNotRecognizedError({ code: 4902 }), true)
  assert.equal(isChainNotRecognizedError({ code: '4902' }), true)
  assert.equal(isChainNotRecognizedError({ message: 'Unrecognized chain ID' }), true)
  assert.equal(isChainNotRecognizedError({ code: 4001 }), false)
})

test('parseWholeNumber keeps only whole digits and rejects unsafe integers', () => {
  assert.equal(parseWholeNumber('1,000,000'), 1000000)
  assert.equal(parseWholeNumber('3.5'), 35)
  assert.equal(parseWholeNumber(''), 0)
  assert.ok(Number.isNaN(parseWholeNumber('99999999999999999999')))
})

test('parseMarketPrice preserves decimals and separators', () => {
  assert.equal(parseMarketPrice('HK$ 19,850'), 19850)
  assert.equal(parseMarketPrice('HK$ 19,850.50'), 19850.5)
  assert.equal(parseMarketPrice('unknown'), 0)
})
