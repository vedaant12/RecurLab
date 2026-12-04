# RecurLab

**Live site:** https://vedaant12.github.io/RecurLab/ — the static build solves everything in the browser (no backend needed).

An interactive study tool for the four recurrence-relation topics in **Tutorial 11**. Each one is solved step by
step with its recurrence relation, exactly as in the notes.

| Section | Recurrence | Initial values | From the notes |
| --- | --- | --- | --- |
| **Tower of Hanoi** | Tₙ = 2Tₙ₋₁ + 1 | T₀ = 0 | T₃ = 7, T₄ = 15, T₅ = 31, T₆ = 63 (Tₙ = 2ⁿ − 1) |
| **Catalan Numbers** | Cₙ = Σᵢ₌₀ⁿ⁻¹ Cᵢ·Cₙ₋₁₋ᵢ | C₀ = 1 | 1, 1, 2, 5, 14, 42, … |
| **Fibonacci Numbers** | Fₙ = Fₙ₋₁ + Fₙ₋₂ (n ≥ 2) | F₀ = 0, F₁ = 1 | F₆ = 8 |
| **Derangements** | Dₙ = (n−1)(Dₙ₋₁ + Dₙ₋₂) | D₀ = 1, D₁ = 0 | 1, 0, 1, 2, 9, 44 |

Every section has the same three-column layout:

- **Left — notes & controls.** The notes for that topic (typed from the tutorial), the questions from the notes as
  one-click chips (Q1 T₃, Q2 T₄, …, F₆, C₄, D₅), and a control to pick n.
- **Centre — simulation & graphs.**
  - *Tower of Hanoi* keeps the full simulation: animated discs, play/pause/step/scrub/speed, live counters,
    recursion tree, Gray-code table, Sierpinski state graph, a 3–8 peg selector (4+ pegs use Frame–Stewart), classic / adjacent rules for 3 pegs, and
    PNG/GIF export.
  - *All four* get a **"Solving with the recurrence"** card. It shows the computation happening right now and a
    strip of every term, with unknown terms marked "?".
  - *All four* also get a **bar graph** of the sequence. Bars light up as terms are computed; the term just computed
    and the earlier terms the recurrence used are highlighted in different colours. Hanoi also overlays the
    2ⁿ − 1 curve from the notes.
  - *Catalan* also has a graph of the products Cᵢ·Cₖ₋₁₋ᵢ that add up to the current Cₖ.
- **Right — step-by-step solution.** Cards reveal one at a time (Next step / Auto-play / All), with the answer and
  the sequence on top. Export as Markdown or PDF.

Only the recurrence is used to solve. There are no generating functions, characteristic equations or closed
forms; Hanoi's 2ⁿ − 1 appears only as the check from the notes.

## Real-life applications

Every topic ends with a **Real-life application** card (`frontend/src/components/applications/`, backend
`backend/app/applications.py`). Each one counts the real thing by listing or simulating it, compares that with the
recurrence, and shows a green **proved** badge when they agree.

| Topic | Application | Proof shown |
| --- | --- | --- |
| Fibonacci | Climbing n stairs, 1 or 2 at a time | ways listed = F₍ₙ₊₁₎ |
| Catalan | Matching brackets in code (+ live code-editor checker) | strings listed = Cₙ |
| Derangements | Secret Santa draw | valid draws listed = Dₙ; simulation → 1/e |
| Tower of Hanoi | Backup-drive rotation | drive used on day d = disc moved on move d |

## Where the formulas are used in the code

Each recurrence is applied in exactly one loop, marked with a comment banner like this one:

```python
# ==================================================================================
# FORMULA ACTUALLY USED TO SOLVE — Tower of Hanoi recurrence:
#     T(n) = 2 · T(n−1) + 1,  with T(0) = 0
# ==================================================================================
T.append(2 * T[k - 1] + 1)
```

