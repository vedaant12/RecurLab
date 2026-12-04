import pytest

from app.hanoi import (
    frame_stewart,
    frame_stewart_closed,
    frame_stewart_ks,
    fs4_closed,
    generate_moves,
)


def simulate(n, pegs, moves):
    stacks = [list(range(n, 0, -1))] + [[] for _ in range(pegs - 1)]
    for disc, a, b in moves:
        assert stacks[a] and stacks[a][-1] == disc, "moved disc must be on top"
        assert not stacks[b] or stacks[b][-1] > disc, "cannot place on a smaller disc"
        stacks[b].append(stacks[a].pop())
    return stacks


@pytest.mark.parametrize("n", range(1, 11))
def test_classic_moves(n):
    res = generate_moves(n, 3, "classic")
    assert len(res.moves) == 2**n - 1 == res.minimum
    assert simulate(n, 3, res.moves)[2] == list(range(n, 0, -1))
    # Ruler sequence: move i moves disc (number of trailing zeros of i) + 1.
    for i, (disc, _a, _b) in enumerate(res.moves, start=1):
        assert disc == (i & -i).bit_length()


@pytest.mark.parametrize("n", range(1, 8))
def test_adjacent_moves(n):
    res = generate_moves(n, 3, "adjacent")
    assert len(res.moves) == 3**n - 1
    assert all(abs(a - b) == 1 for _d, a, b in res.moves)
    assert simulate(n, 3, res.moves)[2] == list(range(n, 0, -1))


@pytest.mark.parametrize("pegs", [4, 5, 6, 7, 8])
@pytest.mark.parametrize("n", range(1, 11))
def test_frame_stewart_moves(n, pegs):
    res = generate_moves(n, pegs, "frame-stewart")
    assert len(res.moves) == frame_stewart(n, pegs)
    assert simulate(n, pegs, res.moves)[pegs - 1] == list(range(n, 0, -1))


def test_frame_stewart_known_values():
    assert [frame_stewart(k, 4) for k in range(1, 11)] == [1, 3, 5, 9, 13, 17, 25, 33, 41, 49]
    assert frame_stewart_ks(5, 4) == [2, 3]
    assert all(fs4_closed(k) == frame_stewart(k, 4) for k in range(60))
    for p in (4, 5, 6):
        assert all(frame_stewart_closed(k, p) == frame_stewart(k, p) for k in range(40))


def test_recursion_tree_ranges_cover_moves():
    res = generate_moves(5, 3, "classic", tree_depth=10)
    tree = res.tree
    assert tree["start"] == 0 and tree["end"] == 31
    left, right = tree["children"]
    assert (left["start"], left["end"]) == (0, 15)
    assert (right["start"], right["end"]) == (16, 31)


def test_tree_depth_limit():
    res = generate_moves(10, 3, "classic", tree_depth=2)

    def depth(node):
        return 1 + max((depth(c) for c in node["children"]), default=0)

    assert depth(res.tree) == 3
