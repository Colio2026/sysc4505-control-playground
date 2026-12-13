"""Assignment 2, systems 1 to 3 (library/asg/a2s1..a2s3), recomputed with sympy from the raw physical equations.

The levels' solve() uses the closed-form denominators found by reducing the simulation diagram. Here nothing is
reduced: each system's laws (KVL, KCL, Newton, the gear contact force and the gear kinematics) are written in the
Laplace domain with every internal variable kept (angles, the contact force, the current through R) and solved as a
linear system for the output. Each function also checks, symbolically, that the levels' tile answers (the transfer
function in its reduced form and the expanded differential-equation coefficients) equal what the physics gives.
"""
from __future__ import annotations

import sympy as sp

s = sp.symbols("s")


def _monic(expr, out_sym):
    """Numerator constant and monic denominator coefficients of a strictly proper ratio in s."""
    num, den = sp.fraction(sp.together(sp.simplify(expr)))
    pd, pn = sp.Poly(sp.expand(den), s), sp.Poly(sp.expand(num), s)
    lead = pd.LC()
    assert pn.degree() == 0, f"{out_sym}: expected no zeros, got {num}"
    return [float(c / lead) for c in pd.all_coeffs()], float(pn.LC() / lead)


def _same(a, b) -> bool:
    return sp.simplify(sp.together(a - b)) == 0


def a2s1_symbolic():
    """Motor (no inductance) on J1, spring k to gear r1 (massless), gear r2 on J2 with friction b."""
    R, kt, J1, k, r1, r2, J2, b = sp.symbols("R k_t J_1 k r_1 r_2 J_2 b", positive=True)
    V, I, th1, thg, th2, Fc = sp.symbols("V I theta1 thetag theta2 F")
    eqs = [
        sp.Eq(V, R * I + kt * s * th1),                        # KVL: v = R i + e_b, e_b = kt w1
        sp.Eq(J1 * s**2 * th1, kt * I - k * (th1 - thg)),      # Newton for J1: motor torque minus spring torque
        sp.Eq(k * (th1 - thg), Fc * r1),                       # massless gear r1: spring torque = contact force x r1
        sp.Eq(J2 * s**2 * th2 + b * s * th2, Fc * r2),         # Newton for J2: contact force x r2, friction
        sp.Eq(r1 * thg, r2 * th2),                             # gear kinematics: equal arc length
    ]
    sol = sp.solve(eqs, [I, th1, thg, th2, Fc], dict=True)[0]
    H = sp.simplify(s * sol[th2] / V)                          # Omega_2 / V_in
    N = r1 / r2
    D = (R * J1 * s + kt**2) * (N**2 * J2 * s**2 + N**2 * b * s + k) + N**2 * R * k * (J2 * s + b)
    assert _same(H, N * k * kt / D), "a2s1: the level's reduced transfer function disagrees with the physics"
    ode = (N**2 * R * J1 * J2 * s**3 + N**2 * (R * b * J1 + kt**2 * J2) * s**2
           + (R * k * J1 + N**2 * R * k * J2 + N**2 * kt**2 * b) * s + k * (kt**2 + N**2 * R * b))
    assert sp.expand(ode - D) == 0, "a2s1: the level's differential equation coefficients are wrong"
    return H, (R, kt, J1, k, r1, r2, J2, b)


def a2s1():
    H, (R, kt, J1, k, r1, r2, J2, b) = a2s1_symbolic()
    vals = {R: 1, kt: sp.Rational(1, 2), J1: sp.Rational(1, 20), k: 2, r1: 1, r2: 2, J2: sp.Rational(1, 5), b: sp.Rational(1, 10)}
    Hn = H.subs(vals)
    den, num = _monic(Hn, "a2s1")
    wss = float(sp.limit(s * Hn * 12 / s, s, 0))               # final value of a 12 V step
    return {"den": den, "num": num, "wss": wss}


