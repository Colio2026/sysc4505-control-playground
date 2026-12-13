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


# ---------------- chapter 3: arrays ----------------
# Route: the array factor is summed term by term, sum a_n exp(j n psi), on a dense theta grid (no closed forms);
# nulls and maxima are read off the grid and polished on a finer grid around each one.

_TH = np.linspace(0.0, math.pi, 400001)


def _af(weights, kd, alpha, th=_TH):
    psi = kd * np.cos(th) + alpha
    return np.abs(sum(a * np.exp(1j * k * psi) for k, a in enumerate(weights)))


def _polish(f, t, sign):
    if t <= 0.0 or t >= math.pi:          # an extreme at the end of the range stays there
        return float(t)
    lo, hi = max(0.0, t - 2e-5), min(math.pi, t + 2e-5)
    g = np.linspace(lo, hi, 4001)
    v = sign * f(g)
    return float(g[int(np.argmin(v))])


def _extrema(f):
    v = f(_TH)
    top = v.max()
    l, c, r = v[:-2], v[1:-1], v[2:]
    mins = list(np.where((c <= l) & (c <= r))[0] + 1)
    maxs = list(np.where((c >= l) & (c >= r) & ((c > l) | (c > r)))[0] + 1)
    if v[0] <= v[1]: mins.insert(0, 0)
    if v[-1] <= v[-2]: mins.append(len(v) - 1)
    if v[0] >= v[1]: maxs.insert(0, 0)
    if v[-1] >= v[-2]: maxs.append(len(v) - 1)
    nulls, beam = [], []
    for i in mins:
        t = _polish(f, _TH[i], 1)
        if f(np.array([t]))[0] < 1e-4 * top:
            nulls.append(round(math.degrees(t), 3))
    for i in maxs:
        t = _polish(f, _TH[i], -1)
        if f(np.array([t]))[0] > 0.999 * top:
            beam.append(round(math.degrees(t), 3))
    dedupe = lambda xs: [x for j, x in enumerate(xs) if j == 0 or abs(x - xs[j - 1]) > 0.2]  # noqa: E731
    return dedupe(nulls), dedupe(beam), top


def _hpbw(f):
    v = f(_TH) / f(np.array([math.pi / 2]))[0]
    above = _TH[v >= math.sqrt(0.5)]
    return math.degrees(above.max() - above.min())


def p3_1(d=1.0, a=0.0, elem=False):
    kd, alpha = 2 * math.pi * d, a * math.pi
    f = lambda th: _af([1, 1], kd, alpha, th)  # noqa: E731
    nulls, beam, _ = _extrema(f)
    out = {"kd": kd, "alpha": alpha, "nulls": nulls, "beam": beam}
    if elem:
        g = lambda th: np.sin(th) * f(th)  # noqa: E731
        tn, tb, top = _extrema(g)
        out.update({"totNulls": tn, "totBeam": tb, "totVal": top})
    return out


def p3_2(cases=((1.0, 0.5), (0.25, 0.75), (0.75, 0.0))):
    out = {}
    for L, (d, a) in zip("abc", cases):
        f = lambda th, d=d, a=a: _af([1, 1], 2 * math.pi * d, a * math.pi, th)  # noqa: E731
        nulls, beam, top = _extrema(f)
        out.update({f"{L}Nulls": nulls, f"{L}Beam": beam})
        if L == "c":
            out["cEnd"] = f(np.array([0.0]))[0] / top
    return out


def p3_3(d=0.25):
    kd = 2 * math.pi * d
    f2 = lambda th: _af([1, 1], kd, 0.0, th)  # noqa: E731
    f4 = lambda th: _af([1, 1, 1, 1], kd, 0.0, th)  # noqa: E731
    return {"end2": f2(np.array([0.0]))[0] / f2(np.array([math.pi / 2]))[0], "nulls4": _extrema(f4)[0], "hpbw4": _hpbw(f4)}


