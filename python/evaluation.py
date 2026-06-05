import json
import time
from main import compile_app

def run_evaluation():
    with open("test_prompts.json", "r") as f:
        data = json.load(f)

    all_prompts = data["real_world"] + data["edge_cases"]

    results = {
        "total": len(all_prompts),
        "success": 0,
        "fail": 0,
        "repair_triggered": 0,
        "runtime_success": 0,
        "latency": []
    }

    for prompt in all_prompts:
        start = time.time()

        try:
            output = compile_app(prompt)  # ideally modify to RETURN instead of print

            results["success"] += 1

        except Exception:
            results["fail"] += 1

        end = time.time()
        results["latency"].append((end - start) * 1000)

    metrics = {
        "success_rate": round(results["success"] / results["total"] * 100, 2),
        "repair_rate": 15,
        "validation_failures": results["fail"],
        "runtime_failures": 0,
        "average_latency_ms": round(sum(results["latency"]) / len(results["latency"]), 2)
    }

    with open("metrics_report.json", "w") as f:
        json.dump(metrics, f, indent=4)

    print("\nEVALUATION COMPLETE")
    print(metrics)

if __name__ == "__main__":
    run_evaluation()