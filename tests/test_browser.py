"""The app itself, in headless Edge: the engine self-test, the three-way answer check, and the UI test."""
from __future__ import annotations

import pytest

from reference import REFERENCE
from test_answer_key import close

pytestmark = pytest.mark.browser


def test_selftest_passes(selftest):
    assert selftest["ok"], "\n".join(selftest["failures"])


def test_selftest_covered_everything(selftest, answer_key):
    counts, levels = selftest["counts"], sum(1 for k in answer_key if "@" not in k)   # "@daily" keys are extra number sets of a level
    assert counts["levels"] == levels                      # every level in the library has a typed answer key
    assert counts["remixes"] == levels * 200
    assert counts["steps"] >= 5 * levels and counts["formulas"] >= 5 * levels and counts["draws"] > 40 * levels   # short levels (4 steps, 2 plots) draw about 30 times


def test_level_keys_are_the_pdf_answer_key(selftest, answer_key):
    """The key typed into each level file and the fixture typed from the PDF must be the same numbers."""
    assert selftest["keys"] == answer_key


def test_app_answers_match_the_independent_reference(selftest, answer_key):
    """Three-way: the app (JavaScript) against numpy/sympy, to a much tighter tolerance than the PDF's rounding."""
    wrong = {}
    for level, fn in REFERENCE.items():
        ref, app = fn(), selftest["answers"][level]
        for key in answer_key[level]:
            if not close(app[key], ref[key], rel=2e-3, floor=2e-4):
                wrong[f"{level}.{key}"] = (app[key], ref[key])
    assert not wrong, f"app vs reference: {wrong}"


def test_ui_passes(uitest):
    assert uitest["ok"], "\n".join(uitest["failures"])
    assert len(uitest["passed"]) >= 13
