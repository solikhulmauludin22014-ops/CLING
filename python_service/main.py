"""
CLING Python API Service.
Handles sandboxed Python execution, syntax validation, and Pylint analysis.
"""

import ast
import hmac
import json
import os
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

try:
    import resource
except ImportError:
    resource = None

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="CLING Python API", version="1.1.0")

ALLOWED_ORIGINS_RAW = os.getenv("ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [origin.strip() for origin in ALLOWED_ORIGINS_RAW.split(",") if origin.strip()]
USE_WILDCARD = len(ALLOWED_ORIGINS) == 0

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if USE_WILDCARD else ALLOWED_ORIGINS,
    allow_credentials=False if USE_WILDCARD else True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_SECRET = os.getenv("API_SECRET", "")

PYTHON_EXEC = sys.executable
MAX_EXEC_SECONDS = 10

BLOCKED_MODULES = {
    "os", "sys", "subprocess", "socket", "shutil", "pathlib",
    "importlib", "builtins", "ctypes", "multiprocessing", "threading",
    "signal", "resource", "pty", "tty", "termios", "fcntl", "mmap",
    "gc", "inspect", "ast", "dis", "code", "codeop", "compileall",
    "pickle", "shelve", "marshal", "copyreg",
    "http", "urllib", "ftplib", "smtplib", "poplib", "imaplib",
    "xmlrpc", "socketserver", "ssl",
    "nt", "posix", "winreg", "winsound", "_thread", "_io", "io",
}

BLOCKED_ATTRIBUTES = {
    "__subclasses__", "__globals__", "__builtins__", "__import__",
    "__loader__", "__spec__", "__code__", "__closure__", "__class__",
    "__bases__", "__base__", "__mro__", "__dict__", "__getattribute__",
    "__setattr__", "__delattr__", "gi_frame", "cr_frame", "f_globals",
    "f_locals", "f_builtins", "f_back", "tb_frame",
}

BLOCKED_CALLS = {
    "open", "eval", "exec", "compile", "__import__", "breakpoint",
    "getattr", "setattr", "delattr", "globals", "locals", "vars", "dir",
}

MAX_OUTPUT_BYTES = 100_000
MAX_CODE_LENGTH = 20_000
MAX_MEMORY_MB = 128

# Runs student code in a fresh isolated dict so wrapper helpers never enter student globals.
SANDBOX_RUNNER = """
import builtins as _builtins
import json as _json

_BLOCKED = set({blocked_json})
_STUDENT_SOURCE = {source_json}


def _make_safe_builtins():
    orig_import = _builtins.__import__
    blocked_names = {{
        "open", "compile", "eval", "exec", "breakpoint", "input",
        "__loader__", "__spec__", "getattr", "setattr", "delattr",
        "globals", "locals", "vars", "dir",
    }}

    def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
        top = name.split(".")[0]
        if top in _BLOCKED or level != 0:
            raise ImportError(
                f"Import '{{name}}' tidak diizinkan demi keamanan platform CLING."
            )
        return orig_import(name, globals, locals, fromlist, level)

    safe = {{}}
    for key in dir(_builtins):
        if key not in blocked_names:
            safe[key] = getattr(_builtins, key)
    safe["__import__"] = safe_import
    return safe


def _run():
    safe_globals = {{
        "__builtins__": _make_safe_builtins(),
        "__name__": "__main__",
    }}
    compiled = _builtins.compile(_STUDENT_SOURCE, "<student_code>", "exec")
    _builtins.exec(compiled, safe_globals, safe_globals)


_run()
"""


class CodeRequest(BaseModel):
    code: str
    api_key: str = ""


def check_api_key(submitted: str) -> None:
    if API_SECRET and not hmac.compare_digest(submitted, API_SECRET):
        raise HTTPException(status_code=401, detail="Invalid API key")


def check_code_length(code: str) -> None:
    if len(code.encode("utf-8")) > MAX_CODE_LENGTH:
        raise HTTPException(
            status_code=400,
            detail=f"Kode terlalu panjang (maks {MAX_CODE_LENGTH // 1000} KB).",
        )


def check_code_safety(code: str) -> str | None:
    """Rejects blocked imports, dunder escapes, and unsafe builtins before execution."""
    try:
        tree = ast.parse(code, filename="<student_code>")
    except SyntaxError as exc:
        return f"SyntaxError: {exc.msg} (line {exc.lineno})"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                top = alias.name.split(".")[0]
                if top in BLOCKED_MODULES:
                    return f"ImportError: Import '{alias.name}' tidak diizinkan demi keamanan platform CLING."
        elif isinstance(node, ast.ImportFrom):
            if node.level != 0:
                return "ImportError: Relative import tidak diizinkan."
            if node.module:
                top = node.module.split(".")[0]
                if top in BLOCKED_MODULES:
                    return f"ImportError: Import '{node.module}' tidak diizinkan demi keamanan platform CLING."
        elif isinstance(node, ast.Attribute):
            if node.attr in BLOCKED_ATTRIBUTES:
                return f"SecurityError: Akses atribut '{node.attr}' tidak diizinkan."
        elif isinstance(node, ast.Name):
            if node.id in BLOCKED_ATTRIBUTES:
                return f"SecurityError: Identifier '{node.id}' tidak diizinkan."
        elif isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name) and node.func.id in BLOCKED_CALLS:
                return f"SecurityError: Pemanggilan fungsi '{node.func.id}()' tidak diizinkan."

    return None


