"""Every answer of problem set 1, recomputed from scratch with numpy and sympy.

Nothing here shares code with the app (playground/core is JavaScript). Where the app uses a formula, this file
uses a brute-force route to the same number on purpose: root finding instead of Routh, a simulated step response
instead of the overshoot formula, a dense frequency sweep instead of bisection. The tests then demand that the
PDF's answer key, the app and this file all agree.
"""
from __future__ import annotations

import math

import numpy as np
import sympy as sp

INF = float("inf")


def _bisect(f, lo: float, hi: float, n: int = 200) -> float:
    """Root of f between lo and hi, where f(lo) and f(hi) differ in sign."""
    flo = f(lo)
    for _ in range(n):
        mid = 0.5 * (lo + hi)
        if (f(mid) > 0) == (flo > 0):
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def _step_response(num, den, t_end: float, n: int = 40000):
    """Unit step response by RK4 on the controllable canonical form (strictly proper num/den)."""
    den = np.asarray(den, float)
    a = den / den[0]
    order = len(a) - 1
    b = np.zeros(order)
    num = np.asarray(num, float) / den[0]
    b[order - len(num):] = num
    A = np.zeros((order, order))
    A[:-1, 1:] = np.eye(order - 1)
    A[-1, :] = -a[:0:-1]
    c = b[::-1]
    B = np.zeros(order)
    B[-1] = 1.0
    x = np.zeros(order)
    dt = t_end / n
    t = np.linspace(0.0, t_end, n + 1)
    y = np.zeros(n + 1)
    f = lambda v: A @ v + B  # noqa: E731
    for i in range(n):
        y[i] = c @ x
        k1 = f(x)
        k2 = f(x + dt / 2 * k1)
        k3 = f(x + dt / 2 * k2)
        k4 = f(x + dt * k3)
        x = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    y[n] = c @ x
    return t, y


def day01():
    g, a, h = 10, 1, 2
    den = np.polyadd(np.polymul([1, a], [1, h]), [g])            # (s+a)(s+h) + g
    pole = max(np.roots(den), key=lambda r: r.imag)
    return {"inner": h, "den": list(den), "re": pole.real, "im": pole.imag, "dc": g / den[-1]}


def day02():
    A = np.array([[0.0, 1.0], [-6.0, -5.0]])
    B = np.array([0.0, 6.0])
    C = np.array([1.0, 0.0])
    eig = sorted(np.linalg.eigvals(A).real, reverse=True)       # slow pole first
    den = np.poly(A)                                           # characteristic polynomial of A
    s = sp.symbols("s")
    Y = sp.Rational(6) / (s * (s + 2) * (s + 3))
    parts = sp.apart(Y, s)
    res = {sp.denom(term).subs(s, 0): sp.numer(term) / sp.LC(sp.denom(term), s) for term in parts.args}
    return {
        "A": list(A.flatten()), "B": list(B), "Cm": list(C), "den": list(den), "p1": eig[0], "p2": eig[1],
        "rA": float(res[0]), "rB": float(res[2]), "rC": float(res[3]),
    }


def day03():
    K, a, amp_in, w = 16, 4, 2, 4
    den = [1, a, K]
    pole = max(np.roots(den), key=lambda r: r.imag)
    wn, zeta = abs(pole), -pole.real / abs(pole)
    t, y = _step_response([K], den, 6.0)
    peak = int(np.argmax(y))
    T = K / (K - w * w + 1j * a * w)
    return {
        "den": den, "zeta": zeta, "wn": wn, "re": pole.real, "im": pole.imag,
        "Mp": 100 * (y[peak] - 1), "tp": t[peak], "ts": 4 / (zeta * wn),
        "amp": 1 / math.sqrt(1 - zeta**2), "theta": math.degrees(math.acos(zeta)),
        "outAmp": amp_in * abs(T), "outPh": math.degrees(np.angle(T)),
    }


def day04_symbolic():
    """Omega_out / V_in from the physics, to compare with the PDF's transfer function."""
    s, La, R, Kb, Kt, N, J, b = sp.symbols("s L_a R K_b K_t N J b", positive=True)
    I, Om, V = sp.symbols("I Omega V")
    kvl = sp.Eq(La * s * I, V - R * I - Kb * (Om / N))          # back-emf is Kb * omega_m, omega_m = omega_out / N
    torque = sp.Eq(J * s * Om + b * Om, (Kt * I) / N)           # load torque is Tm / N, Tm = Kt * i
    sol = sp.solve([kvl, torque], [I, Om], dict=True)[0]
    got = sp.simplify(sol[Om] / V)
    pdf = Kt * N / (N**2 * (J * s + b) * (La * s + R) + Kt * Kb)
    return got, pdf


