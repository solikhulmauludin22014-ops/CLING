import type { ExecutionResult } from '@/lib/types/database'

import { normalizePythonApiUrl } from './CleanCodeAnalyzer'

const PYTHON_API_URL = normalizePythonApiUrl(process.env.PYTHON_API_URL, process.env.NODE_ENV)
const PYTHON_API_SECRET = (process.env.PYTHON_API_SECRET || '').trim()
const REQUEST_TIMEOUT = 30000

export class PythonCompilerService {
  private apiUrl: string
  private apiSecret: string

  constructor() {
    this.apiUrl = PYTHON_API_URL
    this.apiSecret = PYTHON_API_SECRET
  }

  async execute(code: string): Promise<ExecutionResult> {
    const startTime = Date.now()

    if (!this.apiUrl) {
      return {
        success: false,
        error: 'Server Python eksternal tidak dikonfigurasi. Gunakan runtime Python browser (Pyodide).',
        execution_time: Date.now() - startTime,
      }
    }

    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

      const response = await fetch(`${this.apiUrl}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, api_key: this.apiSecret }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const text = await response.text().catch(() => '')
        return {
          success: false,
          error: `API Error ${response.status}: ${text}`,
          execution_time: Date.now() - startTime,
        }
      }

      const result = await response.json()
      return {
        success: Boolean(result.success),
        output: result.output || '',
        error: result.error || undefined,
        execution_time: Date.now() - startTime,
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: `Request timeout (${REQUEST_TIMEOUT / 1000}s)`,
          execution_time: Date.now() - startTime,
        }
      }
      const message = error instanceof Error ? error.message : 'Unknown error'
      return {
        success: false,
        error: `Gagal menghubungi Python API: ${message}`,
        execution_time: Date.now() - startTime,
      }
    }
  }

  async validateSyntax(code: string): Promise<{ valid: boolean; error?: string }> {
    if (!this.apiUrl) {
      return { valid: true }
    }
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000)

      const response = await fetch(`${this.apiUrl}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, api_key: this.apiSecret }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) return { valid: true }

      const result = await response.json()
      return { valid: Boolean(result.valid), error: result.error || undefined }
    } catch {
      // Allow execute() to surface the connection error if syntax check is unreachable.
      return { valid: true }
    }
  }

  async getAvailableVersions(): Promise<string[]> {
    if (!this.apiUrl) {
      return ['pyodide-browser']
    }
    try {
      const response = await fetch(`${this.apiUrl}/health`, {
        signal: AbortSignal.timeout(5000),
      })
      const data = await response.json()
      return [data.python || 'unknown']
    } catch {
      return ['unknown']
    }
  }
}

export const pythonCompiler = new PythonCompilerService()
