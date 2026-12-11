"""Reproducible evaluation for the ResMan recommendation engine.

This evaluator deliberately distinguishes:
- rule-based reference sets from human-validated ground truth;
- Random baseline from a real popularity baseline;
- metric computation from product claims.

Run from ai/recomendation:
    python evaluation/evaluate.py
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path
from typing import Callable

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
DATA = ROOT / "data"
sys.path.insert(0, str(SRC / "recommenders"))

from preferences import Matrix  # noqa: E402
from scoring import recommend  # noqa: E402


MATRIX = DATA / "processed" / "resman_menu_feature_matrix_v7.csv"
SCENARIOS = DATA / "eval" / "scenarios.json"
POPULARITY = DATA / "eval" / "popularity.csv"
K = 5
SEED = 20261211


def precision_at_k(recommended: list[str], relevant: set[str], k: int = K) -> float:
    top = recommended[:k]
    return sum(item in relevant for item in top) / max(len(top), 1)


def hit_at_k(recommended: list[str], relevant: set[str], k: int = K) -> float:
    return 1.0 if any(item in relevant for item in recommended[:k]) else 0.0


def constraint_violation_rate(matrix: Matrix, scenarios: list[dict], results: dict[str, list[str]]) -> float:
    violations = 0
    total = 0
    for scenario in scenarios:
        survey = scenario.get("survey") or {}
        answers = survey.get("answers", {})
        avoid = {key for key, value in answers.items() if value is False and not key.startswith("audience_")}
        vegetarian = answers.get("audience_vegetarian") is True
        for item_id in results[scenario["scenario_id"]][:K]:
            total += 1
            row = matrix.rows[item_id]
            bad = any(row.get(attr, 0) == 1 for attr in avoid)
            if vegetarian and row.get("audience_vegetarian", 0) != 1:
                bad = True
            violations += int(bad)
    return violations / max(total, 1)


def eligible_ids(matrix: Matrix, scenario: dict) -> list[str]:
    answers = (scenario.get("survey") or {}).get("answers", {})
    avoid = {key for key, value in answers.items() if value is False and not key.startswith("audience_")}
    vegetarian = answers.get("audience_vegetarian") is True
    ordered = {x.split(":")[0].strip() for x in scenario.get("ordered", "").split(";") if x.strip()}
    ids = []
    for item_id, row in matrix.rows.items():
        if row["availability_status"] != "active" or item_id in ordered:
            continue
        if any(row.get(attr, 0) == 1 for attr in avoid):
            continue
        if vegetarian and row.get("audience_vegetarian", 0) != 1:
            continue
        ids.append(item_id)
    return ids


def load_popularity() -> dict[str, float] | None:
    if not POPULARITY.exists():
        return None
    import csv

    scores: dict[str, float] = {}
    with POPULARITY.open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            scores[row["menu_item_id"]] = float(row["orders"])
    return scores


def evaluate() -> dict:
    matrix = Matrix(str(MATRIX))
    payload = json.loads(SCENARIOS.read_text(encoding="utf-8"))
    scenarios = payload["scenarios"]
    rng = random.Random(SEED)

    resman_results: dict[str, list[str]] = {}
    random_results: dict[str, list[str]] = {}
    resman_precision: list[float] = []
    resman_hit: list[float] = []
    random_precision: list[float] = []
    random_hit: list[float] = []

    popularity_scores = load_popularity()
    popularity_results: dict[str, list[str]] = {}
    popularity_precision: list[float] = []
    popularity_hit: list[float] = []

    for scenario in scenarios:
        relevant = set(scenario["relevant_ids"])
        result = recommend(
            matrix,
            [],
            scenario.get("survey"),
            k=K,
        )
        resman_ids = [item["menu_item_id"] for item in result["recommendations"]]
        # recommend() returns no items for some audience-only combinations when the
        # matrix cannot infer enough signal; this is an observed product behavior.
        resman_results[scenario["scenario_id"]] = resman_ids
        resman_precision.append(precision_at_k(resman_ids, relevant))
        resman_hit.append(hit_at_k(resman_ids, relevant))

        candidates = eligible_ids(matrix, scenario)
        rng.shuffle(candidates)
        random_ids = candidates[:K]
        random_results[scenario["scenario_id"]] = random_ids
        random_precision.append(precision_at_k(random_ids, relevant))
        random_hit.append(hit_at_k(random_ids, relevant))

        if popularity_scores is not None:
            popularity_ids = sorted(
                candidates,
                key=lambda item_id: (-popularity_scores.get(item_id, 0), item_id),
            )[:K]
            popularity_results[scenario["scenario_id"]] = popularity_ids
            popularity_precision.append(precision_at_k(popularity_ids, relevant))
            popularity_hit.append(hit_at_k(popularity_ids, relevant))

    result = {
        "dataset_size": len(scenarios),
        "reference_type": payload.get("reference_policy"),
        "k": K,
        "random_seed": SEED,
        "resman": {
            "precision_at_5": sum(resman_precision) / len(resman_precision),
            "hit_at_5": sum(resman_hit) / len(resman_hit),
            "constraint_violation_rate": constraint_violation_rate(matrix, scenarios, resman_results),
        },
        "random": {
            "precision_at_5": sum(random_precision) / len(random_precision),
            "hit_at_5": sum(random_hit) / len(random_hit),
            "constraint_violation_rate": constraint_violation_rate(matrix, scenarios, random_results),
        },
        "popularity": None,
        "limitations": [
            "Reference sets are rule-based and have not been human-validated.",
            "No historical menu-order dataset exists in the repository, so a real popularity baseline cannot be reported.",
            "Metrics measure agreement with the reference rules, not real-world customer satisfaction or conversion.",
        ],
    }

    if popularity_scores is not None:
        result["popularity"] = {
            "precision_at_5": sum(popularity_precision) / len(popularity_precision),
            "hit_at_5": sum(popularity_hit) / len(popularity_hit),
            "constraint_violation_rate": constraint_violation_rate(matrix, scenarios, popularity_results),
        }

    return result


if __name__ == "__main__":
    print(json.dumps(evaluate(), ensure_ascii=False, indent=2))
