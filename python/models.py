import json
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

# Root Intent Extraction
class IntentSpec(BaseModel):
    appType: str = Field(..., description="High-level classification e.g. SaaS Portal, E-Commerce")
    features: List[str] = Field(default_factory=list, description="Extracted feature array")
    roles: List[str] = Field(default_factory=list, description="Application user roles")
    entities: List[str] = Field(default_factory=list, description="Logical core entities")
    workflows: List[str] = Field(default_factory=list, description="Sequence steps of user action")
    businessRequirements: List[str] = Field(default_factory=list, description="Specific pricing or access boundaries")

# Core Visual and Logic Specifications
class EntityField(BaseModel):
    name: str
    type: str # string, number, boolean, datetime, relation
    required: bool
    refEntity: Optional[str] = None

class EntitySpec(BaseModel):
    name: str
    fields: List[EntityField]

class RelationshipSpec(BaseModel):
    fromEntity: str
    toEntity: str
    type: str # one-to-one, one-to-many, many-to-many

class PageSpec(BaseModel):
    name: str
    route: str
    components: List[str]
    allowedRoles: List[str]

class FlowSpec(BaseModel):
    name: str
    description: str
    actor: str
    steps: List[str]

class PermissionSpec(BaseModel):
    role: str
    entity: str
    actions: List[str] # create, read, update, delete

class BusinessRuleSpec(BaseModel):
    name: str
    trigger: str
    condition: str
    action: str

class SystemDesignSpec(BaseModel):
    entities: List[EntitySpec]
    relationships: List[RelationshipSpec]
    pages: List[PageSpec]
    flows: List[FlowSpec]
    permissions: List[PermissionSpec]
    businessRules: List[BusinessRuleSpec]

# Stage 3 Generated Schemas
class ThemeConfig(BaseModel):
    primaryColor: str
    fontFamily: str
    layoutType: str

class NavLink(BaseModel):
    label: str
    route: str
    icon: str
    roles: List[str]

class NavigationConfig(BaseModel):
    title: str
    links: List[NavLink]

class ScreenComponent(BaseModel):
    id: str
    type: str # form, table, chart, stat, header, button
    title: str
    sourceApi: Optional[str] = None
    fields: Optional[List[str]] = None

class ScreenSpec(BaseModel):
    screenId: str
    title: str
    route: str
    layout: str
    components: List[ScreenComponent]

class UISchema(BaseModel):
    theme: ThemeConfig
    navigation: NavigationConfig
    screens: List[ScreenSpec]

class ApiEndpointSpec(BaseModel):
    path: str
    method: str # GET, POST, PUT, DELETE
    description: str
    requiredRole: Optional[str] = None
    requestBody: Optional[Dict[str, str]] = None
    responseBody: Optional[Dict[str, str]] = None

class ApiSchema(BaseModel):
    endpoints: List[ApiEndpointSpec]

class ColumnSpec(BaseModel):
    name: str
    dataType: str
    isNullable: bool
    isPrimaryKey: bool
    isForeignKey: bool = False
    referencesTable: Optional[str] = None
    referencesColumn: Optional[str] = None

class TableSpec(BaseModel):
    tableName: str
    columns: List[ColumnSpec]

class DatabaseSchema(BaseModel):
    tables: List[TableSpec]

class RoleConfig(BaseModel):
    role: str
    canRegister: bool
    mfaRequired: bool

class AuthSchema(BaseModel):
    provider: str
    tokenLifeTimeSec: int
    rolesConfig: List[RoleConfig]
    securedRoutes: List[str]

class BusinessLogicHook(BaseModel):
    onEvent: str
    actionType: str
    codeSnippet: str

class BusinessLogicSchema(BaseModel):
    hooks: List[BusinessLogicHook]

# Stage 4 / 5 / 6 Reports & Outputs
class ValidationErrorItem(BaseModel):
    layer: str
    message: str
    severity: str # error, warning
    code: Optional[str] = None

class ValidationReport(BaseModel):
    valid: bool
    errors: List[ValidationErrorItem]
    checkedRules: List[str]

class RepairItem(BaseModel):
    layer: str
    issue: str
    action: str
    before: str
    after: str

class RepairReport(BaseModel):
    repaired: bool
    repairsPerformed: List[RepairItem]
    attempts: int

class ExecutionLogItem(BaseModel):
    timestamp: str
    level: str
    message: str

class ExecutionReport(BaseModel):
    success: bool
    logs: List[ExecutionLogItem]
    simulatedRoutes: List[str]
    testedRoles: List[str]
    metrics: Dict[str, Any]

# MASTER APPLICATION SCHEMA
class MasterApplicationSchema(BaseModel):
    app_name: str
    intent: IntentSpec
    design: SystemDesignSpec
    ui: UISchema
    api: ApiSchema
    database: DatabaseSchema
    auth: AuthSchema
    business_logic: BusinessLogicSchema
    validation_report: Optional[ValidationReport] = None
    repair_report: Optional[RepairReport] = None
    execution_report: Optional[ExecutionReport] = None
