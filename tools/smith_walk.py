"""Draw docs/smith_walk.png: problem 2.4, walking from the measured voltage maximum back to the antenna.

    python tools/smith_walk.py
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.patches import Arc, Circle  # noqa: E402

from smith_guide import BLUE, GREEN, INK, ORANGE, PURPLE, RED, badge, grid  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "docs" / "smith_walk.png"
GREY = "#6a737d"
G = 1 / 3                      # |Gamma| from VSWR 2
LOAD = 60                      # degrees: 10 cm of a 60 cm turn

fig = plt.figure(figsize=(15, 9.6))
fig.patch.set_facecolor("white")
ax = fig.add_axes([0.0, 0.2, 0.62, 0.74])
grid(ax)

# 1 blue: the VSWR circle
ax.add_patch(Circle((0, 0), G, fill=False, ec=BLUE, lw=3, ls="--", zorder=5))
badge(ax, (-G * 0.72, -G * 0.72), 1, BLUE)

# cm marks round the circle, counter-clockwise from the maximum (toward the load): a full turn is 60 cm
for cm in range(0, 60, 10):
    a = np.radians(6 * cm)
    ax.plot([0.92 * G * np.cos(a), 1.08 * G * np.cos(a)], [0.92 * G * np.sin(a), 1.08 * G * np.sin(a)], color=BLUE, lw=2, zorder=6)
    if cm:
        ax.text(1.32 * G * np.cos(a), 1.32 * G * np.sin(a), f"{cm} cm", ha="center", va="center", fontsize=11, color=BLUE,
                bbox=dict(fc="white", ec="none", pad=0.5), zorder=7)

# 2 red: the measured maximum, Gamma pointing right
ax.plot(G, 0, "s", color=RED, ms=11, zorder=11)
ax.annotate("V max (measured)\nΓ points right: 0°\n0 cm", (G, 0), (0.48, -0.42), fontsize=12, color=RED, fontweight="bold",
            arrowprops=dict(arrowstyle="-|>", color=RED, lw=1.5), zorder=12)
badge(ax, (G + 0.08, 0.07), 2, RED)

# 3 purple: walk 10 cm toward the load = 60 degrees counter-clockwise
ax.add_patch(Arc((0, 0), 2.35 * G, 2.35 * G, theta1=0, theta2=LOAD, color=PURPLE, lw=4, zorder=8))
a_end = np.radians(LOAD)
ax.annotate("", (1.175 * G * np.cos(a_end), 1.175 * G * np.sin(a_end)), (1.175 * G * np.cos(a_end - 0.12), 1.175 * G * np.sin(a_end - 0.12)),
            arrowprops=dict(arrowstyle="-|>", color=PURPLE, lw=4), zorder=8)
badge(ax, (0.47, 0.28), 3, PURPLE)

# 4 orange: the antenna
gx, gy = G * np.cos(a_end), G * np.sin(a_end)
ax.plot([0, gx], [0, gy], color=ORANGE, lw=2.5, zorder=9)
ax.plot(gx, gy, "o", color=ORANGE, ms=13, zorder=11)
ax.annotate("ANTENNA\nΓ = 0.333 ∠ 60°", (gx, gy), (-0.05, 0.62), fontsize=13, color=ORANGE, fontweight="bold",
            arrowprops=dict(arrowstyle="-|>", color=ORANGE, lw=1.5), zorder=12)
badge(ax, (gx - 0.09, gy + 0.05), 4, ORANGE)

# where 180 degrees would be: the minimum, 30 cm away
ax.plot(-G, 0, "D", color=GREY, ms=8, zorder=10)
ax.annotate("V min (180°) is 30 cm away.\nThe antenna is only 10 cm away,\nso it is NOT at 180°.", (-G, 0), (-1.2, 0.42), fontsize=11, color=GREY,
            arrowprops=dict(arrowstyle="-|>", color=GREY, lw=1.2), zorder=12)

ax.set_xlim(-1.25, 1.25)
ax.set_ylim(-1.2, 1.2)
ax.set_aspect("equal")
ax.axis("off")

steps = [
    (BLUE, "VSWR = 2  →  |Γ| = (2−1)/(2+1) = 0.333.  Draw that circle.  Mark it in cm: one full turn = λ/2 = 60 cm."),
    (RED, "Start at the measured maximum: the right-hand crossing (0°)."),
    (PURPLE, "The antenna is 10 cm from the maximum.  Walk 10 cm toward the load = counter-clockwise."),
    (ORANGE, "Stop at the 10 cm mark.  That is the antenna: Γ = 0.333 ∠ 60°.  (Read z there: 1.14 + j0.74, so Z = 85.7 + j55.7 Ω.)"),
]
for i, (col, line) in enumerate(steps):
    y = 0.16 - 0.04 * i
    fig.text(0.03, y, str(i + 1), fontsize=12, fontweight="bold", color="white", ha="center", va="center",
             bbox=dict(boxstyle="circle,pad=0.25", fc=col, ec="none"))
    fig.text(0.045, y, line, fontsize=12.5, color=INK, va="center")

# the side panel: why 10 cm is 60 degrees
fig.text(0.63, 0.82, "Why 10 cm = 60°", fontsize=16, fontweight="bold", color=INK)
for i, line in enumerate([
    "Maxima are 60 cm apart.",
    "Going from one maximum to the next",
    "is one full turn of the circle: 360°.",
    "",
    "So 60 cm = 360°",
    "    10 cm = 360° ÷ 6 = 60°",
]):
    fig.text(0.63, 0.76 - 0.04 * i, line, fontsize=13.5, color=PURPLE if i >= 4 else INK, fontweight="bold" if i >= 4 else "normal")

fig.text(0.5, 0.965, "Problem 2.4: from the measured maximum back to the antenna", ha="center", fontsize=18, fontweight="bold", color=INK)
fig.savefig(OUT, dpi=105, facecolor="white")
print(OUT)
