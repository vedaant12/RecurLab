import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json()["status"] == "ok"


def test_topics():
    body = client.get("/topics").json()
    assert set(body) == {"hanoi", "catalan", "fibonacci", "derangements"}


@pytest.mark.parametrize(
    "topic, n, answer, sequence_start",
    [
        ("hanoi", 3, "7", "0, 1, 3, 7"),
        ("catalan", 4, "14", "1, 1, 2, 5, 14"),
        ("fibonacci", 6, "8", "0, 1, 1, 2, 3, 5, 8"),
        ("derangements", 5, "44", "1, 0, 1, 2, 9, 44"),
    ],
)
def test_solve(topic, n, answer, sequence_start):
    res = client.get(f"/solve/{topic}", params={"n": n})
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["answer"]["value"] == answer
    assert body["sequence"].startswith(sequence_start)
    assert body["steps"][0]["method"] in {"notes", "recurrence"}


def test_solve_errors():
    assert client.get("/solve/hanoi", params={"n": 99}).status_code == 422
    assert client.get("/solve/benchmark", params={"n": 3}).status_code == 422
    assert client.get("/solve/hanoi").status_code == 422


def test_hanoi_endpoint():
    body = client.get("/hanoi/moves", params={"n": 3, "pegs": 3}).json()
    assert body["total"] == body["minimum"] == 7
    assert body["moves"][0] == [1, 0, 2]
    fs = client.get("/hanoi/moves", params={"n": 6, "pegs": 4, "mode": "frame-stewart"}).json()
    assert fs["total"] == 17 and fs["optimal_k"]
    assert client.get("/hanoi/moves", params={"n": 11}).status_code == 422


def test_removed_endpoints_are_gone():
    assert client.post("/solve", json={"text": "T(n)=2T(n-1)+1"}).status_code in (404, 405)
    assert client.get("/benchmark").status_code == 404
    assert client.get("/catalan/structures", params={"n": 3}).status_code == 404


# --------------------------------------------------------------------------- real-life applications


def test_app_stairs():
    body = client.get("/apps/stairs", params={"n": 4}).json()
    assert body["ways"] == 5 == body["fibonacci_value"]
    assert len(body["paths"]) == 5


def test_app_brackets_and_checker():
    body = client.get("/apps/brackets", params={"n": 3}).json()
    assert body["count"] == 5
    assert sorted(s for g in body["groups"] for s in g["strings"]) == sorted(["((()))", "(()())", "(())()", "()(())", "()()()"])
    assert client.get("/apps/brackets/check", params={"expr": "f(a[i], {x})"}).json()["valid"]
    bad = client.get("/apps/brackets/check", params={"expr": "(]"}).json()
    assert not bad["valid"] and bad["error_at"] == 1


def test_app_secret_santa():
    res = client.post("/apps/secret-santa", json={"names": ["A", "B", "C", "D"], "trials": 2000, "seed": 7})
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["derangements"] == 9 and body["total"] == 24
    assert all(p["giver"] != p["receiver"] for p in body["assignment"])
    assert len(body["all_valid"]) == 9
    assert client.post("/apps/secret-santa", json={"names": ["A"]}).status_code == 422


def test_app_backup():
    body = client.get("/apps/backup", params={"drives": 3, "days": 8}).json()
    assert "".join(s["name"] for s in body["schedule"]) == "ABACABAC"
    assert body["hanoi_sequence"] == ["A", "B", "A", "C", "A", "B", "A"]
    assert body["matches_hanoi"]


def test_hanoi_eight_pegs():
    body = client.get("/hanoi/moves", params={"n": 10, "pegs": 8, "mode": "frame-stewart"}).json()
    assert body["pegs"] == 8 and body["total"] == body["minimum"]