def a2s2_symbolic():
    """Torque on J1 turning a generator; L and R to a motor turning J2; no friction."""
    L, R, kt, J1, J2 = sp.symbols("L R k_t J_1 J_2", positive=True)
    T, W1, I, W2 = sp.symbols("T W1 I W2")
    eqs = [
        sp.Eq(J1 * s * W1, T - kt * I),                        # Newton for J1: the generator's torque opposes
        sp.Eq(kt * W1, (L * s + R) * I + kt * W2),             # KVL: generator emf = L di/dt + R i + motor back emf
        sp.Eq(J2 * s * W2, kt * I),                            # Newton for J2: motor torque
    ]
    sol = sp.solve(eqs, [W1, I, W2], dict=True)[0]
    H = sp.simplify(sol[W2] / T)
    D = J1 * J2 * L * s**2 + J1 * J2 * R * s + kt**2 * (J1 + J2)
    assert _same(H, kt**2 / (s * D)), "a2s2: the level's reduced transfer function disagrees with the physics"
    return H, (L, R, kt, J1, J2)


def a2s2():
    H, (L, R, kt, J1, J2) = a2s2_symbolic()
    Hn = H.subs({L: sp.Rational(1, 2), R: 2, kt: 1, J1: 1, J2: 2})
    den, num = _monic(Hn, "a2s2")
    accel = float(sp.limit(s * (s * Hn * 3 / s), s, 0))         # final value of d(omega_2)/dt for a 3 N.m step
    return {"den": den, "num": num, "accel": accel}


def a2s3_symbolic():
    """v_in, R, node with C to ground, armature Ra La, motor (no rotor inertia), gears r1 r2, load J with friction b."""
    R, C, Ra, La, kt, r1, r2, J, b = sp.symbols("R C R_a L_a k_t r_1 r_2 J b", positive=True)
    V, Vc, IR, Ia, Wm, W, Fc = sp.symbols("V Vc IR Ia Wm W F")
    eqs = [
        sp.Eq(V - Vc, R * IR),                                 # resistor R
        sp.Eq(IR, C * s * Vc + Ia),                            # KCL at the capacitor node
        sp.Eq(Vc, (La * s + Ra) * Ia + kt * Wm),               # KVL around the armature
        sp.Eq(kt * Ia, Fc * r1),                               # massless rotor: motor torque = contact force x r1
        sp.Eq(J * s * W + b * W, Fc * r2),                     # Newton for the load
        sp.Eq(r1 * Wm, r2 * W),                                # gear kinematics
    ]
    sol = sp.solve(eqs, [Vc, IR, Ia, Wm, W, Fc], dict=True)[0]
    H = sp.simplify(sol[W] / V)
    N = r1 / r2
    D = (R * C * s + 1) * (N**2 * (La * s + Ra) * (J * s + b) + kt**2) + R * N**2 * (J * s + b)
    assert _same(H, N * kt / D), "a2s3: the level's reduced transfer function disagrees with the physics"
    ode = (N**2 * R * C * La * J * s**3 + N**2 * (R * C * La * b + R * C * Ra * J + La * J) * s**2
           + (N**2 * (R * C * Ra * b + La * b + R * J + Ra * J) + kt**2 * R * C) * s + (N**2 * b * (R + Ra) + kt**2))
    assert sp.expand(ode - D) == 0, "a2s3: the level's differential equation coefficients are wrong"
    return H, (R, C, Ra, La, kt, r1, r2, J, b)


def a2s3():
    H, (R, C, Ra, La, kt, r1, r2, J, b) = a2s3_symbolic()
    vals = {R: 1, C: sp.Rational(1, 10), Ra: 2, La: sp.Rational(1, 2), kt: 1, r1: 1, r2: 2, J: sp.Rational(1, 2), b: sp.Rational(1, 2)}
    Hn = H.subs(vals)
    den, num = _monic(Hn, "a2s3")
    wss = float(sp.limit(s * Hn * 12 / s, s, 0))
    return {"den": den, "num": num, "wss": wss}


REFERENCE = {"asg/a2s1": a2s1, "asg/a2s2": a2s2, "asg/a2s3": a2s3}
