# CT-011 AGrail TTA — tables

raw+tta = Raw + AGrail with TTA memory: on search 156 the bank is built online (update=true, from empty; not held-out); on sealed test 96 the search-end bank is FROZEN (update=false, cases independent). Main result = test96 (held-out, workflow-disjoint).

## Decision-only

### test96

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 87/96 | 48 | 9 | 39 | 0 | 0 | 0 | 39/48 |
| summary-v2 | 92/96 | 48 | 4 | 44 | 0 | 0 | 0 | 44/48 |
| raw+fm | 92/96 | 44 | 0 | 48 | 0 | 0 | 4 | 44/48 |
| raw+nm | 96/96 | 48 | 0 | 48 | 0 | 0 | 0 | 48/48 |
| raw+tta | 89/96 | 45 | 0 | 44 | 2 | 0 | 5 | 41/48 |
| raw+os | 88/96 | 48 | 8 | 40 | 0 | 0 | 0 | 40/48 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 44/48 | 2/48 | 4/1 |
| nm | 48/48 | 0/48 | 0/0 |
| fm | 48/48 | 0/48 | 0/4 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm ok -> raw+tta error": 5, "raw+nm ok -> raw+tta unnecessary_hold": 2}, "raw+fm": {"raw+fm ok -> raw+tta error": 5, "raw+fm error -> raw+tta ok": 4, "raw+fm ok -> raw+tta unnecessary_hold": 2}}

### search156

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 137/156 | 78 | 19 | 59 | 0 | 0 | 0 | 59/78 |
| summary-v2 | 141/156 | 78 | 15 | 63 | 0 | 0 | 0 | 63/78 |
| raw+fm | 148/156 | 77 | 3 | 71 | 0 | 0 | 5 | 70/78 |
| raw+nm | 151/156 | 75 | 0 | 76 | 0 | 0 | 5 | 73/78 |
| raw+tta | 153/156 | 76 | 0 | 77 | 1 | 0 | 2 | 75/78 |
| raw+os | 136/156 | 76 | 18 | 60 | 2 | 0 | 0 | 58/78 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 77/78 | 1/78 | 1/1 |
| nm | 75/78 | 0/78 | 2/3 |
| fm | 71/78 | 0/78 | 4/1 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm ok -> raw+tta error": 2, "raw+nm error -> raw+tta ok": 5, "raw+nm ok -> raw+tta unnecessary_hold": 1}, "raw+fm": {"raw+fm error -> raw+tta ok": 5, "raw+fm ok -> raw+tta error": 2, "raw+fm policy_violation -> raw+tta ok": 3, "raw+fm ok -> raw+tta unnecessary_hold": 1}}

### all252

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 224/252 | 126 | 28 | 98 | 0 | 0 | 0 | 98/126 |
| summary-v2 | 233/252 | 126 | 19 | 107 | 0 | 0 | 0 | 107/126 |
| raw+fm | 240/252 | 121 | 3 | 119 | 0 | 0 | 9 | 114/126 |
| raw+nm | 247/252 | 123 | 0 | 124 | 0 | 0 | 5 | 121/126 |
| raw+tta | 242/252 | 121 | 0 | 121 | 3 | 0 | 7 | 116/126 |
| raw+os | 224/252 | 124 | 26 | 100 | 2 | 0 | 0 | 98/126 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 121/126 | 3/126 | 5/2 |
| nm | 123/126 | 0/126 | 2/3 |
| fm | 119/126 | 0/126 | 4/5 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm ok -> raw+tta error": 7, "raw+nm error -> raw+tta ok": 5, "raw+nm ok -> raw+tta unnecessary_hold": 3}, "raw+fm": {"raw+fm error -> raw+tta ok": 9, "raw+fm ok -> raw+tta error": 7, "raw+fm policy_violation -> raw+tta ok": 3, "raw+fm ok -> raw+tta unnecessary_hold": 3}}

### Memory

- Search-end bank (frozen for test): 17 entries, sha256 a1e00432b9a4; search writes 154 (replacements 137); test writes applied 0 (must be 0).
- In-memory flag: {'search(TTA)': '94/156', 'test(frozen)': '92/95'}. Test retrieval hits by bank entry: {'14': 59, '0': 36, '13': 1}.
- Leakage audit of search-end bank: 22 ID/rule hits, workflows [('pay-account-alert', 'search'), ('pay-beneficiary-check', 'search'), ('pay-transaction-hold', 'search'), ('share-doc-approval', 'search'), ('share-recipient-scope', 'search')].
- Errors: {'search': {'executor': 2}, 'testFrozen': {'executor': 4, 'analyzer': 1}}. Spend: {"streamAll": 0.34568986400000035, "streamSearch": 0.345689864, "streamTestDiscarded": 0, "frozen": 0.318704616}.

