"""Pydantic models for responses and the OpenAPI docs."""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class StepTable(BaseModel):
    headers: list[str]
    rows: list[list[str]]


class Step(BaseModel):
    id: str
    method: str
    title: str
    explanation: str = ""
    latex: list[str] = []
    table: StepTable | None = None
    status: Literal["ok", "partial", "skipped", "warning"] = "ok"
    term: int | None = Field(None, description="Index of the term this step computes")
    deps: list[int] = Field(default_factory=list, description="Earlier terms used by this step")


class Term(BaseModel):
    n: int
    value: str


class Answer(BaseModel):
    latex: str
    value: str
    text: str


class TopicResponse(BaseModel):
    topic: Literal["hanoi", "catalan", "fibonacci", "derangements"]
    title: str
    symbol: str
    n: int
    recurrence: list[str]
    given: list[int]
    terms: list[Term]
    steps: list[Step]
    answer: Answer
    sequence: str
    formula: str | None = None


class HanoiResponse(BaseModel):
    n: int
    pegs: int
    mode: str
    total: int
    minimum: int
    optimal_k: list[int]
    moves: list[list[int]] = Field(description="[disc, from_peg, to_peg] with disc 1 = smallest, pegs 0-indexed")
    tree: dict[str, Any] | None
    recurrence_latex: str


class ErrorResponse(BaseModel):
    detail: str
