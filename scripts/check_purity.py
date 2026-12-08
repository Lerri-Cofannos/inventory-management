import ast
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SERVER_PURE = ROOT / "server" / "pure"
CLIENT_PURE = ROOT / "client" / "src" / "pure"

SERVER_BANNED_STDLIB = {
    "asyncio", "http", "logging", "os", "pathlib", "random", "secrets", "shutil",
    "socket", "sqlite3", "subprocess", "sys", "tempfile", "threading", "time", "urllib", "uuid",
}
SERVER_BANNED_CALLS = {"now", "utcnow", "today", "open", "input", "print"}

CLIENT_IMPORT = re.compile(
    r"""(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]"""
)
CLIENT_BANNED = [
    (re.compile(r"\b(?:window|document|globalThis|navigator)\b"), "browser global"),
    (re.compile(r"\b(?:localStorage|sessionStorage|indexedDB)\b"), "storage access"),
    (re.compile(r"\b(?:fetch|XMLHttpRequest)\b"), "network access"),
    (re.compile(r"\bDate\.now\s*\("), "Date.now()"),
    (re.compile(r"\bMath\.random\s*\("), "Math.random()"),
    (re.compile(r"\bconsole\."), "console output"),
]
NEW_DATE_NO_ARGS = re.compile(r"\bnew\s+Date\s*\(\s*\)")
COMMENTS = re.compile(r"/\*.*?\*/|//[^\n]*", re.DOTALL)


def module_root(name: str) -> str:
    return name.split(".", 1)[0]


def check_server_import(name: str) -> str | None:
    root = module_root(name)
    if root == "pure":
        return None
    if root not in sys.stdlib_module_names:
        return f"imports non-stdlib module '{name}'"
    if root in SERVER_BANNED_STDLIB:
        return f"imports side-effecting stdlib module '{name}'"
    return None


def server_node_errors(node: ast.AST) -> list[str]:
    if isinstance(node, ast.Import):
        return [err for alias in node.names if (err := check_server_import(alias.name))]
    if isinstance(node, ast.ImportFrom):
        if node.level:
            return []
        err = check_server_import(node.module or "")
        return [err] if err else []
    if isinstance(node, ast.Call):
        func = node.func
        name = func.attr if isinstance(func, ast.Attribute) else getattr(func, "id", None)
        if name in SERVER_BANNED_CALLS:
            return [f"calls impure '{name}()'"]
    return []


def check_server() -> list[str]:
    errors = []
    for path in sorted(SERVER_PURE.rglob("*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        rel = path.relative_to(ROOT)
        errors.extend(
            f"{rel}:{node.lineno}: {err}"
            for node in ast.walk(tree)
            for err in server_node_errors(node)
        )
    return errors


def client_line_errors(line: str) -> list[str]:
    errors = [
        f"imports '{spec}' (only sibling './' modules allowed)"
        for spec in CLIENT_IMPORT.findall(line)
        if not spec.startswith("./")
    ]
    errors.extend(label for pattern, label in CLIENT_BANNED if pattern.search(line))
    if NEW_DATE_NO_ARGS.search(line):
        errors.append("new Date() without arguments (inject `now` instead)")
    return errors


def check_client() -> list[str]:
    errors = []
    for path in sorted(CLIENT_PURE.rglob("*.[jt]s")):
        source = COMMENTS.sub(lambda m: "\n" * m.group(0).count("\n"), path.read_text("utf-8"))
        rel = path.relative_to(ROOT)
        for lineno, line in enumerate(source.splitlines(), start=1):
            errors.extend(f"{rel}:{lineno}: {err}" for err in client_line_errors(line))
    return errors


def main() -> int:
    errors = check_server() + check_client()
    if errors:
        sys.stderr.write("Purity check failed:\n" + "\n".join(f"  {e}" for e in errors) + "\n")
        return 1
    sys.stdout.write("Purity check passed (server/pure, client/src/pure)\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
