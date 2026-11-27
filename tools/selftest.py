"""Run the browser self-test (tests/browser/) in headless Edge against a running or temporary server; print the result.

    python tools/selftest.py            # starts its own server on a free port
    python tools/selftest.py --port 4505   # use the server that is already running
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
import threading
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import make_server  # noqa: E402
from tools.headless import dump_dom  # noqa: E402


def run_selftest(port: int | None = None) -> dict:
    server = None
    if port is None:
        server = make_server(0)
        port = server.server_address[1]
        threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        dom = dump_dom(f"http://localhost:{port}/tests/browser/")
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()
    found = re.search(r'<pre id="result"[^>]*>(.*?)</pre>', dom, re.S)
    if not found:
        return {"ok": False, "failures": ["the self-test page produced no result"], "counts": {}, "answers": {}}
    text = html.unescape(found.group(1))
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"ok": False, "failures": [f"the self-test did not finish: {text[:300]}"], "counts": {}, "answers": {}}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--port", type=int)
    parser.add_argument("--answers", action="store_true", help="also print the computed answers")
    args = parser.parse_args(argv)
    result = run_selftest(args.port)
    print("PASS" if result["ok"] else "FAIL", result.get("counts"))
    for line in result["failures"]:
        print("  -", line)
    if args.answers:
        print(json.dumps(result["answers"], indent=1))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
