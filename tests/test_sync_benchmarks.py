"""Offline checks for ranking and multilingual coverage."""

import unittest

from scripts.sync_benchmarks import LANGS, language_scores, ranked


class BenchmarkTests(unittest.TestCase):
    """Exercise protocol separation and upstream validation."""

    def test_coverage(self) -> None:
        """Partial and machine-translated tests cannot enter the macro average."""
        rows = [
            dict(model="a", bcp_47=lang, task="mgsm", metric="accuracy",
                 origin="human", score=0.75)
            for lang in LANGS
        ]
        rows.append(dict(rows[0], model="b"))
        rows.append(dict(rows[1], origin="machine"))
        self.assertEqual(language_scores(rows, "mgsm", "accuracy"), [("a", 75)])
        self.assertEqual(language_scores(rows, "mmlu", "accuracy"), [])

    def test_order(self) -> None:
        """ASR average rank is minimized, while quality scores are maximized."""
        raw = [("one", 1), ("three", 3), ("two", 2)]
        self.assertEqual(ranked("asr", raw)[0], ["one", 1])
        self.assertEqual(ranked("speech", raw)[0], ["three", 3])
        with self.assertRaises(ValueError):
            ranked("asr", raw + [("bad", float("nan"))])


if __name__ == "__main__":
    unittest.main()
