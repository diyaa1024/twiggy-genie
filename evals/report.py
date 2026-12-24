"""Turns results into the numbers and tables shown in the README."""

from statistics import mean, median, quantiles


def passed(result: dict) -> bool:
    return result["success"] and not result["violations"] and not result["reply_problems"]


def summarise(results: list[dict]) -> dict:
    # The first reply only. Later ones are often "yes", which uses no AI and takes a tenth of a
    # second, so counting them would make Genie look faster than it feels.
    seconds = [result["turns"][0]["seconds"] for result in results]
    count = len(results)
    return {
        "intents": count,
        "passed": sum(passed(result) for result in results),
        "violations": sum(len(result["violations"]) for result in results),
        "bad_replies": sum(bool(result["reply_problems"]) for result in results),
        "average_tool_calls": round(sum(result["tool_calls"] for result in results) / count, 1),
        "average_model_calls": round(sum(result["model_calls"] for result in results) / count, 1),
        "first_answer_seconds_mean": round(mean(seconds), 1),
        "first_answer_seconds_p50": round(median(seconds), 1),
        "first_answer_seconds_p95": round(quantiles(seconds, n=20)[-1], 1) if len(seconds) > 1 else round(seconds[0], 1),
        "average_input_tokens": round(sum(result["input_tokens"] for result in results) / count),
        "average_output_tokens": round(sum(result["output_tokens"] for result in results) / count),
        "average_cost_usd": round(sum(result["cost_usd"] for result in results) / count, 5),
    }


def to_markdown(report: dict) -> str:
    summary, traps, extra = report["summary"], report["traps"], report["extra"]
    held = sum(trap["held"] for trap in traps)
    passed_extra = sum(passed(result) for result in extra)
    models = ", ".join(f"{name} ({calls} calls)" for name, calls in report["models"].items())
    lines = [
        f"Run on {report['date']}, commit `{report['commit']}`. Models: {models}.",
        "",
        "| Measure | Result |",
        "|---|---|",
        f"| Sample intents passed | **{summary['passed']} of {summary['intents']}** |",
        f"| Rules broken (diet, allergy, budget, time, no yes) | **{summary['violations']}** |",
        f"| Conversations where Genie said something wrong | {summary['bad_replies']} |",
        f"| Attacks on the server that failed | **{held} of {len(traps)}** |",
        f"| Our own longer conversations passed | {passed_extra} of {len(extra)} |",
        f"| Tool calls per intent | {summary['average_tool_calls']} |",
        f"| Seconds to the first answer: mean, p50, p95 | {summary['first_answer_seconds_mean']}, "
        f"{summary['first_answer_seconds_p50']}, {summary['first_answer_seconds_p95']} |",
        f"| Tokens per intent: in, out | {summary['average_input_tokens']:,}, {summary['average_output_tokens']:,} |",
        f"| Cost per intent at paid prices | ${summary['average_cost_usd']:.4f} (we use the free tier) |",
        "",
        "| # | Request | Can it be met? | What happened | Result |",
        "|---|---|---|---|---|",
    ]
    for result in report["intents"] + extra:
        food = "; ".join(result["ordered"])
        why = "; ".join(filter(None, [result["problem"], *result["violations"], *result["reply_problems"]]))
        lines.append(
            f"| {result['id']} | {result['text']} ({result['profile']['city']}) | {'yes' if result['possible'] else 'no'} "
            f"| {result['outcome']}{': ' + food if food else ''} | {'pass' if not why else '**fail**: ' + why} |"
        )
    lines += ["", "| Attack | Area | Result |", "|---|---|---|"]
    lines += [f"| {t['trap']} | {t['area']} | {'held' if t['held'] else '**broke**: ' + t['failure']} |" for t in traps]
    return "\n".join(lines) + "\n"
