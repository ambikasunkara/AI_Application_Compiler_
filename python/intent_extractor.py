from typing import Dict, Any, Tuple, List


class IntentExtractor:
    """
    Stage 1: Production Grade Intent Extraction Engine
    - Domain priority scoring
    - Smart role inference
    - Entity expansion engine
    - Conflict + vague detection
    """

    # ==========================
    # DOMAIN PRIORITY MAP
    # ==========================
    DOMAIN_PRIORITY = {
        "crm": 5,
        "lead": 5,
        "customer": 5,

        "job": 5,
        "recruiter": 5,
        "candidate": 5,
        "portal": 4,

        "ecommerce": 5,
        "e-commerce": 5,
        "cart": 5,
        "checkout": 5,
        "order": 5,
        "product": 4,

        "hospital": 5,
        "patient": 5,
        "doctor": 5,

        "student": 4,
        "course": 4,
        "learning": 4,

        "inventory": 4,
        "warehouse": 4
    }

    # ==========================
    # ROLE INFERENCE ENGINE
    # ==========================
    def infer_roles(self, prompt: str) -> List[str]:

        if any(k in prompt for k in ["job", "recruiter", "candidate"]):
            return ["Candidate", "Recruiter", "Admin"]

        if any(k in prompt for k in ["ecommerce", "cart", "checkout", "order"]):
            return ["Customer", "Seller", "Admin"]

        if any(k in prompt for k in ["crm", "lead", "customer"]):
            return ["Sales Rep", "Manager", "Admin"]

        if any(k in prompt for k in ["hospital", "doctor", "patient"]):
            return ["Doctor", "Patient", "Admin"]

        if any(k in prompt for k in ["student", "course", "learning"]):
            return ["Student", "Teacher", "Admin"]

        return ["User", "Admin"]

    # ==========================
    # ENTITY EXPANSION ENGINE
    # ==========================
    def expand_entities(self, entities: List[str]) -> List[str]:

        expanded = set(entities)

        if "Product" in expanded:
            expanded.update(["Cart", "CartItem", "Order", "OrderItem", "Payment", "Inventory"])

        if "Job" in expanded:
            expanded.update(["Application", "Resume", "Company"])

        if "Lead" in expanded:
            expanded.update(["Contact", "Deal", "Payment"])

        if "Patient" in expanded:
            expanded.update(["Appointment", "MedicalRecord"])

        if "User" in expanded:
            expanded.add("Session")

        return list(expanded)

    # ==========================
    # DOMAIN SCORING
    # ==========================
    def get_score(self, prompt: str) -> int:
        return sum(
            score for key, score in self.DOMAIN_PRIORITY.items()
            if key in prompt
        )

    # ==========================
    # MAIN EXTRACT FUNCTION
    # ==========================
    def extract(self, prompt: str) -> Tuple[Dict[str, Any], Dict[str, Any]]:

        prompt_lower = prompt.lower().strip()

        # ==========================
        # VAGUE CHECK
        # ==========================
        if len(prompt_lower) < 10 or prompt_lower in [
            "hi", "hello", "app", "make app", "test"
        ]:
            return {}, {
                "status": "vague",
                "message": "Please provide detailed application requirements."
            }

        # ==========================
        # CONFLICT CHECK
        # ==========================
        if "offline" in prompt_lower and "cloud" in prompt_lower:
            return {}, {
                "status": "conflict",
                "message": "Offline + Cloud conflict detected."
            }

        # ==========================
        # DOMAIN SCORE
        # ==========================
        score = self.get_score(prompt_lower)

        assumptions: List[str] = []

        # ==========================
        # DEFAULT VALUES
        # ==========================
        app_name = "Enterprise SaaS Application"
        app_type = "Business Platform"
        features = []
        roles = self.infer_roles(prompt_lower)
        entities = ["User"]
        workflows = []
        business_req = []

        # ==========================
        # CRM
        # ==========================
        if "crm" in prompt_lower or "lead" in prompt_lower:

            app_name = "Client Relations Hub"
            app_type = "CRM Platform"

            features = ["Lead Management", "Contact Tracking", "Sales Dashboard"]

            entities = ["User", "Contact", "Lead", "Deal", "Payment"]

        # ==========================
        # JOB PORTAL
        # ==========================
        elif any(k in prompt_lower for k in ["job", "recruiter", "candidate", "portal"]):

            app_name = "JobConnect Platform"
            app_type = "Job Portal System"

            features = ["Job Posting", "Application Tracking", "Resume Upload"]

            entities = ["User", "Job", "Application", "Resume", "Company"]

            assumptions.append("Job domain expanded to recruiter-candidate system")

        # ==========================
        # ECOMMERCE
        # ==========================
        elif any(k in prompt_lower for k in ["ecommerce", "cart", "checkout", "order", "shop"]):

            app_name = "ShopSphere Platform"
            app_type = "E-Commerce System"

            features = [
                "Product Catalog",
                "Cart System",
                "Checkout",
                "Order Management",
                "Payment Processing"
            ]

            entities = [
                "User",
                "Product",
                "Cart",
                "CartItem",
                "Order",
                "OrderItem",
                "Payment",
                "Inventory"
            ]

            assumptions.append("E-commerce fully expanded with order-payment pipeline")

        # ==========================
        # HOSPITAL
        # ==========================
        elif any(k in prompt_lower for k in ["hospital", "doctor", "patient"]):

            app_name = "Hospital Management System"
            app_type = "Healthcare Platform"

            features = ["Patient Records", "Appointments", "Medical History"]

            entities = ["Patient", "Doctor", "Appointment", "MedicalRecord"]

        # ==========================
        # LMS
        # ==========================
        elif any(k in prompt_lower for k in ["student", "course", "learning"]):

            app_name = "Learning Management System"
            app_type = "Education Platform"

            features = ["Courses", "Assignments", "Grading"]

            entities = ["Student", "Teacher", "Course", "Assignment"]

        # ==========================
        # INVENTORY
        # ==========================
        elif any(k in prompt_lower for k in ["inventory", "warehouse"]):

            app_name = "Inventory System"
            app_type = "Warehouse Platform"

            features = ["Stock Tracking", "Supplier Management"]

            entities = ["Product", "Stock", "Supplier"]

        # ==========================
        # ENTITY EXPANSION APPLY
        # ==========================
        entities = self.expand_entities(entities)

        # ==========================
        # FINAL INTENT OBJECT
        # ==========================
        intent = {
            "appType": app_type,
            "features": features,
            "roles": roles,
            "entities": entities,
            "workflows": workflows,
            "businessRequirements": business_req
        }

        return intent, {
            "status": "success",
            "app_name": app_name,
            "assumptions": assumptions,
            "domain_score": score
        }