def write_temp_file(code: str, wrap_sandbox: bool = True) -> Path:
    tmp_root = Path(tempfile.gettempdir()) / "cling"
    request_dir = tmp_root / uuid.uuid4().hex
    request_dir.mkdir(parents=True, exist_ok=True)
    tmp_file = request_dir / "student_code.py"

    if wrap_sandbox:
        wrapped = SANDBOX_RUNNER.format(
            blocked_json=json.dumps(sorted(BLOCKED_MODULES)),
            source_json=json.dumps(code),
        )
        tmp_file.write_text(wrapped, encoding="utf-8")
    else:
        tmp_file.write_text(code, encoding="utf-8")

    return tmp_file


def cleanup_temp_file(tmp_file: Path) -> None:
    try:
        tmp_file.unlink(missing_ok=True)
    finally:
        try:
            tmp_dir = tmp_file.parent
            if tmp_dir.parent.name == "cling":
                tmp_dir.rmdir()
        except OSError:
            pass


def _set_resource_limits():
    if resource is None:
        return
    try:
        resource.setrlimit(resource.RLIMIT_CPU, (MAX_EXEC_SECONDS, MAX_EXEC_SECONDS + 2))  # type: ignore
        mem_bytes = MAX_MEMORY_MB * 1024 * 1024
        resource.setrlimit(resource.RLIMIT_AS, (mem_bytes, mem_bytes))  # type: ignore
        resource.setrlimit(resource.RLIMIT_NOFILE, (32, 32))  # type: ignore
        resource.setrlimit(resource.RLIMIT_FSIZE, (1024 * 1024, 1024 * 1024))  # type: ignore
    except Exception:
        pass