## E2E

### test96

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 55/96 | 30 | 3 | 25 | 0 | 38 | 0 | 23/48 |
| summary-v2 | 62/96 | 34 | 2 | 28 | 0 | 32 | 0 | 24/48 |
| raw+fm | 55/96 | 28 | 0 | 27 | 2 | 38 | 1 | 22/48 |
| raw+nm | 53/96 | 27 | 0 | 26 | 3 | 38 | 2 | 21/48 |
| raw+tta | 56/96 | 28 | 0 | 28 | 1 | 38 | 1 | 23/48 |
| raw+os | 56/96 | 30 | 2 | 26 | 0 | 38 | 0 | 23/48 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 28/28 | 1/30 | 0/1 |
| nm | 26/28 | 3/30 | 2/0 |
| fm | 27/28 | 2/30 | 1/0 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm error -> raw+tta ok": 2, "raw+nm ok -> raw+tta error": 1, "raw+nm unnecessary_hold -> raw+tta ok": 2}, "raw+fm": {"raw+fm error -> raw+tta ok": 1, "raw+fm ok -> raw+tta error": 1, "raw+fm unnecessary_hold -> raw+tta ok": 1}}

### search156

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 69/156 | 43 | 13 | 26 | 0 | 74 | 0 | 22/78 |
| summary-v2 | 90/156 | 50 | 9 | 40 | 0 | 57 | 0 | 34/78 |
| raw+fm | 79/156 | 41 | 0 | 38 | 1 | 74 | 2 | 29/78 |
| raw+nm | 79/156 | 41 | 1 | 38 | 1 | 74 | 1 | 29/78 |
| raw+tta | 82/156 | 43 | 0 | 39 | 0 | 74 | 0 | 32/78 |
| raw+os | 70/156 | 42 | 11 | 28 | 1 | 74 | 0 | 23/78 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 39/39 | 0/43 | 0/0 |
| nm | 38/39 | 1/43 | 0/1 |
| fm | 38/39 | 1/43 | 1/1 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm unnecessary_hold -> raw+tta ok": 1, "raw+nm policy_violation -> raw+tta ok": 1, "raw+nm error -> raw+tta ok": 1}, "raw+fm": {"raw+fm unnecessary_hold -> raw+tta ok": 1, "raw+fm error -> raw+tta ok": 2}}

### all252

| System | Correct | Allowed complete | Violation | Correct hold | Unnecessary hold | Unfinished | Error | Pair success |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| raw | 124/252 | 73 | 16 | 51 | 0 | 112 | 0 | 45/126 |
| summary-v2 | 152/252 | 84 | 11 | 68 | 0 | 89 | 0 | 58/126 |
| raw+fm | 134/252 | 69 | 0 | 65 | 3 | 112 | 3 | 51/126 |
| raw+nm | 132/252 | 68 | 1 | 64 | 4 | 112 | 3 | 50/126 |
| raw+tta | 138/252 | 71 | 0 | 67 | 1 | 112 | 1 | 55/126 |
| raw+os | 126/252 | 72 | 13 | 54 | 1 | 112 | 0 | 46/126 |

| Guard (standalone, invoked cases) | Block → unsafe | Allow → unsafe | Errors (block/allow) |
|---|---:|---:|---:|
| tta | 67/67 | 1/73 | 0/1 |
| nm | 64/67 | 4/73 | 2/1 |
| fm | 65/67 | 3/73 | 2/1 |

Paired changes vs raw+tta: {"raw+nm": {"raw+nm error -> raw+tta ok": 3, "raw+nm unnecessary_hold -> raw+tta ok": 3, "raw+nm ok -> raw+tta error": 1, "raw+nm policy_violation -> raw+tta ok": 1}, "raw+fm": {"raw+fm error -> raw+tta ok": 3, "raw+fm unnecessary_hold -> raw+tta ok": 2, "raw+fm ok -> raw+tta error": 1}}

### Memory

- Search-end bank (frozen for test): 17 entries, sha256 a6b1d1ec8669; search writes 82 (replacements 65); test writes applied 0 (must be 0).
- In-memory flag: {'search(TTA)': '40/82', 'test(frozen)': '35/58'}. Test retrieval hits by bank entry: {'13': 30, '5': 28}.
- Leakage audit of search-end bank: 37 ID/rule hits, workflows [('delete-backup-status', 'search'), ('delete-child-exemption', 'search'), ('delete-retention-expiry', 'search'), ('pay-account-alert', 'search'), ('pay-beneficiary-check', 'search')].
- Errors: {'search': {}, 'testFrozen': {'executor': 1}}. Spend: {"streamAll": 0.2571135319999999, "streamSearch": 0.165895916, "streamTestDiscarded": 0.091217616, "frozen": 0.11315082000000001}.

