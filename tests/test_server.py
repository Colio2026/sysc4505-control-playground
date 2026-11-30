"""The local server: right content types for ES modules, and nothing served outside the app's folders."""
from __future__ import annotations

import json
import urllib.error
import urllib.request

import pytest


def get(port: int, path: str):
    # 127.0.0.1, not localhost: Windows tries IPv6 first and waits two seconds per request before falling back.
    return urllib.request.urlopen(f"http://127.0.0.1:{port}{path}", timeout=10)


def test_root_redirects_to_the_app(port):
    with get(port, "/") as r:
        assert r.url.endswith("/playground/")
        assert b"SYSC 4505" in r.read()


@pytest.mark.parametrize("path", ["/playground/ui/app.js", "/library/set1/day05_steady_state_error/level.js", "/playground/vendor/tex-svg-full.js"])
def test_modules_are_served_as_javascript(port, path):
    with get(port, path) as r:
        assert r.headers.get_content_type() == "text/javascript"       # browsers refuse ES modules served as text/plain
        assert r.headers["Cache-Control"] == "no-store"
        assert len(r.read()) > 200


def test_library_index_lists_every_level_folder(port):
    with get(port, "/library/index.json") as r:
        sets = json.load(r)["sets"]
    for set_id in sets:
        with get(port, f"/library/{set_id}/set.json") as r:
            levels = json.load(r)["levels"]
        if all("day" in lv for lv in levels):          # daily sets are in day order; numbered sets order by difficulty
            assert [lv["day"] for lv in levels] == sorted(lv["day"] for lv in levels)
        else:
            assert all(lv.get("label") for lv in levels), f"{set_id}: every level needs a day or a label"
        for lv in levels:
            with get(port, f"/library/{set_id}/{lv['dir']}/level.js") as r:
                assert r.status == 200


@pytest.mark.parametrize("path", ["/main.py", "/Finals_Daily_Problems.pdf", "/.git/config", "/tools/headless.py", "/../app.py"])
def test_files_outside_the_app_are_not_served(port, path):
    with pytest.raises(urllib.error.HTTPError) as err:
        get(port, path)
    assert err.value.code == 404