def day04():
    R, La, Kt, Kb, J, b, N, V = 2, 0.5, 1, 1, 0.2, 0.2, 0.5, 10
    d = [N * N * J * La, N * N * (J * R + b * La), N * N * b * R + Kt * Kb]
    _, y = _step_response([Kt * N * V], d, 6.0, 20000)
    return {"a1": d[1] / d[0], "a0": d[2] / d[0], "wss": y[-1]}


def day05():
    s = sp.symbols("s")
    G = 20 * (s + 2) / (s * (s + 4) * (s + 5))
    lim = lambda e: sp.limit(e, s, 0, "+")  # noqa: E731
    Kp, Kv, Ka = lim(G), lim(s * G), lim(s**2 * G)
    E = 1 / (1 + G)
    ki = sp.symbols("k_i")
    Gb = 5 / (s * (sp.Rational(1, 2) * s + 1))
    Tb = (ki * s + 1) * Gb / (1 + Gb)
    ess_b = sp.limit(s * (1 - Tb) / s**2, s, 0, "+")           # ramp of slope 1
    num = lambda v: INF if v == sp.oo else float(v)  # noqa: E731
    return {
        "type": 1 if Kp == sp.oo and Kv.is_finite else -1, "Kp": num(Kp), "Kv": num(Kv), "Ka": num(Ka),
        "essStep": num(lim(s * E / s)), "essRamp": num(lim(s * E * 3 / s**2)), "essPara": num(lim(s * E / s**3)),
        "ki": float(sp.solve(ess_b, ki)[0]),
    }


def _limit_gain(den, num, hi: float) -> float:
    """Largest K (below hi) for which den + K num has all roots in the left half plane."""
    worst = lambda K: max(np.roots(np.polyadd(den, np.multiply(K, num))).real)  # noqa: E731
    return _bisect(worst, 1e-6, hi)


def _crossing_w(den, num, K: float) -> float:
    """Frequency of the pole that sits on the jw axis at gain K (the one with the largest real part)."""
    r = np.roots(np.polyadd(den, np.multiply(K, num)))
    return abs(max(r, key=lambda z: z.real).imag)


def day06():
    den_a = np.polymul(np.polymul([1, 0], [1, 3]), [1, 5])
    Ka = _limit_gain(den_a, [1], 1e4)
    w = _crossing_w(den_a, [1], Ka)
    den_b = np.polymul([1, 2], [1, 4, 13])
    Kb = _limit_gain(den_b, [1, -1], 1e3)
    return {"Kmax": Ka, "w": w, "KmaxB": Kb}


def day07():
    poles = np.array([0, -2, -2 + 2j, -2 - 2j])
    den = np.real(np.poly(poles))
    grid = np.linspace(-2, 0, 2_000_001)
    K_on_axis = -np.polyval(den, grid)                         # K = -D(s) on the real-axis segment
    i = int(np.argmax(K_on_axis))
    r = np.roots(np.polyadd(den, [1e-6]))                      # a tiny gain: where does the upper pole go?
    moved = min(r, key=lambda z: abs(z - (-2 + 2j)))
    Kc = _limit_gain(den, [1], 1e4)
    wc = _crossing_w(den, [1], Kc)
    return {
        "sigma": float(np.mean(poles).real), "ang1": 180 / 4, "ang2": 3 * 180 / 4, "sb": grid[i], "Kb": K_on_axis[i],
        "dep": math.degrees(np.angle(moved - (-2 + 2j))), "wc": wc, "Kc": Kc,
    }


def day08():
    den = np.polymul(np.polymul([1, 0], [1, 3]), [1, 6])
    cl = lambda K: np.roots(np.polyadd(den, [K]))  # noqa: E731

    def zeta_minus_half(K):
        z = max(cl(K), key=lambda r: r.imag)
        return -z.real / abs(z) - 0.5

    K = _bisect(zeta_minus_half, 11, 160)                      # complex above the breakaway, stable below 162
    r = cl(K)
    top = max(r, key=lambda z: z.imag)
    third = min(r, key=lambda z: z.real)
    Kc = _limit_gain(den, [1], 1e4)
    wc = _crossing_w(den, [1], Kc)
    return {"s1re": top.real, "s1im": top.imag, "K": K, "third": third.real, "Kc": Kc, "wc": wc}


