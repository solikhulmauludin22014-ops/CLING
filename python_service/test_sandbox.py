import ast
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HAS_FASTAPI = importlib.util.find_spec("fastapi") is not None


def _load_sandbox_symbols():
    source = (Path(__file__).parent / "main.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    ns: dict = {"ast": ast}
    wanted_assigns = {"BLOCKED_MODULES", "BLOCKED_ATTRIBUTES", "BLOCKED_CALLS", "SANDBOX_RUNNER"}
    for node in tree.body:
        if isinstance(node, ast.Assign):
            targets = [t.id for t in node.targets if isinstance(t, ast.Name)]
            if any(t in wanted_assigns for t in targets):
                exec(compile(ast.Module(body=[node], type_ignores=[]), "main.py", "exec"), ns)
        elif isinstance(node, ast.FunctionDef) and node.name == "check_code_safety":
            exec(compile(ast.Module(body=[node], type_ignores=[]), "main.py", "exec"), ns)
    return ns


class TestPythonSandbox(unittest.TestCase):
    def test_ast_safety_checker(self):
        ns = _load_sandbox_symbols()
        check_code_safety = ns["check_code_safety"]

        blocked_cases = [
            "import os\nprint(os.listdir('.'))",
            "from subprocess import Popen",
            "print(().__class__.__base__.__subclasses__())",
            "open('/etc/passwd')",
            "eval('1+1')",
        ]
        for code in blocked_cases:
            with self.subTest(code=code):
                self.assertIsNotNone(check_code_safety(code))

        clean_code = (
            "def add_numbers(first, second):\n"
            "    return first + second\n\n"
            "print(add_numbers(3, 4))\n"
        )
        self.assertIsNone(check_code_safety(clean_code))

    def test_sandbox_runner_isolates_globals(self):
        ns = _load_sandbox_symbols()
        runner = ns["SANDBOX_RUNNER"]
        blocked = sorted(ns["BLOCKED_MODULES"])

        with tempfile.TemporaryDirectory() as tmpdir:
            ok_script = Path(tmpdir) / "ok.py"
            ok_script.write_text(
                runner.format(blocked_json=json.dumps(blocked), source_json=json.dumps("print(6 * 7)")),
                encoding="utf-8",
            )
            ok_proc = subprocess.run([sys.executable, "-I", str(ok_script)], capture_output=True, text=True, timeout=5)
            self.assertEqual(ok_proc.returncode, 0)
            self.assertEqual(ok_proc.stdout.strip(), "42")

            escape_script = Path(tmpdir) / "escape.py"
            escape_script.write_text(
                runner.format(
                    blocked_json=json.dumps(blocked),
                    source_json=json.dumps("print(_original_import('os'))"),
                ),
                encoding="utf-8",
            )
            escape_proc = subprocess.run(
                [sys.executable, "-I", str(escape_script)], capture_output=True, text=True, timeout=5
            )
            self.assertNotEqual(escape_proc.returncode, 0)
            self.assertIn("NameError", escape_proc.stderr)

    @unittest.skipUnless(HAS_FASTAPI, "fastapi is not installed in this Python interpreter")
    def test_execute_and_validate_endpoints(self):
        from fastapi.testclient import TestClient
        from main import app

        client = TestClient(app)

        res_ok = client.post("/execute", json={"code": "print(6 * 7)"})
        self.assertEqual(res_ok.status_code, 200)
        body_ok = res_ok.json()
        self.assertTrue(body_ok["success"])
        self.assertEqual(body_ok["output"].strip(), "42")

        res_bad = client.post("/execute", json={"code": "import os\nprint(os.name)"})
        self.assertEqual(res_bad.status_code, 200)
        body_bad = res_bad.json()
        self.assertFalse(body_bad["success"])
        self.assertIn("tidak diizinkan", body_bad["error"])

        valid = client.post("/validate", json={"code": "x = 1 + 2\nprint(x)\n"})
        self.assertEqual(valid.status_code, 200)
        self.assertTrue(valid.json()["valid"])

        invalid = client.post("/validate", json={"code": "def broken(:\n    pass\n"})
        self.assertEqual(invalid.status_code, 200)
        self.assertFalse(invalid.json()["valid"])


if __name__ == "__main__":
    unittest.main()
