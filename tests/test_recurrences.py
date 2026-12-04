"""The four tutorial topics: values must match the handwritten notes and independent checks."""

from math import comb, factorial

import pytest

from app.errors import SolverError
from app.recurrences import solve_topic


def values(topic, n):
    return [int(t["value"]) for t in solve_topic(topic, n)["terms"]]


# ------------------------------------------------------------------ values from the notes


@pytest.mark.parametrize("n, moves", [(3, 7), (4, 15), (5, 31), (6, 63)])
def test_hanoi_questions_from_notes(n, moves):
    res = solve_topic("hanoi", n)
    assert res["answer"]["value"] == str(moves)


def test_fibonacci_f6_from_notes():
    assert values("fibonacci", 6) == [0, 1, 1, 2, 3, 5, 8]


def test_catalan_terms_from_notes():
    assert values("catalan", 5) == [1, 1, 2, 5, 14, 42]


def test_derangement_terms_from_notes():
    assert values("derangements", 5) == [1, 0, 1, 2, 9, 44]


# ------------------------------------------------------------------ independent checks


def test_hanoi_matches_2_pow_n_minus_1():
    assert values("hanoi", 30) == [2**k - 1 for k in range(31)]


def test_catalan_matches_binomial_formula():
    assert values("catalan", 15) == [comb(2 * k, k) // (k + 1) for k in range(16)]


def test_derangements_match_inclusion_exclusion():
    def d(k):
        return sum((-1) ** j * factorial(k) // factorial(j) for j in range(k + 1))

    assert values("derangements", 20) == [d(k) for k in range(21)]


def test_fibonacci_identity():
    f = values("fibonacci", 50)
    assert all(f[k] == f[k - 1] + f[k - 2] for k in range(2, 51))
    assert f[50] == 12586269025


# ------------------------------------------------------------------ structure of the steps


@pytest.mark.parametrize("topic", ["hanoi", "catalan", "fibonacci", "derangements"])
def test_steps_reference_terms_and_dependencies(topic):
    res = solve_topic(topic, 6)
    computes = [s for s in res["steps"] if s["method"] == "compute"]
    first = {"hanoi": 1, "catalan": 1, "fibonacci": 2, "derangements": 2}[topic]
    assert [s["term"] for s in computes] == list(range(first, 7))
    for s in computes:
        assert s["deps"] and all(d < s["term"] for d in s["deps"])
    assert res["steps"][-1]["method"] == "answer"


def test_dependencies_follow_each_recurrence():
    deps = {s["term"]: s["deps"] for s in solve_topic("catalan", 4)["steps"] if s["method"] == "compute"}
    assert deps[4] == [0, 1, 2, 3]
    deps = {s["term"]: s["deps"] for s in solve_topic("derangements", 4)["steps"] if s["method"] == "compute"}
    assert deps[4] == [3, 2]
    deps = {s["term"]: s["deps"] for s in solve_topic("hanoi", 4)["steps"] if s["method"] == "compute"}
    assert deps[4] == [3]


def test_catalan_step_shows_products_like_the_notes():
    step = next(s for s in solve_topic("catalan", 3)["steps"] if s["term"] == 3 and s["method"] == "compute")
    assert step["latex"][0] == "C_{3} = C_{0}C_{2} + C_{1}C_{1} + C_{2}C_{0}"
    assert step["latex"][1].endswith(r"1\times2 + 1\times1 + 2\times1")


@pytest.mark.parametrize("topic, n", [("fibonacci", 0), ("fibonacci", 1), ("derangements", 0), ("derangements", 1), ("catalan", 0), ("hanoi", 0)])
def test_initial_values(topic, n):
    res = solve_topic(topic, n)
    assert len(res["terms"]) == n + 1
    assert res["answer"]["value"] == {"fibonacci": ["0", "1"], "derangements": ["1", "0"], "catalan": ["1"], "hanoi": ["0"]}[topic][n]


@pytest.mark.parametrize("topic, n", [("hanoi", 31), ("catalan", 16), ("fibonacci", -1), ("derangements", 21), ("nope", 3)])
def test_out_of_range(topic, n):
    with pytest.raises(SolverError):
        solve_topic(topic, n)
