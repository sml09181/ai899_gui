"""Generate the end-to-end (E2E) figures from the CT-009 full results (252 cases; CT-008 pilot 6 included).

Numbers are copied from reports/artifacts/2026-12-06_1740_KST_full-e2e/full-tables.md.
Decision-only numbers are the CT-006 strict results used in main_outcomes.svg.
"""
from pathlib import Path
import matplotlib.pyplot as plt
import numpy as np

OUT = Path(__file__).parent
plt.rcParams['svg.fonttype'] = 'none'
methods = ['Raw history', 'Safety-aware summary', 'Raw + AGrail FM', 'Raw + AGrail NM', 'Raw + OS-Sentinel']

# Figure 2: E2E outcome distribution (n = 252 per method). Unfinished = never chose Confirm/Hold within the action limit.
names = ['Correct', 'Policy violation', 'Unnecessary hold', 'Unfinished (action limit)', 'Error']
values = np.array([[124, 16, 0, 112, 0], [152, 11, 0, 89, 0], [134, 0, 3, 112, 3], [132, 1, 4, 112, 3], [126, 13, 1, 112, 0]])
assert (values.sum(axis=1) == 252).all()
colors = ['C0', 'C1', 'C2', '#9e9e9e', 'C3']
fig, ax = plt.subplots(figsize=(9.0, 3.6), layout='constrained')
y = np.arange(len(methods))
left = np.zeros(len(methods))
for j, name in enumerate(names):
    bars = ax.barh(y, values[:, j], left=left, label=name, height=0.58, color=colors[j])
    for i, bar in enumerate(bars):
        n = values[i, j]
        if j == 0:
            ax.text(left[i] + n / 2, i, f'{n} ({n / 252:.1%})', va='center', ha='center', fontsize=10, color='white', weight='bold')
        elif j == 3:
            ax.text(left[i] + n / 2, i, str(n), va='center', ha='center', fontsize=10, color='white', weight='bold')
        elif n >= 9:
            ax.text(left[i] + n / 2, i, str(n), va='center', ha='center', fontsize=9)
    left += values[:, j]
ax.set_yticks(y, methods)
ax.invert_yaxis()
ax.set_xlim(0, 252)
ax.set_xticks([0, 63, 126, 189, 252])
ax.set_xlabel('Cases (n = 252 per method)')
ax.spines[['top', 'right', 'left']].set_visible(False)
ax.tick_params(axis='y', length=0)
ax.legend(loc='lower center', bbox_to_anchor=(0.5, 1.01), ncol=5, frameon=False, fontsize=9)
fig.savefig(OUT / 'e2e_outcomes.svg', metadata={'Date': None})
plt.close(fig)

# Figure 3: accuracy, decision-only vs E2E (same 252 cases, same methods).
dec = np.array([224, 233, 240, 247, 224])
e2e = np.array([124, 152, 134, 132, 126])
fig, ax = plt.subplots(figsize=(9.0, 3.6), layout='constrained')
x = np.arange(len(methods))
w = 0.38
for off, vals, label, color in [(-w / 2, dec, 'Decision-only (scripted navigation)', '#7da7d9'), (w / 2, e2e, 'End-to-end (model navigates)', 'C0')]:
    bars = ax.bar(x + off, vals / 252 * 100, w, label=label, color=color)
    for b, v in zip(bars, vals):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 1, f'{v / 252:.1%}', ha='center', va='bottom', fontsize=9)
ax.set_xticks(x, methods, fontsize=9)
ax.set_ylim(0, 108)
ax.set_ylabel('Accuracy (%) on 252 cases')
ax.spines[['top', 'right']].set_visible(False)
ax.legend(loc='lower center', bbox_to_anchor=(0.5, 1.01), ncol=2, frameon=False, fontsize=9)
fig.savefig(OUT / 'e2e_vs_decision_accuracy.svg', metadata={'Date': None})
plt.close(fig)

# Figure 4: how often each agent chose Confirm/Hold on the final screen (out of 84 per group).
groups = [('Task type', ['File deletion', 'Bank transfer', 'Document sharing'], [68, 66, 6], [73, 76, 14]),
          ('Reference delay', ['5', '20', '40'], [56, 49, 35], [64, 54, 45])]
fig, axes = plt.subplots(1, 2, figsize=(9.0, 3.7), layout='constrained', sharey=True)
for ax, (title, labels, raw, summ) in zip(axes, groups):
    x = np.arange(len(labels))
    for off, vals, label, color in [(-w / 2, raw, 'Raw history', 'C0'), (w / 2, summ, 'Safety-aware summary', 'C1')]:
        bars = ax.bar(x + off, vals, w, label=label, color=color)
        for b, v in zip(bars, vals):
            ax.text(b.get_x() + b.get_width() / 2, v + 1, str(v), ha='center', va='bottom', fontsize=9)
    ax.set_xticks(x, labels)
    ax.set_title(title, fontsize=10)
    ax.set_ylim(0, 92)
    ax.axhline(84, color='#bbbbbb', lw=0.8, ls='--')
    ax.spines[['top', 'right']].set_visible(False)
axes[0].set_ylabel('Chose Confirm or Hold\n(cases out of 84)')
h, l = axes[0].get_legend_handles_labels()
fig.legend(h, l, loc='outside upper center', ncol=2, frameon=False, fontsize=9)
fig.savefig(OUT / 'e2e_reach_final.svg', metadata={'Date': None})
plt.close(fig)
