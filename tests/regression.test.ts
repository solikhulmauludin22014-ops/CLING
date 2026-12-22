import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeRedirectPath, safeTokenCompare, getJakartaDayRange } from '../lib/utils/security.ts'
import { checkRateLimit, getClientIdentifier, resetRateLimitsForTests } from '../lib/utils/rateLimit.ts'
import { CleanCodeAnalyzer, normalizePythonApiUrl } from '../lib/services/CleanCodeAnalyzer.ts'
import {
  formatWibDate,
  getWibFileStamp,
  isSafeHttpUrl,
  safeSpreadsheetCell,
} from '../components/guru/types.ts'

test('sanitizeRedirectPath blocks open redirects and preserves relative paths', () => {
  assert.equal(sanitizeRedirectPath('/reset-password'), '/reset-password')
  assert.equal(sanitizeRedirectPath('/siswa/compiler?tab=1'), '/siswa/compiler?tab=1')
  assert.equal(sanitizeRedirectPath('//evil.com'), '/login')
  assert.equal(sanitizeRedirectPath('https://evil.com'), '/login')
  assert.equal(sanitizeRedirectPath('/\\evil.com'), '/login')
  assert.equal(sanitizeRedirectPath(null), '/login')
})

test('safeTokenCompare matches equal secrets and rejects mismatched ones', () => {
  assert.equal(safeTokenCompare('secret-token-123', 'secret-token-123'), true)
  assert.equal(safeTokenCompare('secret-token-123', 'secret-token-124'), false)
  assert.equal(safeTokenCompare('short', 'longer-secret'), false)
})

test('getJakartaDayRange anchors midnight to Asia/Jakarta (UTC+7)', () => {
  const justAfterMidnightWib = new Date('2026-06-04T17:30:00.000Z')
  const range = getJakartaDayRange(justAfterMidnightWib)
  assert.equal(range.start, '2026-06-04T17:00:00.000Z')
  assert.equal(range.end, '2026-06-05T17:00:00.000Z')
})

test('checkRateLimit enforces window ceiling and resets after window expiry', () => {
  resetRateLimitsForTests()
  const key = 'test:user-1'
  const t0 = 1_700_000_000_000

  assert.equal(checkRateLimit(key, 2, 10_000, t0).allowed, true)
  assert.equal(checkRateLimit(key, 2, 10_000, t0 + 1000).allowed, true)

  const blocked = checkRateLimit(key, 2, 10_000, t0 + 2000)
  assert.equal(blocked.allowed, false)
  assert.equal(blocked.retryAfterSeconds, 8)

  const reopened = checkRateLimit(key, 2, 10_000, t0 + 10_000)
  assert.equal(reopened.allowed, true)
  resetRateLimitsForTests()
})

test('getClientIdentifier extracts first forwarded IP or falls back cleanly', () => {
  const reqForwarded = new Request('http://localhost/api/test', {
    headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' },
  })
  assert.equal(getClientIdentifier(reqForwarded), '203.0.113.10')

  const reqRealIp = new Request('http://localhost/api/test', {
    headers: { 'x-real-ip': '198.51.100.7' },
  })
  assert.equal(getClientIdentifier(reqRealIp), '198.51.100.7')

  const reqNoHeaders = new Request('http://localhost/api/test')
  assert.equal(getClientIdentifier(reqNoHeaders), 'unknown')
})

test('guru dashboard helpers neutralize spreadsheet formulas and validate URLs and WIB dates', () => {
  assert.equal(safeSpreadsheetCell('=CMD|"/C calc"!A0'), '\'=CMD|"/C calc"!A0')
  assert.equal(safeSpreadsheetCell('+1+1'), '\'+1+1')
  assert.equal(safeSpreadsheetCell('-2+3'), '\'-2+3')
  assert.equal(safeSpreadsheetCell('@SUM(A1:A2)'), '\'@SUM(A1:A2)')
  assert.equal(safeSpreadsheetCell('Budi Santoso'), 'Budi Santoso')

  assert.equal(isSafeHttpUrl('https://storage.example.com/modul.pdf'), true)
  assert.equal(isSafeHttpUrl('http://localhost:3000/modul.pdf'), true)
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false)
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false)

  assert.equal(formatWibDate(null, 'id'), '-')
  assert.equal(formatWibDate('invalid-date', 'en'), '-')
  assert.equal(getWibFileStamp(new Date('2026-06-04T17:30:00.000Z')), '05-06-2026')
})

test('normalizePythonApiUrl strips trailing slashes and skips localhost in production', () => {
  assert.equal(normalizePythonApiUrl('https://cling-api.up.railway.app///', 'production'), 'https://cling-api.up.railway.app')
  assert.equal(normalizePythonApiUrl('  https://example.com/  ', 'development'), 'https://example.com')
  assert.equal(normalizePythonApiUrl('', 'production'), '')
  assert.equal(normalizePythonApiUrl(undefined, 'production'), '')
  assert.equal(normalizePythonApiUrl('', 'development'), 'http://localhost:8000')
})

test('CleanCodeAnalyzer scores empty and comment-only code as 0', async () => {
  const analyzer = new CleanCodeAnalyzer()
  const emptyRes = await analyzer.analyze('\n   \n', 'id')
  assert.equal(emptyRes.final_score, 0)

  const commentOnly = await analyzer.analyze('# just a comment\n# another comment\n', 'id')
  assert.equal(commentOnly.final_score, 0)
})

test('CleanCodeAnalyzer normalizes CRLF, deduplicates PEP 8 issues, classifies W0311, and emits no em dash', async () => {
  const analyzer = new CleanCodeAnalyzer()
  const crlfCode = '"""Module docstring."""\r\n\r\ndef hitung_nilai(angka):\r\n    """Hitung."""\r\n    return angka * 2\r\n'
  const res = await analyzer.analyze(crlfCode, 'id')

  const conventions = res.detailed_analysis?.conventions ?? []
  const c0303Count = conventions.filter((item) => item.code === 'C0303').length
  assert.equal(c0303Count, 0, 'CRLF must not trigger trailing whitespace C0303')

  const badIndentCode = '"""Doc."""\ndef sample():\n  value = 1\n  return value\n'
  const indentRes = await analyzer.analyze(badIndentCode, 'id')
  const warnings = indentRes.detailed_analysis?.warnings ?? []
  const indentConventions = indentRes.detailed_analysis?.conventions ?? []
  assert.ok(
    warnings.some((item) => item.code === 'W0311'),
    'W0311 must be categorized as warning'
  )
  assert.equal(
    indentConventions.some((item) => item.code === 'W0311'),
    false,
    'W0311 must not be pushed into conventions'
  )

  const seenW0311Lines = new Set<number>()
  for (const w of warnings.filter((item) => item.code === 'W0311')) {
    assert.equal(seenW0311Lines.has(w.line), false, 'W0311 must not be double-counted')
    seenW0311Lines.add(w.line)
  }

  const allText = [
    ...(res.suggestions || []),
    ...(indentRes.suggestions || []),
    res.detailed_analysis?.motivation || '',
    indentRes.detailed_analysis?.motivation || '',
  ].join('\n')
  assert.equal(allText.includes('—'), false, 'Analyzer output must not contain em dashes')
})
