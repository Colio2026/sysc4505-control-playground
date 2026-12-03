"""Draw docs/smith_chart_how_to.png: how to read a load off the Smith chart, step by step, for a real and a complex load.

    python tools/smith_guide.py
"""
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib.patches import Arc, Circle  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "docs" / "smith_chart_how_to.png"
BLUE, RED, PURPLE, ORANGE, GREEN = "#1f6feb", "#d62828", "#8e44ad", "#e67e22", "#1a9850"
GRID, INK = "#c9ced6", "#1b1f24"


def grid(ax):
    """Smith chart grid: resistance circles, reactance arcs, labels."""
    clip = Circle((0, 0), 1, transform=ax.transData)
    for r in (0.2, 0.5, 1, 2, 5):
        ax.add_patch(Circle((r / (1 + r), 0), 1 / (1 + r), fill=False, ec=GRID, lw=1))
    for x in (0.2, 0.5, 1, 2, 5):
        for s in (1, -1):
            c = Circle((1, s / x), 1 / x, fill=False, ec=GRID, lw=1)
            ax.add_patch(c)
            c.set_clip_path(clip)
    ax.plot([-1, 1], [0, 0], color=GRID, lw=1)
    ax.add_patch(Circle((0, 0), 1, fill=False, ec=INK, lw=1.8))
    for r in (0, 0.2, 0.5, 1, 2, 5):
        ax.text((r - 1) / (r + 1) + (0.03 if r == 0 else 0), 0.025, f"{r:g}", fontsize=9, color="#6a737d", ha="center", va="bottom")
    for x in (0.5, 1, 2):
        for s in (1, -1):
            g = np.array([(x * x - 1) / (x * x + 1), s * 2 * x / (x * x + 1)])
            ax.text(*(1.1 * g), f"{'+' if s > 0 else '−'}j{x:g}", fontsize=10, color="#6a737d", ha="center", va="center")
    ax.plot(0, 0, "o", color=INK, ms=4)
    ax.annotate("centre = 1\n(matched, Γ = 0)", (0, 0), (-0.5, -0.72), fontsize=9, color=INK,
                arrowprops=dict(arrowstyle="-", color=INK, lw=0.8))


def badge(ax, xy, n, col):
    ax.text(*xy, str(n), fontsize=11, fontweight="bold", color="white", ha="center", va="center",
            bbox=dict(boxstyle="circle,pad=0.25", fc=col, ec="none"), zorder=10)


def r_circle(ax, r, col, n, at):
    ax.add_patch(Circle((r / (1 + r), 0), 1 / (1 + r), fill=False, ec=col, lw=2.6, ls="--", zorder=5))
    badge(ax, at, n, col)


