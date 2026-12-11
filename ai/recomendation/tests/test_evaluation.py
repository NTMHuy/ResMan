from evaluation.evaluate import hit_at_k, precision_at_k


def test_precision_at_5():
    assert precision_at_k(["a", "b", "c", "d", "e"], {"a", "c"}) == 0.4


def test_hit_at_5():
    assert hit_at_k(["a", "b", "c"], {"c"}) == 1.0
    assert hit_at_k(["a", "b", "c"], {"z"}) == 0.0
