// Dedicated Web Worker for running Python via Pyodide WebAssembly in the browser.
// Runs off the main UI thread so infinite loops can be terminated cleanly.

const PYODIDE_VERSION = '0.27.4'
const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`
const MAX_CODE_CHARS = 50000
const MAX_OUTPUT_CHARS = 100000

let pyodideInstance = null
let pyodideLoadPromise = null

const ANALYZE_HELPER_PY = `
import ast
import json
import re


def _is_snake_case(name):
    return bool(re.match(r'^[a-z_][a-z0-9_]*$', name)) or name.startswith('__')


def _is_pascal_case(name):
    return bool(re.match(r'^[A-Z][a-zA-Z0-9]*$', name))


def _is_upper_case(name):
    return bool(re.match(r'^[A-Z][A-Z0-9_]*$', name))


def _analyze_source(source, lang):
    is_en = lang == 'en'
    messages = []

    def add(code, line, msg, category):
        messages.append({
            'code': code,
            'line': int(line or 1),
            'message': msg,
            'category': category,
        })

    normalized = source.replace('\\r\\n', '\\n').replace('\\r', '\\n')
    lines = normalized.split('\\n')

    for idx, line in enumerate(lines):
        line_no = idx + 1
        if len(line) > 79:
            msg = f'Line too long ({len(line)}/79)' if is_en else f'Baris terlalu panjang ({len(line)}/79)'
            add('C0301', line_no, msg, 'convention')
        if line.rstrip(' \\t') != line:
            msg = 'Trailing whitespace' if is_en else 'Ada spasi kosong di akhir baris'
            add('C0303', line_no, msg, 'convention')
        if re.match(r'^\\t+ +', line) or re.match(r'^ +\\t+', line):
            msg = 'Mixed tabs and spaces' if is_en else 'Campuran tab dan spasi pada indentasi'
            add('W0312', line_no, msg, 'warning')
        elif line.strip():
            leading = len(line) - len(line.lstrip(' '))
            if leading > 0 and leading % 4 != 0:
                msg = (
                    f'Indentation is {leading} spaces (use multiple of 4)'
                    if is_en
                    else f'Indentasi {leading} spasi (gunakan kelipatan 4)'
                )
                add('W0311', line_no, msg, 'warning')

    if normalized and not normalized.endswith('\\n'):
        msg = 'Missing final newline' if is_en else 'File tidak diakhiri baris baru'
        add('C0304', max(1, len(lines)), msg, 'convention')

    try:
        tree = ast.parse(normalized, filename='main.py')
    except SyntaxError as exc:
        line_no = exc.lineno or 1
        msg = f'SyntaxError: {exc.msg}'
        add('E0001', line_no, msg, 'error')
        return json.dumps({'success': True, 'messages': messages})

    if not ast.get_docstring(tree):
        msg = 'Module is missing a docstring' if is_en else 'Module tidak punya docstring di awal file'
        add('C0114', 1, msg, 'convention')

    # Collect imported names and used names at module level.
    imported = {}
    used_names = set()

    for node in ast.walk(tree):
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load):
            used_names.add(node.id)
        elif isinstance(node, ast.Import):
            for alias in node.names:
                local_name = (alias.asname or alias.name.split('.')[0]).strip()
                imported[local_name] = node.lineno
        elif isinstance(node, ast.ImportFrom):
            if any(alias.name == '*' for alias in node.names):
                msg = 'Wildcard import is discouraged' if is_en else 'Wildcard import (from x import *) tidak disarankan'
                add('W0401', node.lineno, msg, 'warning')
            else:
                for alias in node.names:
                    local_name = (alias.asname or alias.name).strip()
                    imported[local_name] = node.lineno

    for imp_name, line_no in imported.items():
        if not imp_name.startswith('_') and imp_name not in used_names:
            msg = f"Unused import '{imp_name}'" if is_en else f"Import '{imp_name}' tidak digunakan"
            add('W0611', line_no, msg, 'warning')

    def check_unreachable(stmts):
        terminating = False
        for stmt in stmts:
            if terminating:
                msg = 'Unreachable code detected' if is_en else 'Kode setelah return/break/continue/raise tidak akan dijalankan'
                add('W0101', stmt.lineno, msg, 'warning')
                break
            if isinstance(stmt, (ast.Return, ast.Break, ast.Continue, ast.Raise)):
                terminating = True

    def check_scope_body(node):
        if hasattr(node, 'body') and isinstance(node.body, list):
            check_unreachable(node.body)

    for node in ast.walk(tree):
        check_scope_body(node)

        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            if not _is_snake_case(node.name):
                msg = (
                    f"Function name '{node.name}' should use snake_case"
                    if is_en
                    else f"Nama fungsi '{node.name}' sebaiknya memakai snake_case"
                )
                add('C0103', node.lineno, msg, 'convention')
            if not ast.get_docstring(node):
                msg = (
                    f"Function '{node.name}' is missing a docstring"
                    if is_en
                    else f"Fungsi '{node.name}' belum memiliki docstring"
                )
                add('C0116', node.lineno, msg, 'convention')
            for default in list(node.args.defaults) + [d for d in node.args.kw_defaults if d is not None]:
                if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                    msg = (
                        'Avoid mutable default argument (list/dict/set)'
                        if is_en
                        else 'Hindari list/dict/set sebagai default parameter'
                    )
                    add('W0102', node.lineno, msg, 'warning')

            local_used = set()
            local_assigned = {}
            for sub in ast.walk(node):
                if isinstance(sub, ast.Name):
                    if isinstance(sub.ctx, ast.Load):
                        local_used.add(sub.id)
                    elif isinstance(sub.ctx, ast.Store) and sub.id not in local_assigned:
                        local_assigned[sub.id] = sub.lineno

            arg_names = set()
            for arg in list(node.args.args) + list(node.args.kwonlyargs) + list(node.args.posonlyargs):
                arg_names.add(arg.arg)
                if arg.arg not in ('self', 'cls') and not arg.arg.startswith('_') and arg.arg not in local_used:
                    msg = (
                        f"Unused argument '{arg.arg}'"
                        if is_en
                        else f"Parameter '{arg.arg}' tidak digunakan"
                    )
                    add('W0613', arg.lineno, msg, 'warning')

            for var_name, line_no in local_assigned.items():
                if var_name in arg_names or var_name.startswith('_'):
                    continue
                if not _is_snake_case(var_name) and not _is_upper_case(var_name):
                    msg = (
                        f"Variable '{var_name}' should use snake_case"
                        if is_en
                        else f"Variabel '{var_name}' sebaiknya memakai snake_case"
                    )
                    add('C0103', line_no, msg, 'convention')
                if var_name not in local_used:
                    msg = (
                        f"Unused variable '{var_name}'"
                        if is_en
                        else f"Variabel '{var_name}' dibuat tapi tidak digunakan"
                    )
                    add('W0612', line_no, msg, 'warning')

        elif isinstance(node, ast.ClassDef):
            if not _is_pascal_case(node.name):
                msg = (
                    f"Class name '{node.name}' should use PascalCase"
                    if is_en
                    else f"Nama class '{node.name}' sebaiknya memakai PascalCase"
                )
                add('C0103', node.lineno, msg, 'convention')
            if not ast.get_docstring(node):
                msg = (
                    f"Class '{node.name}' is missing a docstring"
                    if is_en
                    else f"Class '{node.name}' belum memiliki docstring"
                )
                add('C0115', node.lineno, msg, 'convention')

        elif isinstance(node, ast.ExceptHandler):
            if node.type is None:
                msg = 'Avoid bare except clause' if is_en else 'Hindari except tanpa tipe exception'
                add('W0702', node.lineno, msg, 'warning')

        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id == 'eval':
                msg = 'Using eval() is unsafe' if is_en else 'Penggunaan eval() berbahaya untuk keamanan'
                add('W0123', node.lineno, msg, 'warning')
            elif node.func.id == 'exec':
                msg = 'Using exec() is unsafe' if is_en else 'Penggunaan exec() berbahaya untuk keamanan'
                add('W0122', node.lineno, msg, 'warning')

    # Check top-level assigned names for snake_case / UPPER_CASE convention.
    for stmt in tree.body:
        if isinstance(stmt, ast.Assign):
            for target in stmt.targets:
                if isinstance(target, ast.Name) and not target.id.startswith('_'):
                    if not _is_snake_case(target.id) and not _is_upper_case(target.id):
                        msg = (
                            f"Variable '{target.id}' should use snake_case"
                            if is_en
                            else f"Variabel '{target.id}' sebaiknya memakai snake_case"
                        )
                        add('C0103', target.lineno, msg, 'convention')

    return json.dumps({'success': True, 'messages': messages})
