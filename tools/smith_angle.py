"""Draw docs/smith_angle.png: why a negative Gamma is an angle of 180 degrees on the Smith chart.

    python tools/smith_angle.py
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import Arc  # noqa: E402

from smith_guide import BLUE, GREEN, INK, PURPLE, RED, badge, grid  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "docs" / "smith_angle.png"
GREY = "#6a737d"

fig = plt.figure(figsize=(16, 8.4))
fig.patch.set_facecolor("white")
left = fig.add_axes([0.02, 0.05, 0.44, 0.82])
right = fig.add_axes([0.5, 0.15, 0.48, 0.76])

# ---------- left: a negative number is an arrow pointing left ----------
ax = left
ax.set_xlim(-1.3, 1.3)
ax.set_ylim(-1.2, 1.2)
ax.axis("off")
ax.text(-1.25, 1.05, "A number is an arrow from 0.", fontsize=15, fontweight="bold", color=INK)

ax.plot([-1.1, 1.1], [0.55, 0.55], color=GREY, lw=1.5)
for v in (-1, -0.5, 0, 0.5, 1):
    ax.plot([v, v], [0.52, 0.58], color=GREY, lw=1.5)
    ax.text(v, 0.42, f"{v:g}", ha="center", fontsize=12, color=GREY)
ax.annotate("", (0.5, 0.65), (0, 0.65), arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=3))
ax.text(0.25, 0.73, "+0.5 points RIGHT  →  0°", ha="left", fontsize=13, color=GREEN, fontweight="bold")
ax.annotate("", (-0.5, 0.65), (0, 0.65), arrowprops=dict(arrowstyle="-|>", color=RED, lw=3))
ax.text(-1.2, 0.73, "−0.5 points LEFT  →  180°", ha="left", fontsize=13, color=RED, fontweight="bold")

ax.text(-1.25, 0.25, "A minus sign turns the arrow half a circle:", fontsize=14, color=INK, fontweight="bold")
ax.add_patch(Arc((0, -0.45), 0.9, 0.9, theta1=0, theta2=180, color=PURPLE, lw=3))
ax.annotate("", (0.45, -0.45), (0, -0.45), arrowprops=dict(arrowstyle="-|>", color=GREEN, lw=2.5))
ax.annotate("", (-0.45, -0.45), (0, -0.45), arrowprops=dict(arrowstyle="-|>", color=RED, lw=2.5))
ax.text(0, 0.06, "half a turn = 180°", ha="center", fontsize=13, color=PURPLE, fontweight="bold")
ax.text(-1.25, -0.85, "So   −0.25  =  0.25 ∠ 180°", fontsize=17, color=INK, fontweight="bold")
ax.text(-1.25, -1.05, "(size 0.25, pointing left)", fontsize=13, color=GREY)

# ---------- right: load (b) on the Smith chart ----------
ax = right
grid(ax)
g = -0.25
ax.annotate("", (g, 0), (0, 0), arrowprops=dict(arrowstyle="-|>", color=RED, lw=3.5), zorder=8)
ax.plot(g, 0, "o", color=INK, ms=10, zorder=11)
ax.add_patch(Arc((0, 0), 0.5, 0.5, theta1=0, theta2=180, color=PURPLE, lw=3, zorder=9))
ax.plot([0, 0.32], [0, 0], color=PURPLE, lw=3, zorder=9)
badge(ax, (0.0, 0.33), 3, PURPLE)
ax.text(0.08, 0.3, "180°", fontsize=14, color=PURPLE, fontweight="bold")
badge(ax, (-0.13, -0.09), 2, RED)
ax.annotate("load (b): 30 Ω\nΓ = −0.25", (g, 0), (-0.85, -0.5), fontsize=13, fontweight="bold", color=INK,
            arrowprops=dict(arrowstyle="-|>", color=INK, lw=1.3), zorder=12)
# Two scales on one line: the printed labels are r; Gamma is measured from the centre. Draw the Gamma ruler under the chart.
yr = -1.22
ax.plot([-1, 1], [yr, yr], color=RED, lw=2)
for v in (-1, -0.5, -0.25, 0, 0.5, 1):
    ax.plot([v, v], [yr - 0.03, yr + 0.03], color=RED, lw=2)
    ax.plot([v, v], [yr + 0.03, -0.02], color=RED, lw=0.6, ls=":", alpha=0.6)
    ax.text(v, yr - 0.1, f"{v:g}", ha="center", fontsize=11, color=RED, fontweight="bold" if v == -0.25 else "normal")
ax.text(1.08, yr, "Γ", fontsize=14, color=RED, fontweight="bold", va="center")
ax.text(-1.0, -1.48, "Red ruler = Γ (0 at the centre).  Grey printed numbers = r (0 at the left).",
        fontsize=10.5, color=INK)
ax.set_xlim(-1.25, 1.25)
ax.set_ylim(-1.55, 1.2)
ax.set_aspect("equal")
ax.axis("off")
ax.set_title("Load (b) on the Smith chart", fontsize=15, fontweight="bold", color=INK)

steps = [
    (BLUE, "Γ = (30 − 50) / (30 + 50) = −0.25: negative."),
    (RED, "Draw it from the centre: 0.25 long, pointing LEFT."),
    (PURPLE, "Protractor from the right-hand line round to it: 180°."),
]
for i, (col, line) in enumerate(steps):
    y = 0.115 - 0.042 * i
    fig.text(0.515, y, str(i + 1), fontsize=12, fontweight="bold", color="white", ha="center", va="center",
             bbox=dict(boxstyle="circle,pad=0.25", fc=col, ec="none"))
    fig.text(0.53, y, line, fontsize=12.5, color=INK, va="center")

fig.text(0.5, 0.95, "Why a negative Γ is 180° on the Smith chart", ha="center", fontsize=18, fontweight="bold", color=INK)
fig.savefig(OUT, dpi=105, facecolor="white")
print(OUT)
