"""Step 0 of the pipeline: hygiene, Python syntax, then every test.

    python tools/run_checks.py          # everything (about a minute: the browser tests drive headless Edge)
    python tools/run_checks.py --fast   # skip the browser tests
"""
from __future__ import annotations

import argparse
import py_compile
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_DIRS = {".git", ".venv", "__pycache__", ".pytest_cache", "vendor", "node_modules"}
TEXT = {".py", ".js", ".json", ".html", ".css", ".md", ".ps1", ".bat", ".txt", ".ini"}
MAX_BYTES = 25 * 1024 * 1024


def files():
    for path in ROOT.rglob("*"):
        if path.is_file() and not (set(path.relative_to(ROOT).parts) & SKIP_DIRS):
            yield path


def ignored(path: Path) -> bool:
    done = subprocess.run(["git", "check-ignore", "-q", str(path)], cwd=ROOT, capture_output=True)
    return done.returncode == 0


def hygiene() -> list[str]:
    problems = []
    for path in files():
        rel = path.relative_to(ROOT)
        if path.stat().st_size > MAX_BYTES and not ignored(path):
            problems.append(f"{rel}: larger than 25 MB and not git-ignored")
        if path.suffix.lower() in TEXT:
            text = path.read_text(encoding="utf-8", errors="replace")
            if any(line.startswith(("<<<<<<< ", ">>>>>>> ")) for line in text.splitlines()):
                problems.append(f"{rel}: merge conflict markers")
    for pdf in ROOT.glob("*.pdf"):
        if not ignored(pdf):
            problems.append(f"{pdf.name}: course PDFs must stay git-ignored (they may not be redistributed)")
    return problems


def syntax() -> list[str]:
    problems = []
    for path in files():
        if path.suffix == ".py":
            try:
                py_compile.compile(str(path), doraise=True, cfile=str(ROOT / ".pytest_cache" / "syntax-check.pyc"))
            except py_compile.PyCompileError as exc:
                problems.append(f"{path.relative_to(ROOT)}: {exc.msg.strip()}")
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--fast", action="store_true", help="skip the headless-browser tests")
    args = parser.parse_args(argv)
    (ROOT / ".pytest_cache").mkdir(exist_ok=True)
    failed = False
    for name, check in (("hygiene", hygiene), ("python syntax", syntax)):
        problems = check()
        print(f"[{'FAIL' if problems else ' ok '}] {name}")
        for line in problems:
            print("       " + line)
        failed = failed or bool(problems)
    cmd = [sys.executable, "-m", "pytest", "tests", "-q"] + (["-m", "not browser"] if args.fast else [])
    code = subprocess.run(cmd, cwd=ROOT).returncode
    print(f"[{'FAIL' if code else ' ok '}] tests")
    return 1 if failed or code else 0


if __name__ == "__main__":
    raise SystemExit(main())
