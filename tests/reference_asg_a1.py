"""Assignment 1 (library/asg/a1a, a1bcd), recomputed by routes that do not follow the levels' solve().

a1a: the diagram's junction equations are solved in the Laplace domain with sympy (no block reduction), and the
state matrices come from sympy's linear_eq_to_matrix on the time-domain equations.
a1bcd: H(jw) straight from the expanded polynomials with numpy (no factor-by-factor table), the phase unwrapped along
a dense sweep from w = 1e-4; residues by sympy's residue(); y(t) by an RK4 simulation of the state model.
"""
from __future__ import annotations

import math

import numpy as np
import sympy as sp

A1, A2, A3 = 0.2, 1.0, 3.0
TT = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15]


def _H_symbolic():
    """H(s) from the diagram's junctions, solved as simultaneous equations: X1, X2, Y unknown."""
    s, E, X1, X2, Y, a1, a2, a3 = sp.symbols("s E X1 X2 Y a1 a2 a3")
    eqs = [
        sp.Eq(s * X1, E - a1 * (X1 + E) - a2 * X2),   # first integrator: e minus the lower junction's sum
        sp.Eq(s * X2, X1 + E),                        # second integrator: x1 plus the top wire
        sp.Eq(s * Y, X2 - a3 * Y),                    # third integrator
    ]
    sol = sp.solve(eqs, [X1, X2, Y], dict=True)[0]
    return sp.simplify(sol[Y] / E), (s, a1, a2, a3)


def a1a():
    H, (s, a1, a2, a3) = _H_symbolic()
    Hn = sp.simplify(H.subs({a1: sp.Rational(1, 5), a2: 1, a3: 3}))
    num, den = sp.fraction(sp.together(Hn))
    den_c = [float(c) for c in sp.Poly(sp.expand(den), s).all_coeffs()]
    lead = den_c[0]
    # the state model from the time-domain equations
    x1, x2, y, e = sp.symbols("x1 x2 y e")
    rhs = [e - a1 * (x1 + e) - a2 * x2, x1 + e, x2 - a3 * y]
    Am, Bm = sp.linear_eq_to_matrix([sp.expand(r) for r in rhs], [x1, x2, y])   # rhs = Am x - Bm  =>  B = -Bm (coefficient of e)
    sub = {a1: A1, a2: A2, a3: A3}
    Amat = [float(v) for v in Am.subs(sub)]
    Bvec = [float(sp.expand(v).coeff(e)) * -1 for v in Bm.subs(sub)]
    # the check: det(sI - A) is the denominator
    detp = sp.Poly(sp.expand((s * sp.eye(3) - Am.subs(sub)).det()), s).all_coeffs()
    assert np.allclose([float(c) for c in detp], [c / lead for c in den_c])
    return {
        "A": Amat, "B": Bvec, "Cm": [0.0, 0.0, 1.0],
        "den": [c / lead for c in den_c],
        "dc": float(Hn.subs(s, 0)),
    }


def _num_den():
    return np.array([1.0, 1.0]), np.polymul([1.0, A1, A2], [1.0, A3])


def _freq(w_targets):
    """|H(jw)| and the continuous phase (deg) at the targets, from a dense sweep starting where the phase is ~0."""
    num, den = _num_den()
    ws = np.unique(np.concatenate([np.logspace(-4, 2, 400001), np.asarray(w_targets, float)]))
    Hj = np.polyval(num, 1j * ws) / np.polyval(den, 1j * ws)
    ph = np.degrees(np.unwrap(np.angle(Hj)))
    out = {}
    for w in w_targets:
        k = int(np.where(ws == w)[0][0])
        out[w] = (abs(Hj[k]), ph[k])
    return out


def _simulate(t_points, dt=1e-3):
    """Unit step through the state model x' = Ax + Be, y = x3, by RK4."""
    A = np.array([[-A1, -A2, 0], [1, 0, 0], [0, 1, -A3]], float)
    B = np.array([1 - A1, 1, 0], float)
    f = lambda x: A @ x + B
    x, t, out, todo = np.zeros(3), 0.0, {}, sorted(t_points)
    for tp in todo:
        while t < tp - 1e-12:
            h = min(dt, tp - t)
            k1 = f(x); k2 = f(x + h / 2 * k1); k3 = f(x + h / 2 * k2); k4 = f(x + h * k3)
            x = x + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
            t += h
        out[tp] = x[2]
    return out


def a1bcd():
    num, den = _num_den()
    res = {"lowDb": 20 * math.log10(abs(np.polyval(num, 0) / np.polyval(den, 0))), "hiSl": -40.0}
    # high-frequency slope from the sweep itself: dB change over the last decade
    hi = _freq([100.0, 1000.0])
    res["hiSl"] = 20 * math.log10(hi[1000.0][0] / hi[100.0][0])
    # wn and zeta from the quadratic's roots (numerically), not from coefficient matching
    q = np.roots([1.0, A1, A2])
    res["wn"] = float(abs(q[0]))
    res["zeta"] = float(-q[0].real / abs(q[0]))
    fr = _freq([1.0, 0.8, 1.2, 2.0, 0.4, 5.0])
    for w, k in [(1.0, "10"), (0.8, "08"), (1.2, "12"), (2.0, "20")]:
        m, ph = fr[w]
        res[f"m{k}"], res[f"db{k}"], res[f"ph{k}"] = m, 20 * math.log10(m), ph
    for w, k in [(0.4, "04"), (5.0, "5")]:
        m, ph = fr[w]
        res[f"db{k}"], res[f"ph{k}"] = 20 * math.log10(m), ph
    res["ssAmp"], res["ssPh"] = fr[1.0]
    # (d) residues of Y = H/s by sympy, exactly
    s = sp.symbols("s")
    a1, a2, a3 = sp.Rational(1, 5), sp.Integer(1), sp.Integer(3)
    Y = (s + 1) / (s * (s**2 + a1 * s + a2) * (s + a3))
    p = complex(sp.N(sp.solve(s**2 + a1 * s + a2, s)[1]))
    if p.imag < 0:
        p = p.conjugate()
    psym = -a1 / 2 + sp.I * sp.sqrt(a2 - a1**2 / 4)
    B = complex(sp.N(sp.residue(Y, s, psym)))
    res.update({
        "pRe": p.real, "pIm": p.imag,
        "rA": float(sp.residue(Y, s, 0)), "rC": float(sp.residue(Y, s, -a3)),
        "Bmag": abs(B), "Bang": math.degrees(math.atan2(B.imag, B.real)), "amp2": 2 * abs(B),
    })
    tails = [-1, 0, p.conjugate(), -3]
    res["L"] = [abs(p - t) for t in tails]
    res["Ang"] = [math.degrees(math.atan2((p - t).imag, (p - t).real)) for t in tails]
    sim = _simulate([1e-9] + TT)
    res["y0"] = sim[1e-9]
    res["ytab"] = [sim[t] for t in TT]
    return res


REFERENCE = {"asg/a1a": a1a, "asg/a1bcd": a1bcd}
