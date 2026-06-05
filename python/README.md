# AI Application Compiler (Python Sub-system)

This directory contains the core standalone Python-based implementation of the AI Application Compiler, engineered for the AI Engineer internship assignment.

## Structure

```
/python
  ├── models.py             # Strict Pydantic specification entities
  ├── intent_extractor.py   # Stage 1: Intent Extraction & Failure Checks
  ├── system_designer.py    # Stage 2: Entity & Flow mapping
  ├── schema_generator.py   # Stage 3: Visual & Physical SQL generation
  ├── validator.py          # Stage 4: Strict Schema checking
  ├── repair_engine.py      # Stage 5: Selective healed restoration
  └── runtime_simulator.py  # Stage 6: Sandbox route & DB tests
```

## Setup & Running

1. Install dependencies:
   ```bash
   pip install pydantic
   ```

2. Run the compiler pipeline with a standard prompt:
   ```bash
   python main.py "Build a CRM with login and roles."
   ```

3. Test Failure and conflict handling:
   ```bash
   python main.py "hi"   # Trigger extreme Vague Clarification Exception
   ```
