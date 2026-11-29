"""Shared fixtures: the answer-key fixture, a server on a free port, and one run of each browser test page."""
from __future__ import annotations

import html
import json
import re
import sys
import threading
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app import make_server  # noqa: E402
from tools.headless import dump_dom, find_browser  # noqa: E402

INF = float("inf")


def _unjson(value):
    """'inf' strings back to floats, at any depth."""
    if isinstance(value, dict):
        return {k: _unjson(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_unjson(v) for v in value]
    return {"inf": INF, "-inf": -INF, "nan": float("nan")}.get(value, value) if isinstance(value, str) else value


@pytest.fixture(scope="session")
def answer_key() -> dict:
    """Every tests/fixtures/*_answer_key.json merged: {"set1/day01": {...}, ...}. A new set only needs a new file."""
    key = {}
    for path in sorted((ROOT / "tests" / "fixtures").glob("*_answer_key.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        key.update({k: _unjson(v) for k, v in data.items() if not k.startswith("_")})
    return key


@pytest.fixture(scope="session")
def port():
    server = make_server(0)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield server.server_address[1]
    server.shutdown()
    server.server_close()


def _page_result(port: int, page: str, budget_ms: int) -> dict:
    if find_browser() is None:
        pytest.skip("no Edge or Chrome on this machine for the headless browser tests")
    dom = dump_dom(f"http://localhost:{port}/tests/browser/{page}", budget_ms=budget_ms, timeout=600)
    found = re.search(r'<pre id="result"[^>]*>(.*?)</pre>', dom, re.S)
    assert found, f"{page} produced no result"
    text = html.unescape(found.group(1))
    assert text.lstrip().startswith("{"), f"{page} did not finish: {text[:300]}"
    return _unjson(json.loads(text))


@pytest.fixture(scope="session")
def selftest(port) -> dict:
    """tests/browser/index.html: every level through the engine (answer key, remixes, plays, plots)."""
    return _page_result(port, "index.html", 120_000)


@pytest.fixture(scope="session")
def uitest(port) -> dict:
    """tests/browser/ui.html: the real app driven by clicks and typing."""
    return _page_result(port, "ui.html", 240_000)


@pytest.fixture(scope="session")
def selftest_level_examples(selftest) -> dict:
    """The app's values for the Day 9 bisector example (notes p.60-61)."""
    return selftest["examples"]["set1/day09 notes p.60-61"]
