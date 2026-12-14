"""Universal deterministic public signature map (Python + JS/MJS/TS)."""
from __future__ import annotations

import argparse
import ast
import re
import sys
from pathlib import Path

for _s in (sys.stdout, sys.stderr):
    if hasattr(_s, "reconfigure"):
        _s.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {".git", "node_modules", ".venv", "venv", "__pycache__", "dist", "build", "out", "runs", ".worktrees", ".pytest_cache"}
JS_EXPORT_RE = re.compile(
    r"^\s*export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)",
    re.M,
)


def py_symbols(path: Path) -> tuple[list[str], bool]:
    source = path.read_text(encoding="utf-8-sig", errors="replace")
    try:
        tree = ast.parse(source, filename=str(path))
    except SyntaxError:
        return ["<syntax-error>"], False
    syms: list[str] = []
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and not node.name.startswith("_"):
            args = [a.arg for a in node.args.posonlyargs + node.args.args]
            if node.args.vararg:
                args.append("*" + node.args.vararg.arg)
            if node.args.kwarg:
                args.append("**" + node.args.kwarg.arg)
            syms.append(f"{node.name}({', '.join(args)})")
        elif isinstance(node, ast.ClassDef) and not node.name.startswith("_"):
            syms.append(node.name)
    return syms, ("if __name__" in source)


def js_symbols(path: Path) -> list[str]:
    source = path.read_text(encoding="utf-8-sig", errors="replace")
    return list(dict.fromkeys(JS_EXPORT_RE.findall(source)))


def iter_sources(root: Path, scan_dirs: list[str]) -> list[Path]:
    out: list[Path] = []
    for rel in scan_dirs:
        base = root / rel
        if not base.exists():
            continue
        for p in sorted(base.rglob("*")):
            if not p.is_file():
                continue
            if any(part in SKIP_DIRS for part in p.relative_to(root).parts):
                continue
            if p.suffix in {".py", ".js", ".mjs", ".ts"}:
                out.append(p)
    return out


def make_map(root: Path, scan_dirs: list[str] | None = None) -> str:
    dirs = scan_dirs or ["src", "scripts", "lib", "js", "tools", "cloud", "worker", "core"]
    lines = ["# REPOMAP", ""]
    for p in iter_sources(root, dirs):
        rel = p.relative_to(root).as_posix()
        if p.suffix == ".py":
            syms, is_cli = py_symbols(p)
            cli = f"; CLI: python {rel} --help" if rel.startswith("scripts/") and is_cli else ""
            lines.append(f"{rel}: {', '.join(syms) if syms else '—'}{cli}")
        else:
            syms = js_symbols(p)
            lines.append(f"{rel}: {', '.join(syms) if syms else '—'}")
    return "\n".join(lines) + "\n"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=ROOT)
    ap.add_argument("--dirs", nargs="*", help="Subdirectories to scan")
    ap.add_argument("--output", type=Path)
    args = ap.parse_args()
    text = make_map(args.root, args.dirs)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text, encoding="utf-8")
    else:
        print(text, end="")


if __name__ == "__main__":
    main()
