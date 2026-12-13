"""Assignments set, PID and error levels (asg/a4q1, asg/a3q1, asg/a3q2), recomputed without the app's formulas.

The app matches coefficients by hand formulas and takes limits in closed form. Here sympy solves the coefficient
equations as a linear system, the closed-loop poles come from numpy root finding, and every steady-state value is
read off a simulated time response (the disturbance step, the ramp) at a late time instead of a final value theorem.
"""
from __future__ import annotations

import numpy as np
import sympy as sp


def _simulate(num, den, u, t_end: float, n: int = 40000):
    """Response of num/den (proper or strictly proper) to the input u(t), by RK4 on the controllable canonical form."""
    den = np.asarray(den, float)
    num = np.asarray(num, float)
    a = den / den[0]
    num = num / den[0]
    order = len(a) - 1
    b = np.zeros(order + 1)
    b[order + 1 - len(num):] = num
    d = b[0]                                   # direct feed-through when num has the same degree as den
    b = b[1:] - d * a[1:]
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
    f = lambda v, tt: A @ v + B * u(tt)  # noqa: E731
    for i in range(n):
        tt = t[i]
        y[i] = c @ x + d * u(tt)
        k1 = f(x, tt)
        k2 = f(x + dt / 2 * k1, tt + dt / 2)
        k3 = f(x + dt / 2 * k2, tt + dt / 2)
        k4 = f(x + dt * k3, tt + dt)
        x = x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    y[n] = c @ x + d * u(t[n])
    return t, y


def a4q1():
    """PID for 2/(s(s+2)) with a disturbance at the plant input: poles at zeta = 0.707, wn = 2 and at s = -4."""
    Kpl, p, zeta, wn, s3 = 2, 2, 0.707, 2, 4
    s, kD, kP, kI = sp.symbols("s k_D k_P k_I")
    G = Kpl / (s * (s + p))
    Gc = kP + kI / s + kD * s
    char = sp.Poly(sp.expand(sp.cancel((1 + Gc * G) * s**2 * (s + p))), s)        # numerator of 1 + GcG
    # the desired poles as numbers, from the roots of the target quadratic
    pair = np.roots([1, 2 * zeta * wn, wn**2])
    want = np.real(np.poly(list(pair) + [-s3]))                                     # monic cubic through the 3 poles
    sol = sp.solve([sp.Eq(char.coeff_monomial(s**k), float(want[3 - k])) for k in (2, 1, 0)], [kD, kP, kI], dict=True)[0]
    gains = {k: float(sol[k]) for k in (kD, kP, kI)}
    up = pair[np.argmax(pair.imag)]
    # disturbance step: C/Td = G / (1 + GcG), simulated to a late time
    den = np.array([1, p + Kpl * gains[kD], Kpl * gains[kP], Kpl * gains[kI]], float)
    _, y = _simulate([Kpl, 0], den, lambda t: 1.0, 40.0)
    # the same gains without the integral term (PD): C/Td = K / (s^2 + (p + K kD) s + K kP)
    _, ypd = _simulate([Kpl], [1, p + Kpl * gains[kD], Kpl * gains[kP]], lambda t: 1.0, 40.0)
    return {
        "re": float(up.real), "im": float(up.imag),
        "D": [float(x) for x in want],
        "kD": gains[kD], "kP": gains[kP], "kI": gains[kI],
        "css": float(y[-1]), "pdOffset": float(ypd[-1]),
    }


def a3q1():
    """C/R = (Ks+b)/(s^2+as+b) with unity feedback: open loop, type, Kv and the unit-ramp error, at a=4, b=8, K=2."""
    a, b, K = 4, 8, 2
    s = sp.symbols("s")
    T = (K * s + b) / (s**2 + a * s + b)
    G = sp.cancel(T / (1 - T))                                     # unity feedback solved for G
    den = sp.Poly(sp.denom(G), s)
    typ = min(k for (k,), c in den.terms() if c != 0)              # lowest power of s present = poles at the origin
    Kv = float(sp.limit(s * G, s, 0))
    # unit ramp through the closed loop, error read at a late time
    t, y = _simulate([K, b], [1, a, b], lambda tt: tt, 30.0)
    return {"type": typ, "Kv": Kv, "ess": float(t[-1] - y[-1])}


def a3q2():
    """Feedforward (ki s + 1) before K/(s(Ts+1)) with unity feedback, ramp r = a t: K = 4, T = 0.25, a = 2."""
    K, Tc, a = 4, 0.25, 2
    s, ki = sp.symbols("s k_i")
    G = K / (s * (Tc * s + 1))
    Tcl = (ki * s + 1) * G / (1 + G)
    ess = sp.limit(s * (a / s**2) * (1 - Tcl), s, 0)              # symbolic in ki
    ki_zero = sp.solve(sp.Eq(ess, 0), ki)[0]
    # ramp error with the plain loop (ki = 0), read off a simulation
    t, y = _simulate([K], [Tc, 1, K], lambda tt: a * tt, 20.0)
    # and with the designed ki the error must vanish
    t2, y2 = _simulate([K * float(ki_zero), K], [Tc, 1, K], lambda tt: a * tt, 20.0)
    assert abs(t2[-1] * a - y2[-1]) < 1e-6
    return {"ess0": float(t[-1] * a - y[-1]), "ki": float(ki_zero)}


REFERENCE = {"asg/a4q1": a4q1, "asg/a3q1": a3q1, "asg/a3q2": a3q2}

if __name__ == "__main__":
    for k, fn in REFERENCE.items():
        print(k, fn())