`

async function ensurePyodide() {
  if (pyodideInstance) return pyodideInstance
  if (pyodideLoadPromise) return pyodideLoadPromise

  self.postMessage({ type: 'status', status: 'loading' })
  pyodideLoadPromise = (async () => {
    try {
      importScripts(`${PYODIDE_INDEX_URL}pyodide.js`)
      const pyodide = await self.loadPyodide({ indexURL: PYODIDE_INDEX_URL })
      await pyodide.runPythonAsync(ANALYZE_HELPER_PY)
      pyodideInstance = pyodide
      self.postMessage({ type: 'status', status: 'ready' })
      return pyodide
    } catch (err) {
      pyodideLoadPromise = null
      const message = err instanceof Error ? err.message : 'Failed to load Pyodide runtime.'
      self.postMessage({ type: 'status', status: 'error', message })
      throw err
    }
  })()

  return pyodideLoadPromise
}

function appendCapped(chunks, text, state) {
  if (state.truncated) return
  if (state.length + text.length > MAX_OUTPUT_CHARS) {
    const remaining = Math.max(0, MAX_OUTPUT_CHARS - state.length)
    if (remaining > 0) chunks.push(text.slice(0, remaining))
    chunks.push('\n[OUTPUT TERPOTONG: melebihi batas]')
    state.truncated = true
    state.length = MAX_OUTPUT_CHARS
    return
  }
  chunks.push(text)
  state.length += text.length
}

self.onmessage = async (event) => {
  const payload = event.data || {}
  const { id, type, code, language } = payload

  if (type === 'warmup') {
    try {
      await ensurePyodide()
    } catch {
      // Status event already emitted
    }
    return
  }

  if (typeof code !== 'string' || code.length > MAX_CODE_CHARS) {
    self.postMessage({
      id,
      type: type === 'analyze' ? 'analyze_result' : 'execute_result',
      success: false,
      output: '',
      messages: [],
      error: 'Kode melebihi batas maksimal 50 KB.',
      execution_time: 0,
    })
    return
  }

  const startMs = Date.now()
  try {
    const pyodide = await ensurePyodide()

    if (type === 'analyze') {
      pyodide.globals.set('__cling_source__', code)
      pyodide.globals.set('__cling_lang__', language === 'en' ? 'en' : 'id')
      const rawJson = await pyodide.runPythonAsync('_analyze_source(__cling_source__, __cling_lang__)')
      pyodide.globals.delete('__cling_source__')
      pyodide.globals.delete('__cling_lang__')
      const parsed = JSON.parse(String(rawJson))
      self.postMessage({
        id,
        type: 'analyze_result',
        success: Boolean(parsed.success),
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        execution_time: Date.now() - startMs,
      })
      return
    }

    const stdoutChunks = []
    const stderrChunks = []
    const outState = { length: 0, truncated: false }
    const errState = { length: 0, truncated: false }

    pyodide.setStdout({
      batched: (text) => appendCapped(stdoutChunks, `${text}\n`, outState),
    })
    pyodide.setStderr({
      batched: (text) => appendCapped(stderrChunks, `${text}\n`, errState),
    })

    pyodide.globals.set('__cling_run_source__', code)
    try {
      await pyodide.runPythonAsync(`
