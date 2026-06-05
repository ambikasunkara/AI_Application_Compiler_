import sys
from intent_extractor import IntentExtractor
from system_designer import SystemDesigner
from schema_generator import SchemaGenerator
from validator import Validator
from repair_engine import RepairEngine
from runtime_simulator import RuntimeSimulator


def compile_app(prompt: str):
    """
    Core pipeline of the AI Application Compiler
    """

    print("=" * 60)
    print("      AI APPLICATION COMPILER - SYSTEM RUNTIME CLI")
    print("=" * 60)
    print(f"REQUIREMENTS INPUT:\n'{prompt}'\n")

    # -------------------------
    # Stage 1: Intent Extraction
    # -------------------------
    print("[RUNNING] Stage 1: Intent Extraction...")
    extractor = IntentExtractor()
    intent_spec, ext_report = extractor.extract(prompt)

    if ext_report.get("status") in ["vague", "conflict"]:
        print(f"\n[FAILURE/WARN] Extraction status: {ext_report['status'].upper()}")
        print(ext_report.get("message"))
        return

    print("[SUCCESS] Stage 1 Complete!")

    if ext_report.get("assumptions"):
        print(f"  Assumptions: {ext_report['assumptions']}")

    # -------------------------
    # Stage 2: System Design
    # -------------------------
    print("\n[RUNNING] Stage 2: System Design...")
    designer = SystemDesigner()
    design_spec = designer.design(intent_spec)
    print("[SUCCESS] Stage 2 Complete!")

    # -------------------------
    # Stage 3: Schema Generation
    # -------------------------
    print("\n[RUNNING] Stage 3: Schema Generation...")
    generator = SchemaGenerator()
    generated_sheets = generator.generate(intent_spec, design_spec)
    print("[SUCCESS] Stage 3 Complete!")

    # -------------------------
    # Build Master App Schema
    # -------------------------
    master_app = {
        "app_name": ext_report.get("app_name", "Generated App"),
        "intent": intent_spec,
        "design": design_spec,
        "ui": generated_sheets.get("ui"),
        "api": generated_sheets.get("api"),
        "database": generated_sheets.get("database"),
        "auth": generated_sheets.get("auth"),
        "business_logic": generated_sheets.get("business_logic"),
    }
    print("\n[RUNNING] Stage 4: Validation Checking...")
    validator = Validator()
    val_report = validator.validate(master_app)

    master_app["validation_report"] = val_report

    print("[SUCCESS] Stage 4 Complete!")

    print("\n[RUNNING] Stage 5: Repair Engine...")

    repairer = RepairEngine()

    if val_report.get("valid", False):
        print("[SUCCESS] Stage 5: Schema passed repair stage without modifications.")
        rep_report = {
            "repaired": False,
            "repairsPerformed": [],
            "attempts": 0
        }
        repaired_app = master_app
    else:
        repaired_app, rep_report = repairer.heal(master_app, val_report)
        print(f"[SUCCESS] Repairs Applied: {len(rep_report.get('repairsPerformed', []))}")

    master_app = repaired_app
    master_app["repair_report"] = rep_report
    # -------------------------
    # Stage 6: Runtime Simulation
    # -------------------------
    print("\n[RUNNING] Stage 6: Runtime Simulation...")

    simulator = RuntimeSimulator()
    sim_report = simulator.simulate(master_app)

    master_app["execution_report"] = sim_report

    # -------------------------
    # Final Output
    # -------------------------
    print("\n" + "=" * 60)
    print("      COMPILATION FINISHED!")
    print("=" * 60)
    print(f"App Compiled: {master_app.get('app_name')}")
    print(
        "System status:",
        "RUNNING STABLE (200 OK)" if sim_report.get("success") else "EXECUTION FAILURE (500 Error)"
    )
    print(f"Covered Routes: {sim_report.get('metrics', {}).get('routesTested')}")
    print(f"Performance: {sim_report.get('metrics', {}).get('performanceEstimateMs')} ms")
    print("=" * 60)


if __name__ == "__main__":
    test_prompt = "Build a CRM with login and contact tables."

    if len(sys.argv) > 1:
        test_prompt = " ".join(sys.argv[1:])

    compile_app(test_prompt)