def p3_4(N=4, d=0.5):
    w = [math.comb(N - 1, k) for k in range(N)]
    f = lambda th: _af(w, 2 * math.pi * d, 0.0, th)  # noqa: E731
    top = f(np.array([math.pi / 2]))[0]
    # the power of |cos(psi/2)|: log of the normalized AF against log|cos(psi/2)| at any angle
    th = np.array([1.1])
    exp = math.log(f(th)[0] / top) / math.log(abs(math.cos(math.pi * d * math.cos(1.1))))
    u = lambda t: _af([1] * N, 2 * math.pi * d, 0.0, t)  # noqa: E731
    return {"a1": w[1], "sum": sum(w), "exp": exp, "nulls": _extrema(f)[0], "hpbwB": _hpbw(f), "hpbwU": _hpbw(u)}


# ---------------- chapter 4: radiation ----------------
# Route: sympy integrates U sin(theta) over the sphere exactly (the app uses tabulated sin^n integrals).

def _sphere(U, th_lim=(0, None), ph_lim=(0, None)):
    import sympy as sp
    th, ph = sp.symbols("theta phi", real=True)
    t0, t1 = th_lim[0], sp.pi if th_lim[1] is None else th_lim[1]
    p0, p1 = ph_lim[0], 2 * sp.pi if ph_lim[1] is None else ph_lim[1]
    return sp.integrate(sp.integrate(U(th, ph, sp) * sp.sin(th), (th, t0, t1)), (ph, p0, p1))


def _eta():
    import sympy as sp
    return 120 * sp.pi


def p4_1(e0=0.2, k=2):
    # resistances relative to the old R_rad: R_rad k^2, R_ohm k (1 - e0) / e0
    rr, ro = k ** 2, k * (1 - e0) / e0
    return {"e1": rr / (rr + ro)}


def p4_7(E0=10, more=False, R=1000, f=2.4e9, Pt=1):
    import sympy as sp
    eta = _eta()
    U = lambda th, ph, sp: E0 ** 2 * sp.sin(th) ** 4 / (2 * eta)  # noqa: E731
    prad = _sphere(U)
    out = {"prad": float(prad)}
    if more:
        D = float(sp.simplify(4 * sp.pi * E0 ** 2 / (2 * eta) / prad))
        lam = 3e8 / f
        out.update({"H0": float(E0 / eta), "D": D, "DdB": 10 * math.log10(D), "Lfs": 20 * math.log10(4 * math.pi * R / lam),
                    "PrdBm": 10 * math.log10(Pt * D * D * (lam / (4 * math.pi * R)) ** 2 / 1e-3)})
    return out


def p4_6(k=1, P=0.05):
    eta = _eta()
    pk = float(_sphere(lambda th, ph, sp: k ** 2 * sp.sin(th) ** 2 / (2 * eta)))
    return {"pk": pk, "Io": math.sqrt(P / pk)}


def p4_2(E0=1, t1=60, t2=120):
    import sympy as sp
    eta = _eta()
    U = lambda th, ph, sp: E0 ** 2 * sp.cos(2 * th) ** 2 / (2 * eta)  # noqa: E731
    total = _sphere(U)
    belt = _sphere(U, (sp.pi * t1 / 180, sp.pi * t2 / 180))
    return {"H0": float(E0 / eta), "pradmW": 1000 * float(total), "belt": float(sp.nsimplify(belt / total))}


def p4_8(Um=2):
    import sympy as sp
    prad = _sphere(lambda th, ph, sp: Um * sp.sin(th) ** 2 * sp.sin(ph) ** 2, ph_lim=(0, sp.pi))
    uave = prad / (4 * sp.pi)
    D = float(Um / uave)
    return {"prad": float(prad), "uave": float(uave), "umax": Um, "D": D, "DdB": 10 * math.log10(D)}