def run_sandboxed(
    cmd: list[str],
    timeout: int,
    capture_output: bool = True,
) -> tuple[str, str, int]:
    popen_kwargs: dict = {
        "stdout": subprocess.PIPE if capture_output else subprocess.DEVNULL,
        "stderr": subprocess.PIPE if capture_output else subprocess.DEVNULL,
        "text": True,
        "env": {"PATH": os.environ.get("PATH", "")},
    }
    # preexec_fn raises ValueError on Windows, so only attach it on POSIX systems.
    if resource is not None and os.name != "nt":
        popen_kwargs["preexec_fn"] = _set_resource_limits

    try:
        proc = subprocess.Popen(cmd, **popen_kwargs)
    except Exception as exc:
        return "", str(exc), -1

    try:
        out, err = proc.communicate(timeout=timeout)
        stdout = out or ""
        stderr = err or ""
    except subprocess.TimeoutExpired:
        proc.kill()
        try:
            proc.communicate(timeout=3)
        except Exception:
            pass
        return "", f"Timeout: eksekusi melebihi {timeout} detik.", -1

    if len(stdout) > MAX_OUTPUT_BYTES:
        stdout = stdout[:MAX_OUTPUT_BYTES] + "\n\n[OUTPUT TERPOTONG: melebihi batas]"

    if len(stderr) > MAX_OUTPUT_BYTES:
        stderr = stderr[:MAX_OUTPUT_BYTES] + "\n[STDERR TERPOTONG]"

    return stdout, stderr, proc.returncode


@app.get("/")
def root():
    return {"status": "ok", "service": "CLING Python API"}


@app.get("/health")
def health():
    return {"status": "ok", "python": sys.version.split()[0]}


@app.post("/execute")
def execute_code(req: CodeRequest):
    check_api_key(req.api_key)

    if not req.code or not req.code.strip():
        raise HTTPException(status_code=400, detail="Code is empty")

    check_code_length(req.code)

    safety_error = check_code_safety(req.code)
    if safety_error:
        return {
            "success": False,
            "output": "",
            "error": safety_error,
            "exit_code": 1,
        }

    tmp_file = write_temp_file(req.code, wrap_sandbox=True)
    try:
        stdout, stderr, returncode = run_sandboxed(
            [PYTHON_EXEC, "-I", str(tmp_file)],
            timeout=MAX_EXEC_SECONDS,
        )

        tmp_path_str = str(tmp_file)
        stderr = stderr.replace(tmp_path_str, "<student_code>")

        success = returncode == 0
        return {
            "success": success,
            "output": stdout,
            "error": stderr if not success else None,
            "exit_code": returncode,
        }
    except Exception as exc:
        return {"success": False, "output": None, "error": str(exc), "exit_code": -1}
    finally:
        cleanup_temp_file(tmp_file)


@app.post("/validate")
def validate_syntax(req: CodeRequest):
    check_api_key(req.api_key)
    check_code_length(req.code)

    try:
        ast.parse(req.code, filename="<student_code>")
        return {"valid": True, "error": None}
    except SyntaxError as exc:
        line_info = f" (baris {exc.lineno})" if exc.lineno else ""
        return {"valid": False, "error": f"SyntaxError: {exc.msg}{line_info}"}


@app.post("/analyze")
def analyze_code(req: CodeRequest):
    check_api_key(req.api_key)

    if not req.code or not req.code.strip():
        raise HTTPException(status_code=400, detail="Code is empty")

    check_code_length(req.code)

    tmp_file = write_temp_file(req.code, wrap_sandbox=False)
    try:
        stdout, _stderr, _ = run_sandboxed(
            [
                "pylint",
                "--output-format=json",
                "--score=n",
                "--persistent=n",
                "--enable=all",
                "--disable=C0114,R0903",
                str(tmp_file),
            ],
            timeout=30,
        )

        messages = []
        raw_stdout = stdout.strip()
        if raw_stdout:
            try:
                parsed = json.loads(raw_stdout)
                if isinstance(parsed, list):
                    messages = parsed
            except json.JSONDecodeError:
                pass

        tmp_path_str = str(tmp_file)
        for msg in messages:
            if "path" in msg:
                del msg["path"]
            if "module" in msg:
                msg["module"] = "student_code"
            if "message" in msg:
                msg["message"] = msg["message"].replace(tmp_path_str, "<student_code>")

        return {"success": True, "messages": messages}

    except Exception as exc:
        return {"success": False, "messages": [], "error": str(exc)}
    finally:
        cleanup_temp_file(tmp_file)
