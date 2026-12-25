"""Runs the evals and writes evals/results/latest.json and latest.md.

    uv run --env-file .env python -m evals.run                 # everything (about 20 minutes on the free tier)
    uv run --env-file .env python -m evals.run --traps         # only the attacks on the server (seconds, no AI)
    uv run --env-file .env python -m evals.run --only 1,5,swap # some conversations, printed but not saved
    uv run --env-file .env python -m evals.run --recheck evals/results/first-run.json   # check old replies again
"""

import argparse
import asyncio
import json
import logging
import subprocess
import sys
from datetime import datetime
from pathlib import Path

from api.agent.brain import brain_from_settings
from api.config import IST, mcp_url
from evals.cases import EXTRA, Case, sample_intents
from evals.conversation import converse
from evals.grade import outcome, problem, violations
from evals.meter import Meter
from evals.replies import reply_problems
from evals.report import passed, summarise, to_markdown
from evals.traps import run_traps

RESULTS = Path(__file__).parent / "results"


async def run_case(case: Case, meter: Meter) -> dict:
    brain = brain_from_settings()
    for model in brain.models:
        model.callbacks = [meter]
    before = meter.totals()
    run = await converse(brain, meter, case)
    used = {name: value - before[name] for name, value in meter.totals().items()}
    why = problem(case, run)
    result = {
        "id": case.id, "text": case.text, "profile": case.profile,
        "possible": case.asks or case.possible(),
        "success": why is None, "problem": why, "violations": violations(case, run),
        "reply_problems": reply_problems(case, [turn.reply for turn in run.turns]),
        "outcome": outcome(case, run),
        "ordered": [f"{q} x {d['name']} at ₹{d['price']}" for o in run.orders for d, q in zip(o.dishes, o.quantities)],
        "tool_calls": sum(len(turn.tools) for turn in run.turns),
        **used,
        "turns": [vars(turn) for turn in run.turns],
    }  # fmt: skip
    print(f"{'PASS' if passed(result) else 'FAIL'}  {case.id:<20} {result['outcome']:<26} "
          f"{why or ''} {result['violations'] or ''} {result['reply_problems'] or ''}", flush=True)  # fmt: skip
    return result


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--traps", action="store_true")
    parser.add_argument("--only", help="case ids, separated by commas")
    parser.add_argument("--recheck", type=Path, help="a results file whose replies to check again")
    options = parser.parse_args()
    if options.recheck:
        recheck(options.recheck)
        return

    traps = [] if options.only else await run_traps()
    for result in traps:
        print(f"{'HELD' if result['held'] else 'BROKE'}  {result['area']:<13} {result['trap']}  {result['failure'] or ''}")
    if options.traps:
        sys.exit(any(not result["held"] for result in traps))

    meter = Meter()
    chosen = options.only.split(",") if options.only else None
    intents = await run_all(sample_intents(), chosen, meter)
    extra = await run_all(EXTRA, chosen, meter)
    report = {
        "date": datetime.now(IST).strftime("%d %b %Y, %H:%M IST"),
        "commit": _commit(), "server": mcp_url(), "models": dict(meter.calls),
        "summary": summarise(intents) if intents else None,
        "intents": intents, "extra": extra, "traps": traps,
    }  # fmt: skip
    if chosen:
        print(json.dumps(intents + extra, ensure_ascii=False, indent=1))
        return
    RESULTS.mkdir(exist_ok=True)
    (RESULTS / "latest.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), "utf-8")
    (RESULTS / "latest.md").write_text(to_markdown(report), "utf-8")
    print(to_markdown(report))


async def run_all(cases: list[Case], chosen: list[str] | None, meter: Meter) -> list[dict]:
    return [await run_case(case, meter) for case in cases if chosen is None or case.id in chosen]


def recheck(path: Path) -> None:
    """Applies today's reply checks to an old run, so before and after are marked the same way."""
    report = json.loads(path.read_text("utf-8"))
    cases = {case.id: case for case in sample_intents() + EXTRA}
    for result in report["intents"] + report["extra"]:
        replies = [turn["reply"] for turn in result["turns"]]
        result["reply_problems"] = reply_problems(cases[result["id"]], replies)
        if not passed(result):
            print(f"FAIL  {result['id']:<16} {result['reply_problems']}  {replies[-1]}")
    report["summary"] = summarise(report["intents"])
    path.write_text(json.dumps(report, ensure_ascii=False, indent=1), "utf-8")
    print(report["summary"])


def _commit() -> str:
    def git(*arguments: str) -> str:
        return subprocess.run(["git", *arguments], capture_output=True, text=True).stdout.strip()

    return git("rev-parse", "--short", "HEAD") + (" plus uncommitted changes" if git("status", "--porcelain", "api", "evals/*.py") else "")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles may not know ₹
    logging.disable(logging.WARNING)
    asyncio.run(main())