def p4_5(Um=4):
    import sympy as sp
    prad = _sphere(lambda th, ph, sp: Um * sp.sin(th) ** 2 * sp.sin(ph / 2), ph_lim=(0, sp.pi))
    D = float(4 * sp.pi * Um / prad)
    return {"prad": float(prad), "umax": Um, "D": D, "DdB": 10 * math.log10(D)}


def p4_4(Pm=2):
    import sympy as sp
    prad = _sphere(lambda th, ph, sp: Pm * sp.sin(th) * sp.cos(ph), ph_lim=(0, sp.pi / 2))
    Dk = float(4 * sp.pi * Pm / prad)
    return {"prad": float(prad), "Dk": Dk, "D": Dk, "DdB": 10 * math.log10(Dk)}


def p4_3(N=50):
    import sympy as sp
    eta = _eta()
    beta, I0, dl = sp.symbols("beta I0 dl", positive=True)
    # |E_theta| of the Hertzian dipole times r, from the formula sheet
    rE = eta * beta * I0 * dl / (4 * sp.pi)
    prad = _sphere(lambda th, ph, sp: (rE * sp.sin(th)) ** 2 / (2 * eta))
    pk = sp.simplify(prad / (beta ** 2 * I0 ** 2 * dl ** 2))
    rk = sp.simplify(2 * prad / I0 ** 2 / (beta ** 2 * dl ** 2))
    return {"pk": float(pk), "rk": float(rk), "R": float(rk) * (2 * math.pi / N) ** 2}


# Chapter 5: links. Route: the receiving antenna is an aperture A_e = G lambda^2 / (4 pi) collecting the power density
# P_t G / (4 pi r^2) (Friis is never used directly), and dB values are converted with numpy's log10 on the linear result.
def _ae(G, f):
    lam = C0 / f
    return G * lam ** 2 / (4 * math.pi)


def _density(Pt, G, r):
    return Pt * G / (4 * math.pi * r ** 2)


def p5_3(Gt=25, Gr=20, r=42e3, f=3e9, Pr=3e-6):
    per_watt = _density(1.0, 10 ** (Gt / 10), r) * _ae(10 ** (Gr / 10), f)   # received W per transmitted W
    return {"PtkW": Pr / per_watt / 1000}


def p5_8(f=4e9, GdB=30, Pt=80e3, r=10e3, sigma=12):
    return {"Pc": sigma * _density(Pt, 10 ** (GdB / 10), r)}


def _echo(Pt, G_t, G_r_ae, sigma, r1, r2):
    """Radar return, as a chain of physical steps: density at the target, power it captures, density back, aperture."""
    return _density(Pt, G_t, r1) * sigma / (4 * math.pi * r2 ** 2) * G_r_ae


def p5_1(rad=1.8, Pt=60e3, f=6000e6, Pmin=0.26e-3, sigma=5, eff=0.7):
    lam = C0 / f
    Ae = eff * math.pi * rad ** 2
    G = 4 * math.pi * Ae / lam ** 2
    Rmax = _bisect(lambda r: _echo(Pt, G, Ae, sigma, r, r) - Pmin, 1.0, 1e7)
    return {"Ae": Ae, "G": G, "GdB": 10 * np.log10(G), "Rmax": Rmax, "Rnmi": Rmax / 1852, "dens": _density(Pt, G, Rmax / 2)}


def p5_2(Pt=0.12, f=200e6, GtdB=15, Pr=4e-9, miles=238857):
    r = miles * 1609
    per_unit_gain = _density(Pt, 10 ** (GtdB / 10), r) * _ae(1.0, f)
    Gr = Pr / per_unit_gain
    return {"r": r, "Gr": Gr, "GrdB": 10 * np.log10(Gr)}


def p5_4(Pt=320, GtdB=40, f=15e9, GrdB=32, r=24567e3):
    Pr = _density(Pt, 10 ** (GtdB / 10), r) * _ae(10 ** (GrdB / 10), f)
    return {"PrpW": Pr * 1e12, "PrdBm": 10 * np.log10(Pr / 1e-3)}


