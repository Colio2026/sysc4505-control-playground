"""Independent recomputation of the Bode and lag levels of the assignments set (library/asg): a4q4, a5q1, a5q2, a5q3.

Different routes from the levels' solve(): crossovers and margins from a dense numpy frequency sweep of G(jw) evaluated
as a complex number (the levels bisect factor-by-factor phases or use closed forms), straight-line magnitudes as numpy
piecewise lines, and the lag root-locus design checked with numpy's polynomial roots and complex arithmetic.
"""
from __future__ import annotations

import math

import numpy as np

W = np.logspace(-4, 3, 1_400_001)


def _sweep(G):
    g = G(1j * W)
    mag = 20 * np.log10(np.abs(g))
    ph = np.unwrap(np.angle(g)) * 180 / np.pi
    return mag, ph


def _first_cross(y, level):
    """Interpolated w where y first falls through level."""
    k = int(np.argmax(y < level))
    return float(np.interp(level, [y[k], y[k - 1]], [W[k], W[k - 1]]))


def _margins(G):
    mag, ph = _sweep(G)
    wgc = _first_cross(mag, 0.0)
    pm = 180 + float(np.interp(wgc, W, ph))
    wpc = _first_cross(ph, -180.0) if (ph < -180).any() else None
    gm = -float(np.interp(wpc, W, mag)) if wpc else None
    return wgc, pm, wpc, gm


def _straight(kb, corners_pole, corners_zero=()):
    """Straight-line magnitude (dB) of kb/s with the given corners, as a numpy array over W."""
    m = 20 * np.log10(kb / W)
    for c in corners_pole:
        m -= np.where(W > c, 20 * np.log10(W / c), 0.0)
    for c in corners_zero:
        m += np.where(W > c, 20 * np.log10(W / c), 0.0)
    return m


def a5q3():
    """The owner's straight-line lag design for 1/(s(s+4)), Kv = 20, PM >= 50 (5 degree allowance)."""
    Kv, a, PM = 20, 4, 50
    K = Kv * a
    line = _straight(Kv, [a])
    wgc = _first_cross(line, 0.0)
    phase = lambda w: np.angle(K / (1j * w * (1j * w + a)), deg=True)  # noqa: E731  (between -90 and -180, no wrap)
    pm = 180 + float(phase(wgc))
    target = -180 + PM + 5
    ph = phase(W)
    k = int(np.argmax(ph < target))
    wc = float(np.interp(target, [ph[k], ph[k - 1]], [W[k], W[k - 1]]))
    mag_wc = float(np.interp(wc, W, line))
    alpha = 10 ** (-mag_wc / 20)
    z = wc / 10
    T = 1 / (alpha * z)
    Gc = lambda s: K * (alpha * T * s + 1) / (s * (s + a) * (T * s + 1))  # noqa: E731
    lag = float(np.angle((alpha * T * 1j * wc + 1) / (T * 1j * wc + 1), deg=True))
    pm_c = 180 + float(np.angle(Gc(1j * wc), deg=True))
    return {
        "K": K, "wgc": wgc, "pm": pm, "target": target, "wc": wc, "magWc": mag_wc, "alpha": alpha,
        "z": z, "pl": 1 / T, "T": T, "aT": alpha * T, "lagWc": lag, "pmC": pm_c,
    }


def a5q2():
    """Ogata B-7-24: margins of 25 / (s (s+1) (s+10)) from the true curves."""
    G = lambda s: 25 / (s * (s + 1) * (s + 10))  # noqa: E731
    wgc, pm, wpc, gm = _margins(G)
    return {"Kb": 2.5, "lowDb": 20 * math.log10(2.5), "wgc": wgc, "pm": pm, "wpc": wpc, "gm": gm}


def a4q4():
    """Ogata B-7-32: lead for K / (s (0.1s+1)(s+1)), Kv = 4, PM = 45, GM >= 8 dB, 12 degree allowance, straight lines."""
    Kv, PM, allow = 4, 45, 12
    G = lambda s: Kv / (s * (0.1 * s + 1) * (s + 1))  # noqa: E731
    line = _straight(Kv, [1, 10])
    wgc = _first_cross(line, 0.0)
    _, ph = _sweep(G)
    pm = 180 + float(np.interp(wgc, W, ph))
    phim = PM - pm + allow
    s = math.sin(math.radians(phim))
    alpha = (1 - s) / (1 + s)
    dbm = -10 * math.log10(1 / alpha)
    wm = _first_cross(line, dbm)
    T = 1 / (wm * math.sqrt(alpha))
    Gc = lambda s_: (T * s_ + 1) / (alpha * T * s_ + 1) * G(s_)  # noqa: E731
    wgc_c, pm_c, wpc_c, gm_c = _margins(Gc)
    return {
        "K": Kv, "wgc": wgc, "pm": pm, "phim": phim, "alpha": alpha, "dbm": dbm, "wm": wm, "T": T, "aT": alpha * T,
        "wgcC": wgc_c, "pmC": pm_c, "wpcC": wpc_c, "gmC": gm_c,
    }


def a5q1():
    """Ogata A-6-15: lag Kc (s+0.05)/(s+p) for 10/(s(s+4)), Kv = 50, poles kept near -2 +- j sqrt(6)."""
    Kg, a, Kv_spec, z = 10, 4, 50, 0.05
    poles = np.roots([1, a, Kg])                        # the closed loop with the plant alone
    s1 = poles[np.argmax(poles.imag)]
    wn = abs(s1)
    zeta = -s1.real / wn
    Kv_old = Kg / a
    beta = Kv_spec / Kv_old
    p = z / beta
    lag_ang = math.degrees(np.angle((s1 + z) / (s1 + p)))
    Kc = abs(s1 * (s1 + a) * (s1 + p)) / (Kg * abs(s1 + z))  # |Gc G(s1)| = 1
    Kv_new = Kc * Kg * z / (a * p)
    cl = np.roots(np.polyadd(np.polymul(np.polymul([1, 0], [1, a]), [1, p]), Kc * Kg * np.array([1, z])))
    pair = cl[np.argmax(cl.imag)]
    third = float(cl[np.argmin(abs(cl.imag))].real)
    return {
        "zeta": zeta, "wn": wn, "KvOld": Kv_old, "beta": beta, "pl": p, "lagAng": lag_ang, "Kc": Kc, "KvNew": Kv_new,
        "re": float(pair.real), "im": float(pair.imag), "third": third,
    }


REFERENCE = {"asg/a5q3": a5q3, "asg/a5q2": a5q2, "asg/a4q4": a4q4, "asg/a5q1": a5q1}

if __name__ == "__main__":
    for k, f in REFERENCE.items():
        print(k, {kk: round(v, 5) if isinstance(v, float) else v for kk, v in f().items()})
