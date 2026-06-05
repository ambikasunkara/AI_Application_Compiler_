import { MasterApplicationSchema, ValidationError, ValidationReport } from "../../src/types";

export function validateApplication(app: MasterApplicationSchema): ValidationReport {
  const errors: ValidationError[] = [];
  const checkedRules: string[] = [];

  // Rule 1: Structural Completeness
  checkedRules.push("Verifying required root-level keys are properly populated");
  if (!app.app_name) {
    errors.push({ layer: "intent", message: "Application name is empty.", severity: "error" });
  }
  if (!app.intent) {
    errors.push({ layer: "intent", message: "Intent definition is missing.", severity: "error" });
  }
  if (!app.design) {
    errors.push({ layer: "design", message: "System Design is missing.", severity: "error" });
  }

  // Check Intent
  if (app.intent) {
    checkedRules.push("Checking Intent for list sizing constraints");
    if (!app.intent.appType) {
      errors.push({ layer: "intent", message: "Intent: appType must be specified", severity: "error" });
    }
    if (app.intent.features.length === 0) {
      errors.push({ layer: "intent", message: "Intent: Features list is empty", severity: "warning" });
    }
  }

  // Check Design
  if (app.design) {
    checkedRules.push("Validating design system entities and custom components");
    const designEntities = app.design.entities || [];
    const entityNames = designEntities.map(e => e.name);

    designEntities.forEach(ent => {
      if (!ent.name) {
        errors.push({ layer: "design", message: "Design Entity missing name", severity: "error" });
      }
      const fields = ent.fields || [];
      if (fields.length === 0) {
        errors.push({ layer: "design", message: `Design Entity [${ent.name}] has no fields defined.`, severity: "warning" });
      }
      fields.forEach(f => {
        if (f.type === "relation" && f.refEntity && !entityNames.includes(f.refEntity)) {
          errors.push({
            layer: "design",
            message: `Design entity [${ent.name}] field [${f.name}] references non-existent entity [${f.refEntity}].`,
            severity: "error",
            code: "ERR_REF_ENTITY_MISSING"
          });
        }
      });
    });

    // Relationships consistency
    checkedRules.push("Validating referential consistency across entity relationships");
    const relationships = app.design.relationships || [];
    relationships.forEach(rel => {
      if (!entityNames.includes(rel.fromEntity)) {
        errors.push({
          layer: "design",
          message: `Relationship references non-existent 'from' entity [${rel.fromEntity}]`,
          severity: "error",
          code: "ERR_REL_FROM_MISSING"
        });
      }
      if (!entityNames.includes(rel.toEntity)) {
        errors.push({
          layer: "design",
          message: `Relationship references non-existent 'to' entity [${rel.toEntity}]`,
          severity: "error",
          code: "ERR_REL_TO_MISSING"
        });
      }
    });
  }

  // Check UI -> API alignment
  if (app.ui && app.api) {
    checkedRules.push("Aligning UI components source APIs with active REST API routes");
    const apiPaths = (app.api.endpoints || []).map(ep => ep.path);
    const screens = app.ui.screens || [];

    screens.forEach(scr => {
      const components = scr.components || [];
      components.forEach(comp => {
        if (comp.sourceApi && !apiPaths.includes(comp.sourceApi)) {
          errors.push({
            layer: "ui",
            message: `Screen [${scr.title}] component [${comp.title}] binds to API target [${comp.sourceApi}] which is missing from the API endpoints schema.`,
            severity: "error",
            code: "ERR_UI_BROKEN_API_BINDING"
          });
        }
      });
    });
  }

  // Check API -> Database alignment
  if (app.api && app.database) {
    checkedRules.push("Correlating API routes to matching database tables");
    const tableNames = (app.database.tables || []).map(t => t.tableName.toLowerCase());

    (app.api.endpoints || []).forEach(ep => {
      // Find what table this route operates on (heuristic based on path like /api/contacts -> contact tables)
      const pathSegments = ep.path.split("/");
      const lastSegment = pathSegments[pathSegments.length - 1];
      if (ep.path.startsWith("/api/") && ep.path !== "/api/auth/login") {
        const potentialTablePlural = lastSegment.toLowerCase();
        const tableWithNameExists = tableNames.some(t => t === potentialTablePlural || potentialTablePlural.startsWith(t.slice(0, t.length - 1)));
        if (!tableWithNameExists && tableNames.length > 0) {
          errors.push({
            layer: "api",
            message: `API Route [${ep.path}] executes database lookups but no corresponding database table (such as '${potentialTablePlural}') was found in the Database registry.`,
            severity: "warning",
            code: "WAR_API_DB_ALIGNMENT"
          });
        }
      }
    });
  }

  // Check Auth -> API alignment
  if (app.auth && app.api) {
    checkedRules.push("Verifying authentication access configurations for secured API gateways");
    const apiPaths = (app.api.endpoints || []).map(p => p.path);
    const securedRoutes = app.auth.securedRoutes || [];

    securedRoutes.forEach(route => {
      if (!apiPaths.includes(route)) {
        errors.push({
          layer: "auth",
          message: `Auth: Secured route [${route}] refers to a path that is not declared in the API endpoints registry.`,
          severity: "error",
          code: "ERR_AUTH_ORPHAN_ROUTE"
        });
      }
    });

    const userRoles = (app.auth.rolesConfig || []).map(r => r.role);
    (app.api.endpoints || []).forEach(ep => {
      if (ep.requiredRole && !userRoles.includes(ep.requiredRole)) {
        errors.push({
          layer: "api",
          message: `API Route [${ep.path}] demands role access permission [${ep.requiredRole}] which does not exist in the Auth Roles registry.`,
          severity: "error",
          code: "ERR_API_UNKNOWN_ROLE"
        });
      }
    });
  }

  // Check Entities -> Database alignment
  if (app.design && app.database) {
    checkedRules.push("Comparing structural fields in system design entities to database schema layout");
    const tables = app.database.tables || [];
    const designEntities = app.design.entities || [];

    designEntities.forEach(ent => {
      const tableName = `${ent.name}s`.toLowerCase();
      const matchingTable = tables.find(t => t.tableName.toLowerCase() === tableName);
      if (!matchingTable) {
        errors.push({
          layer: "database",
          message: `System Design entity [${ent.name}] is defined, but no matching SQL table [${ent.name}s] is present in the physical Database Schema.`,
          severity: "error",
          code: "ERR_DB_TABLE_MISSING"
        });
      } else {
        const tableCols = (matchingTable.columns || []).map(c => c.name.toLowerCase());
        ent.fields.forEach(f => {
          if (!tableCols.includes(f.name.toLowerCase())) {
            errors.push({
              layer: "database",
              message: `DB table [${matchingTable.tableName}] is missing column [${f.name}] defined by System Design specifications.`,
              severity: "warning",
              code: "WAR_DB_COLUMN_MISMATCH"
            });
          }
        });
      }
    });
  }

  const hasErrors = errors.some(e => e.severity === "error");

  return {
    valid: !hasErrors,
    errors,
    checkedRules
  };
}
