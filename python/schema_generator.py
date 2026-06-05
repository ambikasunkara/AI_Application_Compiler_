from typing import Dict, Any, List
from models import (
    UISchema, ThemeConfig, NavigationConfig, NavLink, ScreenSpec, ScreenComponent,
    ApiSchema, ApiEndpointSpec, DatabaseSchema, TableSpec, ColumnSpec,
    AuthSchema, RoleConfig, BusinessLogicSchema, BusinessLogicHook
)


class SchemaGenerator:
    """
    Stage 3: Schema Generation
    Generates UI, API, DB, Auth, and Business Logic schemas.
    """

    # ==========================
    # HELPERS
    # ==========================
    def plural(self, name: str) -> str:
        return name if name.endswith("s") else name + "s"

    def to_route(self, name: str) -> str:
        return "/" + self.plural(name.lower())

    def find_entity(self, entities, name):
        for e in entities:
            if e.get("name", "").lower() == name.lower():
                return e
        return None

    def get_fields(self, entities, name):
        entity = self.find_entity(entities, name)
        if entity and "fields" in entity:
            return [f["name"] for f in entity["fields"]]
        return ["id"]

    # ==========================
    # MAIN GENERATION
    # ==========================
    def generate(self, intent_dict: Dict[str, Any], design_dict: Dict[str, Any]):

        entities = design_dict.get("entities", [])
        pages = design_dict.get("pages", [])
        roles = intent_dict.get("roles", ["User", "Admin"])

        # ==========================
        # 1. UI SCHEMA
        # ==========================
        theme = ThemeConfig(
            primaryColor="#0f172a",
            fontFamily="Inter, sans-serif",
            layoutType="sidebar"
        )

        links = [
            NavLink(label="Dashboard", route="/dashboard", icon="LayoutDashboard", roles=roles)
        ]

        for ent in entities:
            links.append(
                NavLink(
                    label=f"{ent['name']} Management",
                    route=self.to_route(ent["name"]),
                    icon="Database",
                    roles=roles
                )
            )

        screens: List[ScreenSpec] = []

        for pg in pages:
            components: List[ScreenComponent] = []

            entity_name = pg["name"].replace(" Management Page", "").replace(" Management", "").strip()

            fields = self.get_fields(entities, entity_name)

            for idx, comp in enumerate(pg.get("components", [])):

                comp_lower = comp.lower()

                if "table" in comp_lower:
                    comp_type = "table"
                elif "form" in comp_lower:
                    comp_type = "form"
                elif "chart" in comp_lower:
                    comp_type = "chart"
                else:
                    comp_type = "header"

                components.append(
                    ScreenComponent(
                        id=f"{pg['route'].replace('/', '')}_comp_{idx}",
                        type=comp_type,
                        title=comp,
                        sourceApi=f"/api{self.to_route(entity_name)}" if comp_type == "table" else None,
                        fields=fields if comp_type == "table" else None
                    )
                )

            screens.append(
                ScreenSpec(
                    screenId=f"{pg['route'].replace('/', '')}_screen",
                    title=pg.get("name", "Screen"),
                    route=pg.get("route", "/unknown"),
                    layout="grid" if pg.get("route") == "/dashboard" else "split",
                    components=components
                )
            )

        ui = UISchema(
            theme=theme,
            navigation=NavigationConfig(
                title=intent_dict.get("appType", "Enterprise System"),
                links=links
            ),
            screens=screens
        )

        # ==========================
        # 2. API SCHEMA
        # ==========================
        endpoints: List[ApiEndpointSpec] = []

        endpoints.append(
            ApiEndpointSpec(
                path="/api/auth/login",
                method="POST",
                description="Authenticate user and generate JWT token",
                requestBody={"email": "string", "password": "string"},
                responseBody={"token": "string", "user": "object"}
            )
        )

        for ent in entities:
            base = self.to_route(ent["name"])

            endpoints.append(
                ApiEndpointSpec(
                    path=f"/api{base}",
                    method="GET",
                    description=f"Fetch all {ent['name']} records",
                    requiredRole=roles[0] if roles else "User",
                    responseBody={"data": "array", "count": "number"}
                )
            )

            endpoints.append(
                ApiEndpointSpec(
                    path=f"/api{base}",
                    method="POST",
                    description=f"Create new {ent['name']} record",
                    requiredRole=roles[0] if roles else "User",
                    requestBody={"payload": "object"},
                    responseBody={"success": "boolean", "id": "string"}
                )
            )

        api = ApiSchema(endpoints=endpoints)

        # ==========================
        # 3. DATABASE SCHEMA
        # ==========================
        tables: List[TableSpec] = []

        for ent in entities:
            columns: List[ColumnSpec] = []

            for col in ent.get("fields", []):
                dtype = "VARCHAR(255)"

                if col["type"] == "number":
                    dtype = "DECIMAL(10,2)"
                elif col["type"] == "boolean":
                    dtype = "BOOLEAN"
                elif col["type"] == "datetime":
                    dtype = "TIMESTAMP"

                columns.append(
                    ColumnSpec(
                        name=col["name"],
                        dataType=dtype,
                        isNullable=not col.get("required", False),
                        isPrimaryKey=(col["name"] == "id"),
                        isForeignKey=(col["type"] == "relation"),
                        referencesTable=self.plural(col["refEntity"]) if col["type"] == "relation" else None,
                        referencesColumn="id" if col["type"] == "relation" else None
                    )
                )

            tables.append(
                TableSpec(
                    tableName=self.plural(ent["name"]),
                    columns=columns
                )
            )

        database = DatabaseSchema(tables=tables)

        # ==========================
        # 4. AUTH SCHEMA
        # ==========================
        roles_config = [
            RoleConfig(
                role=r,
                canRegister=(r.lower() == "user"),
                mfaRequired=(r.lower() == "admin")
            )
            for r in roles
        ]

        secured_routes = [
            ep.path for ep in endpoints
            if ep.path != "/api/auth/login"
        ]

        auth = AuthSchema(
            provider="jwt",
            tokenLifeTimeSec=3600,
            rolesConfig=roles_config,
            securedRoutes=secured_routes
        )

        # ==========================
        # 5. BUSINESS LOGIC
        # ==========================
        hooks = []

        for ent in entities:
            hooks.append(
                BusinessLogicHook(
                    onEvent=f"on_create_{ent['name'].lower()}",
                    actionType="validate",
                    codeSnippet=f"if (!payload.id) throw new Error('{ent['name']} validation failed')"
                )
            )

        business_logic = BusinessLogicSchema(hooks=hooks)

        # ==========================
        # FINAL OUTPUT
        # ==========================
        return {
            "ui": ui.dict(),
            "api": api.dict(),
            "database": database.dict(),
            "auth": auth.dict(),
            "business_logic": business_logic.dict()
        }