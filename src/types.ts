/**
 * AI Application Compiler Type Definitions
 */

export interface IntentSpec {
  appType: string;
  features: string[];
  roles: string[];
  entities: string[];
  workflows: string[];
  businessRequirements: string[];
}

export interface EntityField {
  name: string;
  type: "string" | "number" | "boolean" | "datetime" | "relation";
  required: boolean;
  refEntity?: string;
}

export interface EntitySpec {
  name: string;
  fields: EntityField[];
}

export interface RelationshipSpec {
  fromEntity: string;
  toEntity: string;
  type: "one-to-one" | "one-to-many" | "many-to-many";
}

export interface FlowSpec {
  name: string;
  description: string;
  actor: string;
  steps: string[];
}

export interface PermissionSpec {
  role: string;
  entity: string;
  actions: ("create" | "read" | "update" | "delete")[];
}

export interface BusinessRuleSpec {
  name: string;
  trigger: string;
  condition: string;
  action: string;
}

export interface SystemDesignSpec {
  entities: EntitySpec[];
  relationships: RelationshipSpec[];
  pages: {
    name: string;
    route: string;
    components: string[];
    allowedRoles: string[];
  }[];
  flows: FlowSpec[];
  permissions: PermissionSpec[];
  businessRules: BusinessRuleSpec[];
}

// Schemas generated in Stage 3
export interface UISchema {
  theme: {
    primaryColor: string;
    fontFamily: string;
    layoutType: string;
  };
  navigation: {
    title: string;
    links: { label: string; route: string; icon: string; roles: string[] }[];
  };
  screens: {
    screenId: string;
    title: string;
    route: string;
    layout: string;
    components: {
      id: string;
      type: "form" | "table" | "chart" | "stat" | "header" | "button";
      title: string;
      sourceApi?: string;
      fields?: string[];
    }[];
  }[];
}

export interface ApiEndpoint {
  path: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  description: string;
  requiredRole?: string;
  requestBody?: { [key: string]: string };
  responseBody?: { [key: string]: string };
}

export interface ApiSchema {
  endpoints: ApiEndpoint[];
}

export interface DatabaseTable {
  tableName: string;
  columns: {
    name: string;
    dataType: string;
    isNullable: boolean;
    isPrimaryKey: boolean;
    isForeignKey?: boolean;
    referencesTable?: string;
    referencesColumn?: string;
  }[];
}

export interface DatabaseSchema {
  tables: DatabaseTable[];
}

export interface AuthSchema {
  provider: "jwt" | "oauth2" | "session";
  tokenLifeTimeSec: number;
  rolesConfig: {
    role: string;
    canRegister: boolean;
    mfaRequired: boolean;
  }[];
  securedRoutes: string[];
}

export interface BusinessLogicSchema {
  hooks: {
    onEvent: string;
    actionType: "validate" | "send_email" | "update_db" | "invoice";
    codeSnippet: string;
  }[];
}

// Reports
export interface ValidationError {
  layer: "intent" | "design" | "ui" | "api" | "database" | "auth" | "business_logic";
  message: string;
  severity: "error" | "warning";
  code?: string;
}

export interface ValidationReport {
  valid: boolean;
  errors: ValidationError[];
  checkedRules: string[];
}

export interface RepairItem {
  layer: string;
  issue: string;
  action: string;
  before: string;
  after: string;
}

export interface RepairReport {
  repaired: boolean;
  repairsPerformed: RepairItem[];
  attempts: number;
}

export interface ExecutionLog {
  timestamp: string;
  level: "info" | "warning" | "error";
  message: string;
}

export interface ExecutionReport {
  success: boolean;
  logs: ExecutionLog[];
  simulatedRoutes: string[];
  testedRoles: string[];
  metrics: {
    routesTested: number;
    integrityPassed: boolean;
    performanceEstimateMs: number;
  };
}

// MASTER SCHEMA
export interface MasterApplicationSchema {
  app_name: string;
  intent: IntentSpec;
  design: SystemDesignSpec;
  ui: UISchema;
  api: ApiSchema;
  database: DatabaseSchema;
  auth: AuthSchema;
  business_logic: BusinessLogicSchema;
  validation_report?: ValidationReport;
  repair_report?: RepairReport;
  execution_report?: ExecutionReport;
}

// Prompt Processing Status for Pipeline UI
export interface PipelineState {
  stage: "idle" | "intent_extraction" | "system_design" | "schema_generation" | "validation" | "repair" | "runtime_simulation" | "completed" | "failed";
  statusMessage: string;
  logs: string[];
  currentArtifact?: MasterApplicationSchema;
  vaguenessWarning?: string;
  conflictReport?: string[];
  assumptionReport?: string[];
}

// Evaluation Stats Types
export interface PromptEvalResult {
  prompt: string;
  type: "standard" | "edge";
  appName: string;
  success: boolean;
  stagesCompleted: string[];
  repairPerformed: boolean;
  latencyMs: number;
  validationFailuresCount: number;
  runtimeFailuresCount: number;
}

export interface EvaluationStats {
  successRate: number;
  repairRate: number;
  validationFailuresTotal: number;
  runtimeFailuresTotal: number;
  averageLatencyMs: number;
  totalRuns: number;
  results: PromptEvalResult[];
}
