"""Draw docs/smith_normalize.png: what Z0 is, how to normalize a load, and where z lands on the Smith chart.

    python tools/smith_normalize.py
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.patches import Circle, FancyBboxPatch  # noqa: E402

from smith_guide import BLUE, INK, RED, badge, grid  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "docs" / "smith_normalize.png"
GREY = "#6a737d"

fig = plt.figure(figsize=(16, 8.6))
fig.patch.set_facecolor("white")
left = fig.add_axes([0.02, 0.06, 0.5, 0.82])
right = fig.add_axes([0.53, 0.04, 0.45, 0.86])

# ---------- left: the circuit and the division ----------
ax = left
ax.set_xlim(0, 10)
ax.set_ylim(0, 10)
ax.axis("off")

# the line: two rails from the generator to the load
ax.add_patch(FancyBboxPatch((0.2, 7.0), 1.4, 1.6, boxstyle="round,pad=0.05", fc="#eef1f5", ec=INK, lw=1.5))
ax.text(0.9, 7.8, "source", ha="center", va="center", fontsize=12, color=INK)
for y in (7.25, 8.35):
    ax.plot([1.6, 7.6], [y, y], color=INK, lw=2.5)
ax.add_patch(FancyBboxPatch((7.6, 7.0), 2.2, 1.6, boxstyle="round,pad=0.05", fc="#fdecea", ec=RED, lw=2))
ax.text(8.7, 7.95, "load", ha="center", va="center", fontsize=12, color=RED, fontweight="bold")
ax.text(8.7, 7.45, "50 + j50 Ω", ha="center", va="center", fontsize=12, color=RED)
ax.text(4.6, 8.75, "the line:  Z₀ = 50 Ω", ha="center", fontsize=15, color=BLUE, fontweight="bold")
ax.text(4.6, 6.55, "Z₀ is always the LINE (the cable), given in the problem.  Here 50 Ω.", ha="center", fontsize=11.5, color=GREY)

# the division, real and j parts coloured
ax.text(0.3, 5.2, "Divide the load by the line:", fontsize=14, color=INK, fontweight="bold")
ax.text(0.3, 3.9, r"$z=\frac{Z_L}{Z_0}=\frac{50+j50}{50}$", fontsize=26, color=INK)
ax.text(4.75, 3.9, "=", fontsize=26, color=INK)
ax.text(5.35, 3.9, "1", fontsize=30, color=BLUE, fontweight="bold")
ax.text(5.95, 3.9, "+ j", fontsize=26, color=INK)
ax.text(7.05, 3.9, "1", fontsize=30, color=RED, fontweight="bold")
ax.annotate("r = 1\n(50 ÷ 50, the real part)", (5.5, 3.75), (2.2, 1.4), fontsize=13, color=BLUE, fontweight="bold",
            arrowprops=dict(arrowstyle="-|>", color=BLUE, lw=2))
ax.annotate("x = +1\n(50 ÷ 50, the j part)", (7.2, 3.75), (6.6, 1.4), fontsize=13, color=RED, fontweight="bold",
            arrowprops=dict(arrowstyle="-|>", color=RED, lw=2))

# ---------- right: where z = 1 + j1 lands ----------
ax = right
grid(ax)
ax.add_patch(Circle((0.5, 0), 0.5, fill=False, ec=BLUE, lw=3, ls="--", zorder=5))           # r = 1
th = np.linspace(np.pi, 1.5 * np.pi, 400)
xs, ys = 1 + np.cos(th), 1 + np.sin(th)
keep = xs ** 2 + ys ** 2 <= 1.0001
ax.plot(xs[keep], ys[keep], color=RED, lw=3, ls="--", zorder=5)                             # x = +1
badge(ax, (0.5 + 0.5 * np.cos(np.radians(-115)), 0.5 * np.sin(np.radians(-115))), 1, BLUE)
ax.text(0.36, -0.62, "r = 1 circle", fontsize=12, color=BLUE, fontweight="bold")
badge(ax, (0.14, 0.86), 2, RED)
ax.text(0.3, 0.68, "x = +1 arc", fontsize=12, color=RED, fontweight="bold", bbox=dict(fc="white", ec="none", pad=1), zorder=12)
ax.plot(0.2, 0.4, "o", color=INK, ms=11, zorder=11)
ax.annotate("z = 1 + j1\n(where they cross)", (0.2, 0.4), (-0.75, 0.62), fontsize=13, fontweight="bold", color=INK,
            arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.5), zorder=12)
ax.set_xlim(-1.25, 1.25)
ax.set_ylim(-1.25, 1.25)
ax.set_aspect("equal")
ax.axis("off")

fig.text(0.5, 0.95, "What is Z₀, and how do I put the load on the Smith chart?", ha="center", fontsize=18, fontweight="bold", color=INK)
fig.savefig(OUT, dpi=105, facecolor="white")
print(OUT)