| Topic | Backend (`backend/app/recurrences.py`) | Browser fallback (`frontend/src/lib/recurrences.ts`) |
| --- | --- | --- |
| Tower of Hanoi | `solve_hanoi` | `hanoi()` |
| Catalan numbers | `solve_catalan` | `catalan()` |
| Fibonacci numbers | `solve_fibonacci` | `fibonacci()` |
| Derangements | `solve_derangements` | `derangements()` |

Search either file for `FORMULA ACTUALLY USED TO SOLVE` to jump to all four.

## Folder structure

```
recurlab/
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── main.py          FastAPI app: /solve/{topic}, /hanoi/moves, /topics, /health
│       ├── recurrences.py   the four topics, solved step by step with their recurrences
│       ├── hanoi.py         move generation + recursion tree for the Hanoi simulation
│       ├── schemas.py       response models
│       └── errors.py
├── frontend/
│   ├── package.json, vite.config.ts, tsconfig.json, index.html, .env.example
│   └── src/
│       ├── lib/        topics.ts (notes content), recurrences.ts (offline fallback), hanoi.ts, api.ts, export.ts
│       ├── store/      lab.ts (topic, n, steps revealed), hanoi.ts (simulation clock), ui.ts (theme, sheets)
│       └── components/
│           ├── topics/   NotesPanel, CurrentStep, RecurrenceChart, CatalanTerms, TopicView
│           ├── hanoi/    the Tower of Hanoi simulation (canvas, transport, stats, tree, Gray code, Sierpinski)
│           ├── solver/   StepsPanel, StepCard, PrintView
│           ├── layout/   AppShell, TopBar, Background, ThemeToggle
│           └── ui/       Button, Card, Segmented, Slider, Tex (KaTeX), AnimatedNumber, BottomSheet
├── tests/       pytest: test_recurrences.py (values from the notes + independent checks), test_hanoi.py, test_api.py
└── pytest.ini
```

## Running it

Requirements: **Python 3.10+** and **Node 20+**.

**Backend** (http://localhost:8000, docs at `/docs`):

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend** (http://localhost:5173):

```bash
cd frontend
npm install
npm run dev
```

If port 5173 is already taken, run `npm run dev -- --port 5180`. If the backend isn't running, the frontend solves
everything in the browser; a small "computed locally" label shows when that happens.

**Tests** (from the repo root):

```bash
pytest
```

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: the pytest suite, then a static build of the frontend
(with `VITE_API_URL=""`, so it never calls a backend) published to GitHub Pages.

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/solve/{topic}?n=` | `topic` = `hanoi` · `catalan` · `fibonacci` · `derangements` → recurrence, steps, terms, answer, sequence |
| `GET` | `/hanoi/moves?n=&pegs=&mode=&tree_depth=` | moves `[disc, from, to]` + recursion tree for the simulation |
| `GET` | `/apps/stairs?n=` | Fibonacci application: every way to climb n stairs (1 or 2 at a time) |
| `GET` | `/apps/brackets?n=` · `/apps/brackets/check?expr=` | Catalan application: all balanced bracket strings · code-editor bracket checker |
| `POST` | `/apps/secret-santa` `{names, trials}` | Derangements application: a valid draw, D(n), and a 1/e simulation |
| `GET` | `/apps/backup?drives=&days=` | Hanoi application: backup-rotation schedule checked against the Hanoi moves |
| `GET` | `/topics` | the four topics and their allowed range of n |
| `GET` | `/health` | liveness check |

## Keyboard shortcuts

`space` play/pause · `←` / `→` step back/forward · `Home` reset (Hanoi simulation) · `n` next solution step ·
`a` show all steps · `Esc` close sheets.

## Quick check against the notes

1. Tower of Hanoi → click **Q1 … Q4**: 7, 15, 31, 63 moves; the simulation switches to that many discs.
2. Fibonacci → **Q1 F₆**: 8.
3. Catalan → **Q3 C₄**: 14, built as 1×5 + 1×2 + 2×1 + 5×1.
4. Derangements → **Q4 D₅**: 44, via D₂ = 1, D₃ = 2, D₄ = 9.
