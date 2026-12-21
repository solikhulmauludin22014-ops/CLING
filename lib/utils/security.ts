import crypto from 'crypto'

/**
 * Ensures post-auth redirect targets stay on the current origin.
 */
export function sanitizeRedirectPath(nextPath: string | null, fallback = '/login'): string {
  if (!nextPath) return fallback
  const trimmed = nextPath.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback
  }
  return trimmed
}

/**
 * Constant-time token comparison to avoid timing side-channels.
 */
export function safeTokenCompare(submitted: string, expected: string): boolean {
  const a = Buffer.from(submitted, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

/**
 * Returns [start, end) ISO timestamps for "today" in Asia/Jakarta (WIB, UTC+7).
 */
export function getJakartaDayRange(now: Date = new Date()): { start: string; end: string } {
  const wibOffsetMs = 7 * 60 * 60 * 1000
  const wibNow = new Date(now.getTime() + wibOffsetMs)
  const startUtcMs = Date.UTC(
    wibNow.getUTCFullYear(),
    wibNow.getUTCMonth(),
    wibNow.getUTCDate(),
    0,
    0,
    0,
    0
  ) - wibOffsetMs
  const endUtcMs = startUtcMs + 24 * 60 * 60 * 1000
  return {
    start: new Date(startUtcMs).toISOString(),
    end: new Date(endUtcMs).toISOString(),
  }
}
