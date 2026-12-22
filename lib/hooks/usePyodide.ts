'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export type PyodideRuntimeStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface PyodideExecuteResult {
  success: boolean
  output: string
  error?: string
  execution_time: number
}

export interface PyAstMessage {
  code: string
  line: number
  message: string
  category: 'error' | 'warning' | 'refactor' | 'convention'
}

export interface PyodideAnalyzeResult {
  success: boolean
  messages: PyAstMessage[]
  error?: string
  execution_time: number
}

interface WorkerResponse {
  id?: number
  type?: string
  status?: PyodideRuntimeStatus
  message?: string
  success?: boolean
  output?: string
  messages?: PyAstMessage[]
  error?: string
  execution_time?: number
}

type PendingResolver = {
  resolve: (value: WorkerResponse) => void
  timer: number
}

const EXEC_TIMEOUT_MS = 12_000
const LOAD_TIMEOUT_MS = 60_000

export function usePyodide() {
  const [runtimeStatus, setRuntimeStatus] = useState<PyodideRuntimeStatus>('idle')
  const [runtimeError, setRuntimeError] = useState<string | null>(null)

  const workerRef = useRef<Worker | null>(null)
  const readyRef = useRef(false)
  const nextIdRef = useRef(1)
  const pendingRef = useRef<Map<number, PendingResolver>>(new Map())

  const clearPending = useCallback((errorMsg: string) => {
    for (const [id, entry] of pendingRef.current.entries()) {
      window.clearTimeout(entry.timer)
      entry.resolve({ id, success: false, output: '', messages: [], error: errorMsg, execution_time: 0 })
    }
    pendingRef.current.clear()
  }, [])

  const resetWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate()
      workerRef.current = null
    }
    readyRef.current = false
  }, [])

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current

    const worker = new Worker('/pyodide-worker.js')
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data
      if (!data) return

      if (data.type === 'status' && data.status) {
        setRuntimeStatus(data.status)
        if (data.status === 'ready') {
          readyRef.current = true
          setRuntimeError(null)
        } else if (data.status === 'error') {
          readyRef.current = false
          setRuntimeError(data.message || 'Runtime Python gagal dimuat.')
        }
        return
      }

      if (typeof data.id === 'number') {
        const pending = pendingRef.current.get(data.id)
        if (pending) {
          window.clearTimeout(pending.timer)
          pendingRef.current.delete(data.id)
          pending.resolve(data)
        }
      }
    }

    worker.onerror = () => {
      setRuntimeStatus('error')
      setRuntimeError('Worker Python mengalami gangguan.')
      clearPending('Worker Python berhenti secara tidak terduga.')
      resetWorker()
    }

    workerRef.current = worker
    return worker
  }, [clearPending, resetWorker])

  useEffect(() => {
    return () => {
      clearPending('Halaman ditutup.')
      resetWorker()
    }
  }, [clearPending, resetWorker])

  const sendRequest = useCallback(
    (payload: { type: 'execute' | 'analyze'; code: string; language?: 'id' | 'en' }) => {
      const worker = ensureWorker()
      const id = nextIdRef.current++
      const timeoutMs = readyRef.current ? EXEC_TIMEOUT_MS : LOAD_TIMEOUT_MS

      return new Promise<WorkerResponse>((resolve) => {
        const timer = window.setTimeout(() => {
          pendingRef.current.delete(id)
          resetWorker()
          setRuntimeStatus('idle')
          resolve({
            id,
            success: false,
            output: '',
            messages: [],
            error: readyRef.current
              ? 'Timeout: eksekusi melebihi 12 detik (kemungkinan perulangan tanpa henti).'
              : 'Timeout saat memuat runtime Python. Periksa koneksi internet Anda lalu coba lagi.',
            execution_time: timeoutMs,
          })
        }, timeoutMs)

        pendingRef.current.set(id, { resolve, timer })
        worker.postMessage({ id, ...payload })
      })
    },
    [ensureWorker, resetWorker]
  )

  const executePython = useCallback(
    async (code: string): Promise<PyodideExecuteResult> => {
      const res = await sendRequest({ type: 'execute', code })
      return {
        success: Boolean(res.success),
        output: res.output || '',
        error: res.error,
        execution_time: res.execution_time || 0,
      }
    },
    [sendRequest]
  )

  const analyzePythonAst = useCallback(
    async (code: string, language: 'id' | 'en'): Promise<PyodideAnalyzeResult> => {
      const res = await sendRequest({ type: 'analyze', code, language })
      return {
        success: Boolean(res.success),
        messages: Array.isArray(res.messages) ? res.messages : [],
        error: res.error,
        execution_time: res.execution_time || 0,
      }
    },
    [sendRequest]
  )

  return {
    runtimeStatus,
    runtimeError,
    executePython,
    analyzePythonAst,
  }
}
