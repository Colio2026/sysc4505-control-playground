"""Independent recomputation of the lead / lead-lag levels of the assignments set (asg/a5q4, asg/a4q2, asg/a4q3).

Different routes from the levels' solve(): the bisector by rotating unit vectors, gains by evaluating the loop at s1
as a complex number, Kv by a sympy limit, design parameters by matching polynomial coefficients, and the other
closed-loop poles by numerical root finding of the full characteristic polynomial.
"""
from __future__ import annotations

import math

import numpy as np
import sympy as sp


def _rotate(u, deg):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    return np.array([c * u[0] - s * u[1], s * u[0] + c * u[1]])


def _bisector_pair(s1: complex, phi: float):
    """Prof. Schwartz's bisector method (notes p.59): returns (z, p), the lead zero and pole as positive numbers."""
    v = np.array([s1.real, s1.imag])
    to_origin = -v / np.linalg.norm(v)
    left = np.array([-1.0, 0.0])
    bis = (to_origin + left) / np.linalg.norm(to_origin + left)

    def on_axis(u):
        return v[0] + (-v[1] / u[1]) * u[0]

    return -on_axis(_rotate(bis, +phi / 2)), -on_axis(_rotate(bis, -phi / 2))


def _deg(z: complex) -> float:
    return math.degrees(np.angle(z))


def a5q4():
    K, Kv_spec = 10.0, 80.0
    s1 = complex(-2.0, 2.0 * math.sqrt(3.0))
    G = lambda s: K / (s * (s + 2) * (s + 8))  # noqa: E731
    wn = abs(s1)
    zeta = -s1.real / wn
    s = sp.symbols("s")
    Gs = K / (s * (s + 2) * (s + 8))
    kv_old = float(sp.limit(s * Gs, s, 0))
    ang_G = _deg(G(s1))                                     # principal value: -240 shows as +120
    ang_G = ang_G - 360 if ang_G > 0 else ang_G
    phi = -180 - ang_G
    z, p = _bisector_pair(s1, phi)
    lead = lambda x: (x + z) / (x + p)  # noqa: E731
    Kc = 1 / abs(lead(s1) * G(s1))
    T1, gam = 1 / z, p / z
    # Lead alone: closed-loop poles of s(s+2)(s+8)(s+p) + K Kc (s+z); the third is the real root away from -2.
    den = np.polyadd(np.poly([0, -2, -8, -p]), K * Kc * np.poly([-z]))
    real = [r.real for r in np.roots(den) if abs(r.imag) < 1e-6 and abs(r.real + 2) > 1e-3]
    third = min(real)
    kv_lead = float(sp.limit(s * Kc * (s + z) / (s + p) * Gs, s, 0))
    beta = Kv_spec / kv_lead
    zl = 2.0 / 20                                            # lag zero at |Re s1| / 20
    pl = zl / beta
    lag_ang = _deg((s1 + zl) / (s1 + pl))
    return {
        "wn": wn, "zeta": zeta, "KvOld": kv_old, "angG": ang_G, "phi": phi, "z": z, "pp": p, "T1": T1, "gam": gam,
        "Kc": Kc, "third": third, "KvLead": kv_lead, "beta": beta, "T2": 1 / zl, "pl": pl, "lagAng": lag_ang,
    }


def a4q2():
    zeta, wn = 0.5, 3.0
    s1 = complex(-zeta * wn, wn * math.sqrt(1 - zeta**2))
    ang_G = _deg(10 / (s1 * (s1 + 1)))
    ang_G = ang_G - 360 if ang_G > 0 else ang_G
    # Zero on the plant pole (T1 = 1). The closed loop s(s+1)(T2 s+1) + 10 K (s+1) must be T2 (s+1)(s^2 + 3 s + 9).
    s, K, T2 = sp.symbols("s K T2")
    lhs = sp.expand(s * (s + 1) * (T2 * s + 1) + 10 * K * (s + 1))
    rhs = sp.expand(T2 * (s + 1) * (s**2 + 2 * zeta * wn * s + wn**2))
    sol = sp.solve(sp.Poly(lhs - rhs, s).coeffs(), [K, T2], dict=True)[0]
    k, t2 = float(sol[K]), float(sol[T2])
    pp = 1 / t2
    return {
        "s1re": s1.real, "s1im": s1.imag, "angG": ang_G, "phi": -180 - ang_G, "T1": 1.0, "thp": _deg(s1 + pp),
        "pp": pp, "T2": t2, "K": k, "a1": 1 / t2, "a0": k * 1.0 * 10 / t2,
    }


def a4q3():
    zeta, wn = 0.5, 0.2
    s1 = complex(-zeta * wn, wn * math.sqrt(1 - zeta**2))
    GH = lambda x: 1 / x**2 * 1 / (x + 1)  # noqa: E731
    ang = _deg(GH(s1))
    while ang > -180:
        ang -= 360
    ang_GH = ang if ang > -360 else ang + 360
    phi = -180 - ang_GH
    z, p = _bisector_pair(s1, phi)
    Kc = 1 / abs((s1 + z) / (s1 + p) * GH(s1))
    char = np.polyadd(np.poly([0, 0, -1, -p]), Kc * np.poly([-z]))
    rts = np.roots(char)
    real = sorted((r.real for r in rts if abs(r.imag) < 1e-7), reverse=True)
    assert min(abs(r - s1) for r in rts) < 1e-6, "s1 is not a closed-loop pole"
    return {"s1re": s1.real, "s1im": s1.imag, "angGH": ang_GH, "phi": phi, "z": z, "pp": p, "Kc": Kc, "s3": real[0], "s4": real[1]}


REFERENCE = {"asg/a5q4": a5q4, "asg/a4q2": a4q2, "asg/a4q3": a4q3}
