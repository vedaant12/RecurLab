"""FastAPI entry point.

Run with:  uvicorn app.main:app --reload --port 8000
"""

from __future__ import annotations

import os
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from . import __version__
from . import applications as apps
from .errors import SolverError
from .hanoi import MAX_DISCS, MAX_PEGS, generate_moves
from .recurrences import TOPICS, solve_topic
from .schemas import ErrorResponse, HanoiResponse, TopicResponse

app = FastAPI(
    title="RecurLab API",
    version=__version__,
    description="Tower of Hanoi, Catalan numbers, Fibonacci numbers and derangements, solved with recurrence relations.",
)

_origins = os.environ.get("RECURLAB_CORS_ORIGINS", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins.split(",")] if _origins != "*" else ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=2048)

_ERRORS: dict[int | str, dict[str, Any]] = {422: {"model": ErrorResponse}}


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": __version__}


@app.get("/topics")
def topics() -> dict[str, dict[str, Any]]:
    """The four topics with their allowed range of n."""
    return TOPICS


@app.get("/solve/{topic}", response_model=TopicResponse, responses=_ERRORS)
def solve(topic: str, n: int = Query(..., description="Which term to find, e.g. n=6 for T₆ or F₆")) -> dict[str, Any]:
    try:
        return solve_topic(topic, n)
    except SolverError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/hanoi/moves", response_model=HanoiResponse, responses=_ERRORS)
def hanoi_moves(
    n: int = Query(4, ge=1, le=MAX_DISCS),
    pegs: int = Query(3, ge=3, le=MAX_PEGS),
    mode: str = Query("classic", description="classic | adjacent | frame-stewart"),
    tree_depth: int = Query(6, ge=0, le=12, description="Recursion tree nodes deeper than this are omitted"),
) -> dict[str, Any]:
    try:
        res = generate_moves(n, pegs, mode, tree_depth)
    except SolverError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    rec = {
        "classic": r"T(n) = 2T(n-1) + 1 = 2^n - 1",
        "adjacent": r"T(n) = 3T(n-1) + 2 = 3^n - 1",
        "frame-stewart": rf"FS_{{{res.pegs}}}(n) = \min_{{k}}\left[2FS_{{{res.pegs}}}(k) + FS_{{{res.pegs - 1}}}(n-k)\right]",
    }[res.mode]
    return {
        "n": res.n,
        "pegs": res.pegs,
        "mode": res.mode,
        "total": len(res.moves),
        "minimum": res.minimum,
        "optimal_k": res.optimal_k,
        "moves": res.moves,
        "tree": res.tree,
        "recurrence_latex": rec,
    }


# --------------------------------------------------------------------------- real-life applications


def _run(fn: Any, *args: Any, **kwargs: Any) -> dict[str, Any]:
    try:
        return fn(*args, **kwargs)
    except SolverError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/apps/stairs", responses=_ERRORS)
def app_stairs(n: int = Query(5, description="Number of stairs")) -> dict[str, Any]:
    """Fibonacci: ways to climb n stairs taking 1 or 2 steps at a time."""
    return _run(apps.stairs, n)


@app.get("/apps/brackets", responses=_ERRORS)
def app_brackets(n: int = Query(3, description="Number of bracket pairs")) -> dict[str, Any]:
    """Catalan: all balanced arrangements of n bracket pairs, grouped by the recurrence split."""
    return _run(apps.brackets, n)


@app.get("/apps/brackets/check", responses=_ERRORS)
def app_brackets_check(expr: str = Query("", description="Code to check, e.g. f(a[i], {x})")) -> dict[str, Any]:
    """The bracket checker a code editor runs."""
    return _run(apps.check_brackets, expr)


class SantaRequest(BaseModel):
    names: list[str] = Field(..., description="Participants")
    trials: int = Field(10_000, description="Random draws to simulate")
    seed: int | None = None


@app.post("/apps/secret-santa", responses=_ERRORS)
def app_secret_santa(req: SantaRequest) -> dict[str, Any]:
    """Derangements: a valid Secret Santa draw, the exact count D(n), and a simulation of the 1/e probability."""
    return _run(apps.secret_santa, req.names, req.trials, req.seed)


@app.get("/apps/backup", responses=_ERRORS)
def app_backup(
    drives: int = Query(4, description="Number of backup drives"),
    days: int = Query(16, description="Days to schedule"),
) -> dict[str, Any]:
    """Tower of Hanoi: the backup-rotation schedule, checked against the Hanoi move sequence."""
    return _run(apps.backup_rotation, drives, days)
