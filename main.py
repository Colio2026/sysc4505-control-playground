import argparse
import json
from pathlib import Path

from app import run_app

CONFIG = Path(__file__).resolve().parent / "config" / "default.json"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="playground",
        description="SYSC 4505 Control Playground: a level-based study game for control systems.",
    )
    parser.add_argument("--port", type=int, help="port to serve on (default: the one in config/default.json)")
    parser.add_argument("--no-browser", action="store_true", help="do not open the browser")
    parser.add_argument("--verbose", action="store_true", help="log every request")
    args = parser.parse_args(argv)

    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    if args.port:
        config["port"] = args.port
    run_app(config, open_browser=not args.no_browser, verbose=args.verbose)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
