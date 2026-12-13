"""Assignment 3, Q3 to Q6 (library/asg/a3q3 ... a3q6), recomputed with numpy by routes the app does not take.

No professor's solutions are available for these; the keys were worked by hand (Routh, the root-locus rules) and are checked
here against brute force: the closed-loop roots swept over K instead of the Routh array, the peak of K = -D(s) on a dense grid
instead of dK/ds = 0, a tiny-gain perturbation instead of the departure-angle formula, and a dense walk along the zeta line
(or along K) instead of the angle condition.
"""
from __future__ import annotations

import math

import numpy as np


def _bisect(f, lo: float, hi: float, n: int = 200) -> float:
    flo = f(lo)
    for _ in range(n):
        mid = 0.5 * (lo + hi)
        if (f(mid) > 0) == (flo > 0):
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _worst(den, num, K: float) -> float:
    """Largest real part of the closed-loop poles, the roots of den + K num."""
    return max(np.roots(np.polyadd(den, np.multiply(K, num))).real)


def _limit_gain(den, num, hi: float) -> float:
    """First K at which a closed-loop pole reaches the jw axis (found by sweeping K, then bisecting)."""
    Ks = np.linspace(1e-6, hi, 20001)
    i = next(j for j, K in enumerate(Ks) if _worst(den, num, K) >= 0)
    return _bisect(lambda K: _worst(den, num, K), Ks[i - 1], Ks[i])


def _crossing(den, num, K: float):
    """The closed-loop poles at gain K, the one on the jw axis first."""
    r = np.roots(np.polyadd(den, np.multiply(K, num)))
    return sorted(r, key=lambda z: -z.real)


def a3q3():
    den = np.polymul(np.polymul([1, 0], [1, 1]), [1, 2])
    K = _limit_gain(den, [1], 50)
    r = _crossing(den, [1], K)
    on_axis = [z for z in r if abs(z.real) < 1e-6]
    third = [z for z in r if abs(z.imag) < 1e-9 and z.real < -1e-6]
    return {"Kmax": K, "w": abs(on_axis[0].imag), "third": third[0].real}


def a3q4():
    den = np.polymul([1, 1], [1, 6, 25])
    num = [1, -2]
    K = _limit_gain(den, num, 100)
    # The s^1 entry of the Routh array is linear in K: fit it from two gains, b1(K) = a1 a2(K) - a0 a3(K) over a1.
    b1 = lambda K: (lambda c: (c[1] * c[2] - c[0] * c[3]) / c[1])(np.polyadd(den, np.multiply(K, num)))  # noqa: E731
    c2 = np.polyadd(den, num)[1]
    rc, rk = b1(0) * c2, (b1(1) - b1(0)) * c2
    # The pole that leaves is real, through s = 0 (not a jw pair).
    assert min(abs(z) for z in _crossing(den, num, K)) < 1e-6
    return {"c2": den[1], "c1": den[2], "c0": den[3], "rc": rc, "rk": rk, "KmaxB": K}


def a3q5():
    q = np.roots([1, 0.6, 10])
    top = q[np.argmax(q.imag)]
    poles = np.array([0, -0.5, top, np.conj(top)])
    den = np.real(np.poly(poles))
    grid = np.linspace(-0.5, 0, 2_000_001)
    K_on_axis = -np.polyval(den, grid)                         # K = -D(s) on the real-axis segment
    i = int(np.argmax(K_on_axis))
    r = np.roots(np.polyadd(den, [1e-7]))                      # a tiny gain: which way does the upper pole move?
    moved = min(r, key=lambda z: abs(z - top))
    Kc = _limit_gain(den, [1], 100)
    wc = abs(_crossing(den, [1], Kc)[0].imag)
    b1 = (den[1] * den[2] - den[3]) / den[1]
    return {
        "sigma": float(np.mean(poles).real), "ang1": 180 / 4, "ang2": 3 * 180 / 4, "sb": grid[i], "Kb": K_on_axis[i],
        "dep": math.degrees(np.angle(moved - top)), "b1": b1, "Kc": Kc, "wc": wc,
    }


def a3q6():
    den = np.polymul([1, 0], [1, 4, 11])
    num = [1, 9]
    q = np.roots([1, 4, 11])
    top = q[np.argmax(q.imag)]
    poles, zeros = np.array([0, top, np.conj(top)]), np.array([-9.0])
    r = np.roots(np.polyadd(den, np.multiply(1e-7, num)))
    moved = min(r, key=lambda z: abs(z - top))
    Kc = _limit_gain(den, num, 100)
    wc = abs(_crossing(den, num, Kc)[0].imag)

    # zeta = 0.5 by walking K: the damping of the complex pair falls as K grows; bisect for 0.5.
    def zeta_minus(K):
        z = max(np.roots(np.polyadd(den, np.multiply(K, num))), key=lambda s: s.imag)
        return -z.real / abs(z) - 0.5

    K = _bisect(zeta_minus, 1e-4, Kc * 0.99)
    cl = np.roots(np.polyadd(den, np.multiply(K, num)))
    s1 = max(cl, key=lambda s: s.imag)
    third = min(cl, key=lambda s: abs(s.imag)).real
    return {
        "sigma": (poles.real.sum() - zeros.sum()) / 2, "dep": math.degrees(np.angle(moved - top)), "Kc": Kc, "wc": wc,
        "s1re": s1.real, "s1im": s1.imag, "K": K, "third": third,
    }


REFERENCE = {"asg/a3q3": a3q3, "asg/a3q4": a3q4, "asg/a3q5": a3q5, "asg/a3q6": a3q6}

if __name__ == "__main__":
    for k, f in REFERENCE.items():
        print(k, f())
