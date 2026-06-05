from typing import Dict, Any, List
from models import (
    SystemDesignSpec,
    EntitySpec,
    EntityField,
    RelationshipSpec,
    PageSpec,
    FlowSpec,
    PermissionSpec,
    BusinessRuleSpec
)


class SystemDesigner:
    """
    Stage 2: System Design
    Generates structured system architecture from intent.
    """

    def design(self, intent_dict: Dict[str, Any]) -> Dict[str, Any]:

        entities_list: List[str] = intent_dict.get("entities", ["User"])
        roles: List[str] = intent_dict.get("roles", ["User", "Admin"])
        app_type: str = intent_dict.get("appType", "Business Platform")

        # ==========================
        # 1. ENTITY GENERATION
        # ==========================
        entities: List[EntitySpec] = []

        for ent in entities_list:
            fields = [
                EntityField(name="id", type="string", required=True),
                EntityField(name="createdAt", type="datetime", required=True)
            ]

            ent_lower = ent.lower()

            if ent_lower == "user":
                fields += [
                    EntityField(name="email", type="string", required=True),
                    EntityField(name="role", type="string", required=True)
                ]

            elif ent_lower == "contact":
                fields += [
                    EntityField(name="fullName", type="string", required=True),
                    EntityField(name="email", type="string", required=True),
                    EntityField(
                        name="assignedUserId",
                        type="relation",
                        required=False,
                        refEntity="User"
                    )
                ]

            elif ent_lower == "deal":
                fields += [
                    EntityField(name="title", type="string", required=True),
                    EntityField(name="amount", type="number", required=True),
                    EntityField(
                        name="contactId",
                        type="relation",
                        required=True,
                        refEntity="Contact"
                    )
                ]

            elif ent_lower == "task":
                fields += [
                    EntityField(name="title", type="string", required=True),
                    EntityField(name="status", type="string", required=True),
                    EntityField(
                        name="ownerId",
                        type="relation",
                        required=True,
                        refEntity="User"
                    )
                ]

            else:
                fields += [
                    EntityField(name="title", type="string", required=True),
                    EntityField(name="description", type="string", required=False)
                ]

            entities.append(EntitySpec(name=ent, fields=fields))

        # ==========================
        # 2. RELATIONSHIPS
        # ==========================
        relationships: List[RelationshipSpec] = []

        ent_names = [e.name.lower() for e in entities]

        if "contact" in ent_names and "user" in ent_names:
            relationships.append(
                RelationshipSpec(fromEntity="Contact", toEntity="User", type="one-to-many")
            )

        if "deal" in ent_names and "contact" in ent_names:
            relationships.append(
                RelationshipSpec(fromEntity="Deal", toEntity="Contact", type="one-to-many")
            )

        if "task" in ent_names and "user" in ent_names:
            relationships.append(
                RelationshipSpec(fromEntity="Task", toEntity="User", type="one-to-many")
            )

        # ==========================
        # 3. PAGES
        # ==========================
        pages: List[PageSpec] = []

        pages.append(
            PageSpec(
                name=f"{app_type} Dashboard",
                route="/dashboard",
                components=[
                    "Analytics Cards",
                    "Activity Feed",
                    "Performance Charts"
                ],
                allowedRoles=roles
            )
        )

        for ent in entities_list:
            pages.append(
                PageSpec(
                    name=f"{ent} Management",
                    route=f"/{ent.lower()}s",
                    components=[
                        f"{ent} Form",
                        f"{ent} Data Table",
                        "Search & Filters"
                    ],
                    allowedRoles=roles
                )
            )

        # ==========================
        # 4. PERMISSIONS
        # ==========================
        permissions: List[PermissionSpec] = []

        for role in roles:
            role_lower = role.lower()

            for ent in entities_list:

                if role_lower in ["admin", "manager"]:
                    actions = ["create", "read", "update", "delete"]

                elif role_lower == "user":
                    actions = ["create", "read", "update"]

                elif "rep" in role_lower or "sales" in role_lower:
                    actions = ["read", "update"]

                else:
                    actions = ["read"]

                permissions.append(
                    PermissionSpec(role=role, entity=ent, actions=actions)
                )

        # ==========================
        # 5. BUSINESS RULES
        # ==========================
        business_rules: List[BusinessRuleSpec] = [
            BusinessRuleSpec(
                name="Audit Logging Rule",
                trigger="on_create",
                condition="entity.id exists",
                action="log_audit_event"
            ),
            BusinessRuleSpec(
                name="Role Enforcement Rule",
                trigger="on_access",
                condition="user.role is valid",
                action="enforce_permissions"
            )
        ]

        # ==========================
        # 6. FLOW (SMART SELECTION)
        # ==========================
        flow_name = "Standard Workflow"

        app_type_lower = app_type.lower()

        if "crm" in app_type_lower:
            flow_name = "Lead-to-Customer Conversion Flow"
        elif "hospital" in app_type_lower:
            flow_name = "Patient Admission Flow"
        elif "ecommerce" in app_type_lower:
            flow_name = "Order Checkout Flow"
        elif "inventory" in app_type_lower:
            flow_name = "Stock Management Flow"

        flows = [
            FlowSpec(
                name=flow_name,
                description=f"Core workflow for {app_type}",
                actor=roles[0] if roles else "User",
                steps=[
                    "Login to system",
                    "Access dashboard",
                    "Perform entity operation",
                    "Validate and save data"
                ]
            )
        ]

        # ==========================
        # FINAL SPEC OUTPUT
        # ==========================
        design_spec = SystemDesignSpec(
            entities=entities,
            relationships=relationships,
            pages=pages,
            flows=flows,
            permissions=permissions,
            businessRules=business_rules
        )

        return design_spec.dict()