def chart(ax, title, z, steps, x_arc):
    grid(ax)
    zr, zi = z
    zc = complex(zr, zi)
    g = (zc - 1) / (zc + 1)
    G, ang = abs(g), np.degrees(np.angle(g))
    S = (1 + G) / (1 - G)

    # 1 blue: the r circle
    t = np.radians(-115 if zi else 150)
    rc, rr = zr / (1 + zr), 1 / (1 + zr)
    r_circle(ax, zr, BLUE, 1, (rc + rr * np.cos(t), rr * np.sin(t)))

    # 2 red: the x arc (or the horizontal line when x = 0)
    if x_arc:
        th = np.linspace(np.pi, 1.5 * np.pi, 400)
        xs, ys = 1 + (1 / zi) * np.cos(th), 1 / zi + (1 / zi) * np.sin(th)
        keep = xs ** 2 + ys ** 2 <= 1.0001
        ax.plot(xs[keep], ys[keep], color=RED, lw=2.6, ls="--", zorder=5)
        badge(ax, (0.14, 0.86), 2, RED)
    else:
        ax.plot([-1, 1], [0, 0], color=RED, lw=2.6, ls="--", zorder=5)
        badge(ax, (-0.8, -0.08), 2, RED)

    # the load
    ax.plot(g.real, g.imag, "o", color=INK, ms=9, zorder=11)
    ax.annotate(f"load  z = {zr:g}{'' if not zi else f' + j{zi:g}'}", (g.real, g.imag), (g.real + 0.06, g.imag + (0.16 if zi else -0.2)),
                fontsize=10, fontweight="bold", color=INK, zorder=12)

    # 3 purple: ruler from the centre to the load
    ax.annotate("", (g.real, g.imag), (0, 0), arrowprops=dict(arrowstyle="-|>", color=PURPLE, lw=2.4, ls="--"), zorder=7)
    mid = g / 2
    badge(ax, (mid.real - 0.05 * np.sin(np.angle(g)) - 0.02, mid.imag + 0.08), 3, PURPLE)

    # 4 orange: protractor angle from the right-hand line
    if abs(ang) > 1:
        ax.add_patch(Arc((0, 0), 0.36, 0.36, theta1=0, theta2=ang, color=ORANGE, lw=2.6, zorder=8))
        ax.plot([0, 0.32], [0, 0], color=ORANGE, lw=2.6, zorder=8)
        a = np.radians(ang / 2)
        badge(ax, (0.27 * np.cos(a) + 0.04, 0.27 * np.sin(a)), 4, ORANGE)
        ax.text(0.23 * np.cos(a) + 0.12, 0.23 * np.sin(a) - 0.1, f"{ang:.0f}°", fontsize=11, color=ORANGE, fontweight="bold")
    else:
        ax.annotate("0°", (0.12, 0), (0.1, -0.14), fontsize=11, color=ORANGE, fontweight="bold")
        badge(ax, (0.03, -0.12), 4, ORANGE)

    # 5 green: VSWR circle through the load, read where it crosses the right side
    ax.add_patch(Circle((0, 0), G, fill=False, ec=GREEN, lw=2.6, ls="--", zorder=6))
    ax.plot(G, 0, "s", color=GREEN, ms=8, zorder=9)
    ax.annotate(f"VSWR = {S:.2g}", (G, 0), (G + 0.12, -0.42), fontsize=11, color=GREEN, fontweight="bold", zorder=12,
                bbox=dict(fc="white", ec="none", pad=1.5),
                arrowprops=dict(arrowstyle="-", color=GREEN, lw=1))
    badge(ax, (-G * 0.72, -G * 0.72), 5, GREEN)

    ax.set_xlim(-1.25, 1.25)
    ax.set_ylim(-1.25, 1.25)
    ax.set_aspect("equal")
    ax.axis("off")
    ax.set_title(title, fontsize=15, fontweight="bold", color=INK, pad=6)

    # the numbered steps under the chart
    for i, (col, line) in enumerate(steps):
        y = -1.42 - 0.17 * i
        ax.text(-1.2, y, str(i + 1), fontsize=11, fontweight="bold", color="white", ha="center", va="center",
                bbox=dict(boxstyle="circle,pad=0.25", fc=col, ec="none"), clip_on=False)
        ax.text(-1.08, y, line, fontsize=11.5, color=INK, va="center", clip_on=False)


def main():
    fig, axs = plt.subplots(1, 2, figsize=(15.5, 11.4))
    fig.patch.set_facecolor("white")
    chart(axs[0], "Real load: 100 Ω on 50 Ω  →  z = 100/50 = 2", (2, 0), [
        (BLUE, "Find the r = 2 circle (it crosses the line at the label 2)."),
        (RED, "Real load, so follow the horizontal line. Where it meets the blue circle = the load."),
        (PURPLE, "Ruler: centre to load = 0.33 (rim = 1).  So |Γ| = 0.33."),
        (ORANGE, "Protractor from the right-hand line: the load is ON the line, right side.  So 0°."),
        (GREEN, "Circle round the centre through the load. Crosses the right side at 2.  VSWR = 2."),
    ], x_arc=False)
    chart(axs[1], "Complex load: 50 + j50 Ω on 50 Ω  →  z = 1 + j1", (1, 1), [
        (BLUE, "Find the r = 1 circle (the one through the centre)."),
        (RED, "Find the +j1 arc (top half, ends at the +j1 label). Where they meet = the load."),
        (PURPLE, "Ruler: centre to load = 0.45.  So |Γ| = 0.45."),
        (ORANGE, "Protractor from the right-hand line up to the ruler: 63°."),
        (GREEN, "Circle round the centre through the load. Crosses the right at 2.6.  VSWR = 2.6."),
    ], x_arc=True)
    fig.text(0.5, 0.965, "Reading a load off the Smith chart: do the coloured steps in order, 1 to 5", ha="center", fontsize=17, fontweight="bold", color=INK)
    fig.text(0.5, 0.012, "The only difference is step 2: a real load sits ON the horizontal line; a complex load sits on its j arc (top half = +j, bottom half = −j).",
             ha="center", fontsize=13, fontweight="bold", color=RED)
    fig.subplots_adjust(left=0.02, right=0.98, top=0.9, bottom=0.29, wspace=0.08)
    OUT.parent.mkdir(exist_ok=True)
    fig.savefig(OUT, dpi=110, facecolor="white")
    print(OUT)


if __name__ == "__main__":
    main()
