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


# ---------------- chapter 2: transmission lines ----------------
# Route: the line is solved in its cos/sin (ABCD) form from the load, V(d) = V_L cos(bd) + j Z0 I_L sin(bd), and the
# standing wave is swept densely; VSWR, extremes and their positions are read off the sweep, never from Gamma formulas.
# Loads found from measurements use the sheet's d_min formula, where the app rotates Gamma on the chart.

def _sweep(ZL, Z0, lam=1.0, n=200001):
    d = np.linspace(0, lam / 2, n)
    bd = 2 * np.pi * d / lam
    VL, IL = 1.0 + 0j, 1.0 / ZL
    V = VL * np.cos(bd) + 1j * Z0 * IL * np.sin(bd)
    I = IL * np.cos(bd) + 1j * (VL / Z0) * np.sin(bd)
    Vinc = abs(VL + Z0 * IL) / 2                     # forward-wave amplitude at the load
    return d, V, I, Vinc


def _line(ZL, Z0, lam=1.0, V0=1.0):
    d, V, I, Vinc = _sweep(complex(*ZL), Z0, lam)
    k = V0 / Vinc
    av = np.abs(V) * k
    i_max, i_min = int(np.argmax(av)), int(np.argmin(av))
    S = av[i_max] / av[i_min]
    g = (S - 1) / (S + 1)
    phi = math.degrees(4 * math.pi * d[i_max] / lam)                 # Gamma's angle from where the first maximum is
    phi = (phi + 180) % 360 - 180
    PL = 0.5 * (V[0] * np.conj(I[0])).real * k * k
    Pinc = V0 * V0 / (2 * Z0)
    return {
        "g": g, "ang": phi, "s": S, "Vmax": av[i_max], "Vmin": av[i_min], "dmax": d[i_max], "dmin": d[i_min],
        "Zmax": abs(V[i_max] / I[i_max]), "Zmin": abs(V[i_min] / I[i_min]), "refl": 1 - PL / Pinc,
        "Imax": float(np.max(np.abs(I))) * k, "Imin": float(np.min(np.abs(I))) * k,
    }


def p2_1(Z0=50, loads=((100, 0), (30, 0), (50, 50)), ml=False):
    out = {}
    for L, ZL in zip("ABC", loads):
        x = _line(ZL, Z0)
        out.update({f"g{L}": x["g"], f"ang{L}": x["ang"] if abs(x["ang"]) < 179.9 else 180.0, f"s{L}": x["s"],
                    f"rl{L}": -20 * math.log10(x["g"]), f"pr{L}": 100 * x["refl"], f"ml{L}": -10 * math.log10(1 - x["refl"])})
    return out


def p2_2(Z0=75, S=2.5):
    # bisection on a real load above and below Z0 until the swept VSWR matches
    hi = _bisect(lambda R: _line((R, 0), Z0)["s"] - S, Z0 * 1.0001, Z0 * 100)
    lo = _bisect(lambda R: S - _line((R, 0), Z0)["s"], Z0 / 100, Z0 * 0.9999)
    return {"g": (S - 1) / (S + 1), "Zmax": hi, "Zmin": lo}


def p2_3(Z0=50, vp=2e8, ZL=(30, -40), f=1e9, V0=10):
    lam = vp / f
    x = _line(ZL, Z0, lam, V0)
    return {"g": x["g"], "ang": x["ang"], "s": x["s"], "Vmax": x["Vmax"], "Vmin": x["Vmin"], "Imax": 1000 * x["Imax"], "Imin": 1000 * x["Imin"],
            "lam": lam * 100, "dmax": x["dmax"] * 100, "dmin": x["dmin"] * 100, "Zmax": x["Zmax"], "Zmin": x["Zmin"]}


def _z_from_dmin(S, Z0, bdmin):
    t = math.tan(bdmin)
    return Z0 * (1 - 1j * S * t) / (S - 1j * t)


def p2_4(Z0=75, S=2, sep=60, kind="max", dnear=10):
    lam = 2 * sep
    dmin = dnear if kind == "min" else (dnear + lam / 4) % (lam / 2)
    Z = _z_from_dmin(S, Z0, 2 * math.pi * dmin / lam)
    G = (Z - Z0) / (Z + Z0)
    return {"lam": lam, "f": 3e8 / (lam / 100) / 1e6, "g": abs(G), "phi": math.degrees(np.angle(G)), "ZLre": Z.real, "ZLim": Z.imag}


def p2_5(Z0=50, ZL=(10, 20), f=3e9, dfrac=0.125):
    lam = 3e8 / f
    x = _line(ZL, Z0, lam)
    d, V, I, _ = _sweep(complex(*ZL), Z0, 1.0)
    i = int(round(dfrac / 0.5 * (len(d) - 1)))
    Z = V[i] / I[i]
    G = (Z - Z0) / (Z + Z0)
    return {"g": x["g"], "ang": x["ang"], "s": x["s"], "thMax": 720 * x["dmax"] / lam, "dMax": x["dmax"] * 100,
            "thMin": 720 * x["dmin"] / lam, "dMin": x["dmin"] * 100, "angE": math.degrees(np.angle(G)), "Zre": Z.real, "Zim": Z.imag}


def p2_6(a=22.86e-3, n1=42.10, n2=61.95, vmax=0.90, vmin=0.50, xmin=49.10):
    lg = 2 * (n2 - n1) / 1000
    beta = 2 * math.pi / lg
    f = _bisect(lambda fr: math.sqrt(max(_beta2(fr, a), 0.0)) - beta, C0 / (2 * a) * 1.000001, 1e12)
    zte = 2 * math.pi * f * MU0 / beta                   # omega mu / beta, the sheet's definition
    S = vmax / vmin
    dmin = ((xmin - n1) / 1000) % (lg / 2)
    z = _z_from_dmin(S, 1.0, beta * dmin)
    G = (z - 1) / (z + 1)
    return {"s": S, "g": abs(G), "lg": lg * 1000, "f": f / GHZ, "zte": zte, "dmin": dmin * 1000, "phi": math.degrees(np.angle(G)),
            "zr": z.real, "zi": z.imag, "ZLr": z.real * zte, "ZLi": z.imag * zte}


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
    "elec4503/p2_1": p2_1,
    "elec4503/p2_1@daily": lambda: p2_1(75, ((25, 50),), ml=True),
    "elec4503/p2_2": p2_2,
    "elec4503/p2_3": p2_3,
    "elec4503/p2_3@daily": lambda: p2_3(50, 2.4e8, (80, 60), 600e6, 12),
    "elec4503/p2_4": p2_4,
    "elec4503/p2_4@daily": lambda: p2_4(50, 3, 40, "min", 12),
    "elec4503/p2_5": p2_5,
    "elec4503/p2_6": p2_6,
    "elec4503/p2_6@daily": lambda: p2_6(22.86e-3, 30.00, 52.40, 1.2, 0.4, 38.50),
}

