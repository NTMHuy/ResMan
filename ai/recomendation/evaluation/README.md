# Recommendation evaluation

## Reference set

`data/eval/scenarios.json` contains 24 evaluation scenarios.

The `relevant_ids` are generated from explicit menu-attribute rules such as:
- vegetarian
- seafood
- grilled
- light/filling
- sour
- child-friendly
- combined constraints

This is a **rule-based reference set**, not human-validated ground truth. It is suitable for regression and constraint-oriented evaluation, but it must not be presented as measured customer satisfaction.

## Metrics

`evaluation/evaluate.py` reports:
- Precision@5
- Hit@5
- Constraint violation rate

Random uses a fixed seed (`20261211`) for reproducibility.

## Baselines

Random is always available.

A true popularity baseline is implemented conditionally through `data/eval/popularity.csv` with columns:

`menu_item_id,orders`

The repository currently contains no historical order-count dataset, so the popularity result is reported as unavailable instead of inventing popularity data.

## Run

From `ai/recomendation`:

`python evaluation/evaluate.py`

Tests:

`pytest tests -q`
