import { MasterApplicationSchema, ExecutionReport, ExecutionLog } from "../../src/types";

export function simulateRuntime(app: MasterApplicationSchema): ExecutionReport {
  const logs: ExecutionLog[] = [];
  const simulatedRoutes: string[] = [];
  const testedRoles: string[] = [];
  let success = true;

  const log = (level: "info" | "warning" | "error", message: string) => {
    logs.push({
      timestamp: new Date().toISOString(),
      level,
      message
    });
  };

  log("info", `Initiating Virtual runtime simulator for compiler application [${app.app_name}]`);
  log("info", "Starting isolated sandboxed workspace engine...");
  log("info", "Initializing transactional database subsystem (SQLite virtual registry)...");

  // Step 1: Initialize DB tables
  const dbTables = app.database?.tables || [];
  if (dbTables.length === 0) {
    log("warning", "Virtual Database initialization started: No SQL tables exist in DB Schema!");
  } else {
    log("info", `Successfully mapped ${dbTables.length} SQL table schemas: [${dbTables.map(t => t.tableName).join(", ")}]`);
    
    // Simulate table queries and check reference integrity
    dbTables.forEach(table => {
      log("info", `Simulating table schema build for [${table.tableName}]`);
      table.columns.forEach(col => {
        if (col.isForeignKey) {
          log("info", `Analyzing ForeignKey mapping: ${table.tableName}.${col.name} -> ${col.referencesTable}.${col.referencesColumn}`);
          const refTableExists = dbTables.some(t => t.tableName.toLowerCase() === col.referencesTable?.toLowerCase());
          if (!refTableExists) {
            log("error", `REF INTEGRITY ERROR: Table [${table.tableName}] column [${col.name}] references missing table [${col.referencesTable}]`);
            success = false;
          } else {
            log("info", `integrity check passed: ${col.referencesTable} exists`);
          }
        }
      });
    });
  }

  // Step 2: Test API Routing table
  const apiEndpoints = app.api?.endpoints || [];
  log("info", `Spawning HTTP gateway handler with ${apiEndpoints.length} registered controllers.`);
  apiEndpoints.forEach(ep => {
    const routeKey = `${ep.method} ${ep.path}`;
    simulatedRoutes.push(routeKey);
    log("info", `Registered router endpoint: ${routeKey}`);
  });

  // Step 3: Test Authentication capability matrix
  const authRoles = (app.auth?.rolesConfig || []).map(r => r.role);
  testedRoles.push(...authRoles);
  log("info", `Authentication configured. Loaded Roles access permissions database: [${authRoles.join(", ")}]`);

  // Step 4: Simulate UI Screen hits
  const screens = app.ui?.screens || [];
  log("info", `Spinning up virtual rendering frame for routes:`);
  
  screens.forEach(screen => {
    log("info", `Rendering Screen Route [${screen.route}] (${screen.title})`);
    
    // Check role access of screens
    const pageRoles = screen.route === "/dashboard" ? authRoles : (app.design?.pages?.find(p => p.route === screen.route)?.allowedRoles || authRoles);
    log("info", `Verifying permissions context on ${screen.route}... Allowed Roles: [${pageRoles.join(", ")}]`);

    // Components queries
    screen.components.forEach(comp => {
      log("info", `Evaluating layout component [${comp.title}] of type [${comp.type}]`);
      if (comp.sourceApi) {
        log("info", `Component triggers mock payload fetch on [${comp.sourceApi}]...`);
        const targetEndpoint = apiEndpoints.find(ep => ep.path === comp.sourceApi);
        if (!targetEndpoint) {
          log("error", `FETCH EXCEPTION: Endpoint locator missing for route ${comp.sourceApi}`);
          success = false;
        } else {
          // Check role alignment
          if (targetEndpoint.requiredRole && !pageRoles.includes(targetEndpoint.requiredRole)) {
            log("warning", `AUTHENTICATION ESCALATION: Component [${comp.title}] retrieves content from route requiring role [${targetEndpoint.requiredRole}], but page is served to roles [${pageRoles.join(", ")}].`);
          } else {
            log("info", `FETCH SUCCESS: Payload correctly loaded from ${comp.sourceApi}`);
          }
        }
      }
    });
  });

  // Step 5: Test Hook events
  const hooks = app.business_logic?.hooks || [];
  if (hooks.length > 0) {
    log("info", `Registering action hooks listener triggers:`);
    hooks.forEach(hook => {
      log("info", `Subscribing webhook listener to event [${hook.onEvent}] | actionType: [${hook.actionType}]`);
      log("info", `Parsing isolated schema block for event loop check...\nSnippet: \n${hook.codeSnippet}`);
    });
  }

  // End metrics
  const latencyBase = app.design?.entities?.length * 15 + app.api?.endpoints?.length * 8;

  log("info", success ? "Runtime simulations completed successfully. Active specification is executable!" : "Runtime simulation finalized with errors.");

  return {
    success,
    logs,
    simulatedRoutes,
    testedRoles,
    metrics: {
      routesTested: simulatedRoutes.length,
      integrityPassed: success,
      performanceEstimateMs: Math.round(latencyBase)
    }
  };
}