def day09():
    zeta, wn, z = 0.5, 4.0, 3.0
    # s(s+2)(s+p) + 4 Kc (s+z) must equal (s^2 + 2 zeta wn s + wn^2)(s + c). Match coefficients: linear in p, Kc, c.
    M = np.array([[1.0, 0.0, -1.0], [2.0, 4.0, -2 * zeta * wn], [0.0, 4 * z, -wn * wn]])
    rhs = np.array([2 * zeta * wn - 2.0, wn * wn, 0.0])
    p, Kc, c = np.linalg.solve(M, rhs)
    s1 = complex(-zeta * wn, wn * math.sqrt(1 - zeta**2))
    angle_G = -math.degrees(np.angle(s1)) - math.degrees(np.angle(s1 + 2))
    return {
        "s1re": s1.real, "s1im": s1.imag, "phi": -angle_G - 180, "pp": p, "Kc": Kc, "third": -c,
        "KvNew": Kc * z * 4 / (p * 2), "KvOld": 4 / 2,
    }


def _margins(G, w):
    """Gain crossover, phase margin, phase crossover, gain margin from a dense sweep of G(jw)."""
    resp = G(1j * w)
    mag_db = 20 * np.log10(np.abs(resp))
    phase = np.degrees(np.unwrap(np.angle(resp)))
    i = int(np.argmax(mag_db < 0))
    wgc = np.interp(0, [mag_db[i], mag_db[i - 1]], [w[i], w[i - 1]])
    j = int(np.argmax(phase < -180))
    wpc = np.interp(-180, [phase[j], phase[j - 1]], [w[j], w[j - 1]])
    return wgc, 180 + np.interp(wgc, w, phase), wpc, -np.interp(wpc, w, mag_db), phase


def day10():
    K = 2 * 1 * 4                                              # Kv = K / (p1 p2) = 2
    G = lambda s: K / (s * (s + 1) * (s + 4))  # noqa: E731
    w = np.logspace(-3, 2, 2_000_001)
    wgc, pm, wpc, gm, phase = _margins(G, w)
    target = -180 + 45 + 5
    k = int(np.argmax(phase < target))
    w_new = np.interp(target, [phase[k], phase[k - 1]], [w[k], w[k - 1]])
    beta = abs(G(1j * w_new))
    z = w_new / 10
    p = z / beta
    Gc = lambda s: (s / z + 1) / (s / p + 1) * G(s)  # noqa: E731
    _, pm_c, _, gm_c, _ = _margins(Gc, w)
    return {
        "K": K, "wgc": wgc, "pm": pm, "wpc": wpc, "gm": gm, "wNew": w_new, "beta": beta,
        "betaDb": 20 * math.log10(beta), "z": z, "pl": p, "pmC": pm_c, "gmC": gm_c,
    }


REFERENCE = {
    "set1/day01": day01, "set1/day02": day02, "set1/day03": day03, "set1/day04": day04, "set1/day05": day05,
    "set1/day06": day06, "set1/day07": day07, "set1/day08": day08, "set1/day09": day09, "set1/day10": day10,
}


def bisector_example():
    """Notes p.59-61: lead by the bisector method for 4/(s(s+2)), zeta 0.5, wn 4. Computed by intersecting lines, in numpy."""
    s1 = np.array([-2.0, 2.0 * math.sqrt(3)])
    phi = math.degrees(np.angle(complex(*s1))) + math.degrees(np.angle(complex(*s1) + 2)) - 180     # angle deficiency
    to_origin = -s1 / np.linalg.norm(s1)
    left = np.array([-1.0, 0.0])
    bis = (to_origin + left) / np.linalg.norm(to_origin + left)                                     # unit bisector
    def rotate(u, deg):
        c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        return np.array([c * u[0] - s * u[1], s * u[0] + c * u[1]])
    def on_axis(u):                                                                                  # where s1 + t u meets Im = 0
        return s1[0] + (-s1[1] / u[1]) * u[0]
    z = -on_axis(rotate(bis, +phi / 2))       # rotate toward the origin line
    p = -on_axis(rotate(bis, -phi / 2))
    s = complex(*s1)
    K = abs(s) * abs(s + 2) * abs(s + p) / (4 * abs(s + z))
    return {"phi": phi, "z": z, "pp": p, "Kc": K}


# ELEC 4503 lives in its own module; one table for the tests.
from reference_elec import REFERENCE as _ELEC  # noqa: E402

REFERENCE.update(_ELEC)

# The assignments set (library/asg) is split over tests/reference_asg_*.py, one module per group of levels.
import importlib  # noqa: E402
from pathlib import Path as _Path  # noqa: E402

for _mod in sorted(_Path(__file__).parent.glob("reference_asg_*.py")):
    REFERENCE.update(importlib.import_module(_mod.stem).REFERENCE)
