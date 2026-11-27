"""Drive Microsoft Edge (or Chrome) headless: dump a page's DOM after its scripts ran, or save a screenshot.

    python tools/headless.py dump http://localhost:4505/tests/browser/
    python tools/headless.py shot "http://localhost:4505/playground/#/level/set1/day05?auto=all" out.png --size 1400x2000
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

CANDIDATES = (
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
)


def find_browser() -> str | None:
    for path in CANDIDATES:
        if Path(path).exists():
            return path
    for name in ("msedge", "chrome", "google-chrome", "chromium", "chromium-browser"):
        found = shutil.which(name)
        if found:
            return found
    return None


def _run(args: list[str], timeout: int) -> subprocess.CompletedProcess:
    browser = find_browser()
    if browser is None:
        raise RuntimeError("No Edge or Chrome found for the headless browser tests.")
    with tempfile.TemporaryDirectory(prefix="playground-edge-", ignore_cleanup_errors=True) as profile:
        base = [browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
                "--disable-extensions", "--hide-scrollbars", f"--user-data-dir={profile}"]
        return subprocess.run(base + args, capture_output=True, timeout=timeout)


def dump_dom(url: str, budget_ms: int = 60000, timeout: int = 180) -> str:
    """The page's HTML after its scripts have had budget_ms of (virtual) time."""
    done = _run([f"--virtual-time-budget={budget_ms}", "--dump-dom", url], timeout)
    return done.stdout.decode("utf-8", errors="replace")


def screenshot(url: str, out: Path, size: tuple[int, int] = (1400, 1800), budget_ms: int = 15000, dark: bool = False, timeout: int = 180) -> Path:
    out = Path(out).resolve()
    args = [f"--virtual-time-budget={budget_ms}", f"--window-size={size[0]},{size[1]}", f"--screenshot={out}"]
    if dark:
        args.append("--force-dark-mode")
        args.append("--blink-settings=preferredColorScheme=0")
    _run(args + [url], timeout)
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="cmd", required=True)
    d = sub.add_parser("dump")
    d.add_argument("url")
    s = sub.add_parser("shot")
    s.add_argument("url")
    s.add_argument("out")
    s.add_argument("--size", default="1400x1800")
    s.add_argument("--dark", action="store_true")
    args = parser.parse_args(argv)
    if args.cmd == "dump":
        sys.stdout.buffer.write(dump_dom(args.url).encode("utf-8"))
    else:
        w, h = (int(x) for x in args.size.lower().split("x"))
        print(screenshot(args.url, Path(args.out), (w, h), dark=args.dark))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
