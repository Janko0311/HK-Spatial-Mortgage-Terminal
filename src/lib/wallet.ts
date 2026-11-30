export function normalizeChainId(value: unknown): string | null {
  if (typeof value === 'bigint') {
    return `0x${value.toString(16)}`
  }

  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value < 0) return null
    return `0x${value.toString(16)}`
  }

  if (typeof value !== 'string') return null

  const normalized = value.trim().toLowerCase()
  if (/^0x[0-9a-f]+$/.test(normalized)) {
    return `0x${BigInt(normalized).toString(16)}`
  }
  if (/^[0-9]+$/.test(normalized)) {
    return `0x${BigInt(normalized).toString(16)}`
  }
  return null
}

function errorMessage(error: unknown): string {
  if (!error || typeof error !== 'object') return ''
  const candidate = error as { shortMessage?: unknown; message?: unknown }
  if (typeof candidate.shortMessage === 'string') return candidate.shortMessage
  if (typeof candidate.message === 'string') return candidate.message
  return ''
}

export function isUserRejection(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = (error as { code?: unknown }).code
  if (code === 4001 || code === '4001' || code === 'ACTION_REJECTED') return true
  return /user rejected|rejected the request|user denied|action rejected/i.test(
    errorMessage(error)
  )
}

export function isChainNotRecognizedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = (error as { code?: unknown }).code
  if (code === 4902 || code === '4902') return true
  return /unrecognized chain|chain not recognized|chain.*not found/i.test(
    errorMessage(error)
  )
}

export function parseWholeNumber(value: string): number {
  const digits = value.replace(/[^0-9]/g, '')
  if (!digits) return 0
  const parsed = Number(digits)
  return Number.isFinite(parsed) && parsed <= Number.MAX_SAFE_INTEGER ? parsed : Number.NaN
}

export function parseMarketPrice(value: string): number {
  const digits = value.replace(/,/g, '').replace(/[^0-9.]/g, '')
  const parsed = Number(digits)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}
