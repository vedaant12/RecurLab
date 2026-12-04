import pytest

from app.applications import _balanced, _derangements_of, backup_rotation, brackets, secret_santa, stairs
from app.recurrences import solve_topic


@pytest.mark.parametrize("n", range(1, 11))
def test_stairs_is_fibonacci(n):
    res = stairs(n)
    assert res["ways"] == len(res["paths"]) == int(solve_topic("fibonacci", n + 1)["answer"]["value"])
    assert all(sum(p) == n for p in res["paths"])


@pytest.mark.parametrize("n", range(0, 7))
def test_brackets_is_catalan(n):
    strings = _balanced(n)
    assert len(strings) == len(set(strings)) == brackets(n)["count"] == int(solve_topic("catalan", n)["answer"]["value"])


@pytest.mark.parametrize("n", range(2, 7))
def test_secret_santa_is_derangements(n):
    all_valid = _derangements_of(n)
    assert len(all_valid) == secret_santa([str(i) for i in range(n)], trials=10, seed=0)["derangements"]
    assert len(all_valid) == int(solve_topic("derangements", n)["answer"]["value"])


def test_secret_santa_converges_to_one_over_e():
    res = secret_santa([str(i) for i in range(10)], trials=50_000, seed=1)
    assert abs(res["simulated_rate"] - res["one_over_e"]) < 0.01


@pytest.mark.parametrize("drives", range(2, 9))
def test_backup_matches_hanoi(drives):
    res = backup_rotation(drives, 2**drives - 1)
    assert res["matches_hanoi"]
    assert res["hanoi_moves"] == 2**drives - 1
    assert res["oldest_backup_days"] == 2 ** (drives - 1) - 1 or drives == 2
