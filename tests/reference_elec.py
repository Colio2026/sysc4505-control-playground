"""ELEC 4503 answers recomputed with numpy, independently of the app's JavaScript (playground/core/rf.js).

Where a closed form exists the route is changed on purpose: cutoffs are found as the frequency where beta vanishes,
the group velocity by differentiating omega(beta) numerically, the attenuator length by root-finding on the decayed
field. c = 3e8 as on the formula sheet.
"""
from __future__ import annotations

import math

import numpy as np

C0 = 3e8
MU0 = 4e-7 * math.pi
GHZ = 1e9


def _bisect(f, lo, hi, n=200):
    flo = f(lo)
    for _ in range(n):
        mid = 0.5 * (lo + hi)
        if (f(mid) > 0) == (flo > 0):
            lo, flo = mid, f(mid)
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _beta2(f, a, b=None, m=1, n=0, er=1.0):
    """beta squared of the mn mode; negative below cutoff."""
    k = 2 * math.pi * f * math.sqrt(er) / C0
    kc2 = (m * math.pi / a) ** 2 + ((n * math.pi / b) ** 2 if n else 0.0)
    return k * k - kc2


def _cutoff(a, b, m, n, er=1.0):
    """The frequency where beta of the mn mode crosses zero, by bisection."""
    return _bisect(lambda f: _beta2(f, a, b, m, n, er), 1e6, 1e13)


def _modes(a, b, fmax):
    """(name, fc) for every TE and TM mode below fmax."""
    out = []
    for m in range(0, 7):
        for n in range(0, 7):
            if m == n == 0:
                continue
            fc = _cutoff(a, b, m, n)
            if fc < fmax:
                out.append(fc)
                if m and n:
                    out.append(fc)          # the TM mode with the same indices
    return sorted(out)


def _te10(f, a, er=1.0):
    beta = math.sqrt(_beta2(f, a, None, 1, 0, er))
    w = 2 * math.pi * f
    # group velocity d(omega)/d(beta), numerically
    h = f * 1e-6
    b2 = math.sqrt(_beta2(f + h, a, None, 1, 0, er))
    vg = (2 * math.pi * h) / (b2 - beta)
    return beta, w / beta, vg, w * MU0 / beta


def p1_2(a=22.86e-3, b=10.16e-3, fmax=20e9, fA=15e9, fB=17e9):
    modes = _modes(a, b, fmax)
    fc = lambda m, n: _cutoff(a, b, m, n) / GHZ  # noqa: E731
    out = {
        "fc10": fc(1, 0), "fc20": fc(2, 0), "fc01": fc(0, 1), "fc11": fc(1, 1), "fc30": fc(3, 0), "fc21": fc(2, 1),
        "bandLo": fc(1, 0), "bandHi": min(fc(2, 0), fc(0, 1)),
        "nA": sum(1 for x in modes if x < fA),
    }
    if fB:
        out["nB"] = sum(1 for x in modes if x < fB)
    return out


def p1_1(f=12e9, m=0.2):
    fc10 = f / (1 + m)
    fnext = f / (1 - m)
    a = _bisect(lambda a: _cutoff(a, 1.0, 1, 0) - fc10, 1e-4, 1.0)
    b = _bisect(lambda b: _cutoff(1.0, b, 0, 1) - fnext, 1e-4, 1.0)
    return {
        "fc10": fc10 / GHZ, "a": a * 100, "fnext": fnext / GHZ, "b": b * 100,
        "fc20": _cutoff(a, b, 2, 0) / GHZ, "fc11": _cutoff(a, b, 1, 1) / GHZ,
    }


def p1_3(a=22.86e-3, b=10.16e-3, f=10e9):
    beta, vp, vg, Z = _te10(f, a)
    return {
        "fc10": _cutoff(a, b, 1, 0) / GHZ, "fc20": _cutoff(a, b, 2, 0) / GHZ, "fc01": _cutoff(a, b, 0, 1) / GHZ,
        "beta": beta, "lg": 2 * math.pi / beta * 100, "vp": vp / 1e8, "vg": vg / 1e8, "Z": Z,
    }


def p1_4(a=2.286e-2, an=1.143e-2, f=10e9, att=80):
    alpha = math.sqrt(-_beta2(f, an))
    db_per_m = 20 * math.log10(math.e) * alpha
    # length where the field has fallen by `att` dB, by root-finding on 20 log10(e^(-alpha l))
    length = _bisect(lambda l: 20 * math.log10(math.exp(-alpha * l)) + att, 0.0, 0.5)   # 0.5 m: no underflow
    return {"fcW": _cutoff(a, 1.0, 1, 0) / GHZ, "fcN": _cutoff(an, 1.0, 1, 0) / GHZ, "alpha": alpha, "dBcm": db_per_m / 100, "len": length * 100}


def p1_5(a=22.86e-3, b=10.16e-3, er=2.1, f=6e9):
    beta, vp, _, Z = _te10(f, a, er)
    return {"fc10": _cutoff(a, b, 1, 0, er) / GHZ, "fc20": _cutoff(a, b, 2, 0, er) / GHZ, "beta": beta, "vp": vp / 1e8, "lg": 2 * math.pi / beta * 100, "Z": Z}


REFERENCE = {
    "elec4503/p1_2": p1_2,
    "elec4503/p1_2@daily": lambda: p1_2(fmax=17e9, fB=None),
    "elec4503/p1_1": p1_1,
    "elec4503/p1_1@daily": lambda: p1_1(9e9, 0.15),
    "elec4503/p1_3": p1_3,
    "elec4503/p1_3@daily": lambda: p1_3(15.80e-3, 7.90e-3, 15e9),
    "elec4503/p1_4": p1_4,
    "elec4503/p1_4@daily": lambda: p1_4(2.0e-2, 1.0e-2, 12e9, 60),
    "elec4503/p1_5": p1_5,
}

# keep numpy imported for the later chapters (arrays, sweeps)
_ = np
