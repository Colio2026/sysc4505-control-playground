"""The PDF's answer key against an independent numpy/sympy recomputation (tests/reference.py)."""
from __future__ import annotations

import math

import pytest
import sympy as sp

from reference import REFERENCE, day04_symbolic

LEVELS = sorted(REFERENCE)


def close(got, want, rel=0.006, floor=5e-4) -> bool:
    """The PDF rounds to 3 or 4 figures."""
    if isinstance(want, list):
        return isinstance(got, list) and len(got) == len(want) and all(close(g, w, rel, floor) for g, w in zip(got, want))
    if math.isinf(want):
        return got == want
    return abs(got - want) <= max(floor, rel * abs(want))


@pytest.mark.parametrize("level", LEVELS)
def test_reference_matches_the_pdf_answer_key(level, answer_key):
    got, want = REFERENCE[level](), answer_key[level]
    assert set(want) <= set(got), f"reference is missing {set(want) - set(got)}"
    wrong = {k: (got[k], want[k]) for k in want if not close(got[k], want[k])}
    assert not wrong, f"{level}: recomputed vs PDF: {wrong}"


def test_every_level_has_a_reference(answer_key):
    assert set(answer_key) == set(REFERENCE)


def test_dc_motor_transfer_function_follows_from_the_physics():
    got, pdf = day04_symbolic()
    assert sp.simplify(got - pdf) == 0


def test_dc_motor_differential_equation_matches_the_transfer_function():
    s, La, R, Kb, Kt, N, J, b = sp.symbols("s L_a R K_b K_t N J b", positive=True)
    ode = N**2 * J * La * s**2 + N**2 * (J * R + b * La) * s + (N**2 * b * R + Kt * Kb)     # the PDF's left-hand side
    assert sp.expand(ode - (N**2 * (J * s + b) * (La * s + R) + Kt * Kb)) == 0


def test_bisector_method_reproduces_the_notes_example():
    """Prof. Schwartz's worked example (notes p.60-61): zero -2.9, pole -5.5, K = 4.7, read off his drawing."""
    from reference import bisector_example
    got = bisector_example()
    assert close(got["phi"], 30, rel=1e-6)
    assert close(got["z"], 2.9, rel=0.02) and close(got["pp"], 5.5, rel=0.02) and close(got["Kc"], 4.7, rel=0.02), got


@pytest.mark.browser
def test_app_bisector_matches_numpy(selftest_level_examples):
    """The app's own bisector geometry (checked against the notes in the browser self-test) agrees with numpy here."""
    from reference import bisector_example
    ref = bisector_example()
    for key in ("z", "pp", "Kc"):
        assert close(selftest_level_examples[key], ref[key], rel=2e-3, floor=2e-4), (key, selftest_level_examples[key], ref[key])
