from typing import Dict, Any, List
from models import ValidationReport, ValidationErrorItem

class Validator:
    """
    Stage 4: Validation Engine (validator.py)
    Validates correctness, required fields, and schema co-alignments.
    """
    
    def validate(self, app_dict: Dict[str, Any]) -> Dict[str, Any]:
        errors: List[ValidationErrorItem] = []
        checked_rules: List[str] = []
        
        # Rule 1: Master structural components check
        checked_rules.append("Assuring Master schema contains all 5 system specification sheets")
        layers = ["ui", "api", "database", "auth", "business_logic"]
        for layer in layers:
            if layer not in app_dict or not app_dict[layer]:
                errors.append(ValidationErrorItem(
                    layer=layer,
                    message=f"Missing compiler registry block: [{layer}]",
                    severity="error"
                ))
                
        # Rule 2: Database Integrity checks
        checked_rules.append("Verifying foreign key referential chains exist in database tables")
        db_tables = app_dict.get("database", {}).get("tables", [])
        table_names = [t["tableName"].lower() for t in db_tables]
        
        for table in db_tables:
            for col in table.get("columns", []):
                if col.get("isForeignKey") and col.get("referencesTable"):
                    ref_table = col["referencesTable"].lower()
                    if ref_table not in table_names:
                        errors.append(ValidationErrorItem(
                            layer="database",
                            message=f"Foreign Key check: Table [{table['tableName']}] links to table [{col['referencesTable']}] which is missing from SQL tables.",
                            severity="error",
                            code="ERR_DB_MISSING_REF_TABLE"
                        ))
                        
        # Rule 3: UI component bindings matching REST controllers
        checked_rules.append("Aligning Visual Screen components fetch routes with REST targets")
        api_endpoints = app_dict.get("api", {}).get("endpoints", [])
        api_paths = [e["path"] for e in api_endpoints]
        
        screens = app_dict.get("ui", {}).get("screens", [])
        for scr in screens:
            for comp in scr.get("components", []):
                if comp.get("sourceApi") and comp["sourceApi"] not in api_paths:
                    errors.append(ValidationErrorItem(
                        layer="ui",
                        message=f"Screen [{scr['title']}] component [{comp['title']}] references gateway route [{comp['sourceApi']}] which is missing from REST endpoints.",
                        severity="error",
                        code="ERR_UI_ORPHAN_FETCH"
                    ))
                    
        # Rule 4: Access token role validations
        checked_rules.append("Comparing auth access permission rules with declared path routers")
        auth_secured = app_dict.get("auth", {}).get("securedRoutes", [])
        for route in auth_secured:
            if route not in api_paths:
                errors.append(ValidationErrorItem(
                    layer="auth",
                    message=f"Secured Route exception: Managed secure entry [{route}] is not defined in any API endpoint.",
                    severity="warning",
                    code="WAR_AUTH_ORPHAN_CONTROL"
                ))
                
        report = ValidationReport(
            valid=not any(e.severity == "error" for e in errors),
            errors=errors,
            checkedRules=checked_rules
        )
        
        return report.dict()
