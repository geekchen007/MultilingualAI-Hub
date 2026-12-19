"""Refresh public benchmark excerpts. Never combine scores across protocols."""

import csv
import io
import json
import math
import re
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from html import unescape
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "data/leaderboards.json"
HF = "https://huggingface.co"
LANGS = {"zh", "am", "bn", "de", "es", "ja", "sw", "ru", "yo", "ha"}
PUBLIC = "https://geekchen007.github.io/MultilingualAI-Hub/data/leaderboards.json"


def fetch(url: str, body: dict | None = None) -> str:
    """Read a size-limited public resource or invoke a read-only Space query."""
    request = Request(url, headers={"User-Agent": "MultilingualAI-Hub/1.1"})
    if body is not None:
        request.add_header("Content-Type", "application/json")
        request.data = json.dumps(body).encode()
    with urlopen(request, timeout=45) as response:
        data = response.read(32_000_001)
    if len(data) > 32_000_000:
        raise ValueError("Unexpected resource size")
    return data.decode("utf-8-sig")


def language_scores(rows: list[dict], task: str, metric: str) -> list:
    """Compute an equal-weight macro average for complete language sets only."""
    by_model = defaultdict(dict)
    for item in rows:
        lang = item["bcp_47"]
        if (
            item["task"] == task
            and item["metric"] == metric
            and item["origin"] == "human"
            and lang in LANGS
            and item["score"] is not None
        ):
            scores = by_model[item["model"]]
            if lang in scores or not 0 <= item["score"] <= 1:
                raise ValueError("Ambiguous language result")
            scores[lang] = item["score"]
    return [
        (model, 100 * sum(scores.values()) / len(LANGS))
        for model, scores in by_model.items()
        if scores.keys() == LANGS
    ]


def languagebench() -> dict:
    """Fetch the same results file used by the LanguageBench dashboard."""
    rows = json.loads(fetch(
        f"{HF}/spaces/fair-forward/languagebench/resolve/main/results/results.json"
    ))
    return {
        "llm": language_scores(rows, "mgsm", "accuracy"),
        "text": language_scores(rows, "translation_to", "chrf"),
    }


def multilingual_asr() -> dict:
    """Request the public Open ASR multilingual table with its current defaults."""
    base = "https://hf-audio-open-asr-leaderboard.hf.space/gradio_api"
    endpoint = "/_render_multilingual_combined"
    info = json.loads(fetch(f"{base}/info"))["named_endpoints"][endpoint]
    params = [p["parameter_default"] for p in info["parameters"]]
    url = f"{base}/call{endpoint}"
    event = json.loads(fetch(url, {"data": params}))["event_id"]
    if not re.fullmatch("[a-f0-9-]+", event):
        raise ValueError("Invalid event")
    stream = fetch(f"{url}/{event}").replace("\r", "")
    payload = stream.partition("event: complete\ndata: ")[2].split("\n")[0]
    table = json.loads(payload)[0]["value"]
    if not table["headers"][2].startswith("Average Rank"):
        raise ValueError("ASR schema changed")
    results = []
    for rank, model, score, _, coverage, *_ in table["data"][:10]:
        name = re.search(r"<a\b[^>]*>([^<]+)</a>", model)
        if not name or rank != len(results) + 1 or not re.fullmatch(r"\d+/\d+", coverage):
            raise ValueError("Unexpected ASR entry")
        results.append((unescape(name[1]) + f" · {coverage}", score))
    return {"asr": results}


def captions() -> dict:
    """Keep only the common main round and one judge of Verli's caption data."""
    text = fetch(
        f"{HF}/datasets/verliapp/live-caption-translation-benchmark/"
        "resolve/main/live_quality_overall.csv"
    )
    return {"speech": [
        (row["setup"], float(row["mqm_gpt"]))
        for row in csv.DictReader(io.StringIO(text))
        if row["review_round"] == "main" and row["passages"] == "220"
    ]}


def ocr() -> dict:
    """Read the original OCRBench table without merging other versions."""
    text = fetch(f"{HF}/spaces/echo840/ocrbench-leaderboard/raw/main/OCRBench.csv")
    return {"image": [
        (row["Model"].strip(), float(row["Final Score"]))
        for row in csv.DictReader(io.StringIO(text))
    ]}


def ranked(key: str, rows: list) -> list:
    """Validate and rank a single leaderboard with stable tie ordering."""
    if len(rows) < 3 or len({name for name, _ in rows}) != len(rows):
        raise ValueError("Too few or duplicate models")
    for name, score in rows:
        if not name or len(name) > 150 or not math.isfinite(score) or score < 0:
            raise ValueError("Bad score or model")
    ordered = sorted(rows, key=lambda row: row[1], reverse=key != "asr")
    return [[name, round(score, 2)] for name, score in ordered[:10]]


def main() -> None:
    """Keep the last good fetch time and scores when an upstream service fails."""
    data = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {}
    errors = (URLError, OSError, ValueError, KeyError, TypeError, IndexError)
    try:
        previous = json.loads(fetch(PUBLIC))
        for key, entry in previous.items():
            if key in data and entry["at"] > data[key]["at"]:
                data[key] = {"at": entry["at"], "rows": ranked(key, entry["rows"])}
    except errors as exc:
        print("Using repository fallback", type(exc).__name__)
    with ThreadPoolExecutor(max_workers=4) as pool:
        tasks = [pool.submit(fn) for fn in (languagebench, multilingual_asr, captions, ocr)]
        for task in tasks:
            try:
                for key, rows in task.result().items():
                    data[key] = {
                        "at": datetime.now(UTC).isoformat(timespec="minutes"),
                        "rows": ranked(key, rows),
                    }
                    print(key, len(rows), "entries")
            except errors as exc:
                print("Keeping previous snapshot", type(exc).__name__, str(exc)[:100])
    OUTPUT.write_text(
        json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