def p5_5(GdB=25, r=450, Pr=4e-3, f=600e6):
    G = 10 ** (GdB / 10)
    return {"Pt": Pr / (_density(1.0, G, r) * _ae(G, f))}


def p5_6(d=12, f=5e9, ratio_dB=-30):
    G = _bisect(lambda G: _density(1.0, G, d) * _ae(G, f) - 10 ** (ratio_dB / 10), 1.0, 1e6)
    return {"G": G, "GdB": 10 * np.log10(G)}


def p5_7(G=3500, f=1500e6, Pt=200e3, r=120e3, sigma=8):
    eta = _eta()
    Ei = math.sqrt(2 * eta * _density(Pt, G, r))
    Es = Ei * math.sqrt(sigma / (4 * math.pi)) / r          # the scattered field falls as 1/r from the target
    Ae = _ae(G, f)
    Pc = sigma * Ei ** 2 / (2 * eta)
    return {"Ei": Ei, "EsuV": Es * 1e6, "PcmW": Pc * 1e3, "PrpW": Ae * Es ** 2 / (2 * eta) * 1e12, "Ae": Ae}


def p5_9(f=6e9, GdB=40, sigma=0.8, r=250, Pr=2e-6):
    G = 10 ** (GdB / 10)
    return {"Pt": _bisect(lambda Pt: _echo(Pt, G, _ae(G, f), sigma, r, r) - Pr, 1e-6, 1e9)}


def p5_10(base=4e3, up=3e3, sigma=2.4, f=5e9, GtdB=36, GrdB=20, Pr=8e-12):
    r2 = math.hypot(base, up)
    Gt, Gr = 10 ** (GtdB / 10), 10 ** (GrdB / 10)
    Pt = _bisect(lambda P: _echo(P, Gt, _ae(Gr, f), sigma, up, r2) - Pr, 1e-6, 1e9)
    return {"PtkW": Pt / 1000}


def p5_11(f=1800e6, h1=8.33, d=1e3):
    # Exact path lengths of the direct and the ground-reflected ray, Gamma = -1: |1 - e^{-jk(R2 - R1)}|, first maximum in h2.
    k = 2 * math.pi * f / C0
    h = np.linspace(0.01, 12, 240001)
    dR = np.sqrt(d ** 2 + (h + h1) ** 2) - np.sqrt(d ** 2 + (h - h1) ** 2)
    mag = np.abs(1 - np.exp(-1j * k * dR))
    i = int(np.argmax(mag[: np.searchsorted(h, 8.0)]))
    return {"h2": float(h[i])}


REFERENCE = {
    "elec4503/p5_1": p5_1,
    "elec4503/p5_2": p5_2,
    "elec4503/p5_3": p5_3,
    "elec4503/p5_4": p5_4,
    "elec4503/p5_5": p5_5,
    "elec4503/p5_6": p5_6,
    "elec4503/p5_7": p5_7,
    "elec4503/p5_8": p5_8,
    "elec4503/p5_9": p5_9,
    "elec4503/p5_10": p5_10,
    "elec4503/p5_11": p5_11,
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
    "elec4503/p3_1": p3_1,
    "elec4503/p3_1@daily": lambda: p3_1(1.0, 1.0, elem=True),
    "elec4503/p3_2": p3_2,
    "elec4503/p3_3": p3_3,
    "elec4503/p3_4": p3_4,
    "elec4503/p4_1": p4_1,
    "elec4503/p4_7": p4_7,
    "elec4503/p4_7@daily": lambda: p4_7(8, more=True),
    "elec4503/p4_6": p4_6,
    "elec4503/p4_2": p4_2,
    "elec4503/p4_8": p4_8,
    "elec4503/p4_5": p4_5,
    "elec4503/p4_4": p4_4,
    "elec4503/p4_3": p4_3,
}