import ast as _ast
_compiled = compile(_ast.parse(__cling_run_source__, filename="main.py"), "main.py", "exec")
_ns = {"__name__": "__main__"}
exec(_compiled, _ns, _ns)
`)
      const outputText = stdoutChunks.join('').trimEnd()
      const stderrText = stderrChunks.join('').trimEnd()
      self.postMessage({
        id,
        type: 'execute_result',
        success: stderrText.length === 0,
        output: outputText,
        error: stderrText || undefined,
        execution_time: Date.now() - startMs,
      })
    } catch (pyErr) {
      const errText = pyErr instanceof Error ? pyErr.message : String(pyErr)
      const combinedErr = [stderrChunks.join('').trimEnd(), errText].filter(Boolean).join('\n')
      self.postMessage({
        id,
        type: 'execute_result',
        success: false,
        output: stdoutChunks.join('').trimEnd(),
        error: combinedErr,
        execution_time: Date.now() - startMs,
      })
    } finally {
      pyodide.globals.delete('__cling_run_source__')
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menjalankan runtime Python di browser.'
    self.postMessage({
      id,
      type: type === 'analyze' ? 'analyze_result' : 'execute_result',
      success: false,
      output: '',
      messages: [],
      error: message,
      execution_time: Date.now() - startMs,
    })
  }
}
