import { GoogleGenAI, Type } from "@google/genai";
import { IntentSpec, SystemDesignSpec, UISchema, ApiSchema, DatabaseSchema, AuthSchema, BusinessLogicSchema } from "../../src/types";

let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
    if (!aiInstance) {
      aiInstance = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiInstance;
  }
  return null;
}

export interface GeneratedSchemas {
  ui: UISchema;
  api: ApiSchema;
  database: DatabaseSchema;
  auth: AuthSchema;
  business_logic: BusinessLogicSchema;
}

export async function generateSchemas(intent: IntentSpec, design: SystemDesignSpec): Promise<GeneratedSchemas> {
  const client = getGeminiClient();
  if (!client) {
    return simulateSchemaGeneration(intent, design);
  }

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `
You are the Schema Generator module (schema_generator.py) for the AI Application Compiler.
Your role is to map a high-level System Design into highly cohesive, detailed physical schemas.

You must generate:
1. ui: A client-side visual schema with customized color theme, navigation maps, and specific elements inside each application screen.
2. api: A complete list of RESTful endpoints enabling GET/POST/PUT/DELETE interactions matching the system design roles/entities.
3. database: Detailed physical tables and structured columns (matching type designations: VARCHAR, INTEGER, BOOLEAN, TIMESTAMP, etc.). Assign Primary and Foreign keys.
4. auth: Authentication parameters, role registries with login permissions, secured paths list.
5. business_logic: Automated webhook triggers or hook behaviors.

SYSTEM DESIGN:
${JSON.stringify(design, null, 2)}

INTENT SPEC:
${JSON.stringify(intent, null, 2)}

Return your output EXACTLY matching this JSON structure:
{
  "ui": {
    "theme": {
      "primaryColor": "e.g., #0f172a, #2563eb",
      "fontFamily": "Inter, sans-serif or Space Grotesk",
      "layoutType": "sidebar"
    },
    "navigation": {
      "title": "My App Hub",
      "links": [
        { "label": "Contacts Link", "route": "/contacts", "icon": "Users", "roles": ["Admin", "Sales"] }
      ]
    },
    "screens": [
      {
        "screenId": "contacts_page",
        "title": "Contacts Grid",
        "route": "/contacts",
        "layout": "grid",
        "components": [
          { "id": "header_block", "type": "header", "title": "Manage Leads" },
          { "id": "list_grid", "type": "table", "title": "Lead Records", "sourceApi": "/api/contacts", "fields": ["fullName", "email", "status"] }
        ]
      }
    ]
  },
  "api": {
    "endpoints": [
      {
        "path": "/api/contacts",
        "method": "GET",
        "description": "Fetch list of active contacts",
        "requiredRole": "User",
        "responseBody": { "id": "string", "fullName": "string", "status": "string" }
      }
    ]
  },
  "database": {
    "tables": [
      {
        "tableName": "Contacts",
        "columns": [
          { "name": "id", "dataType": "VARCHAR(36)", "isNullable": false, "isPrimaryKey": true },
          { "name": "assignedUserId", "dataType": "VARCHAR(36)", "isNullable": true, "isPrimaryKey": false, "isForeignKey": true, "referencesTable": "Users", "referencesColumn": "id" }
        ]
      }
    ]
  },
  "auth": {
    "provider": "jwt",
    "tokenLifeTimeSec": 3600,
    "rolesConfig": [
      { "role": "Admin", "canRegister": false, "mfaRequired": true }
    ],
    "securedRoutes": ["/api/contacts", "/admin/roles"]
  },
  "business_logic": {
    "hooks": [
      {
        "onEvent": "on_create_contact",
        "actionType": "validate",
        "codeSnippet": "if (!payload.email.includes('@')) throw new Error('Invalid Email format');"
      }
    ]
  }
}

CRITICAL SCHEMA COHESION DIRECTIVES:
1. Every component inside the 'screens' referencing a 'sourceApi' must have a matching entry in 'api.endpoints'.
2. The Database tables must support the Entities and Relationships declared in the system design. Link columns with 'isForeignKey' and 'referencesTable' corresponding to the actual primary table column.
3. Every secured route in 'auth.securedRoutes' should map to a route defined in 'api.endpoints' or 'ui.screens'.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["ui", "api", "database", "auth", "business_logic"],
          properties: {
            ui: {
              type: Type.OBJECT,
              required: ["theme", "navigation", "screens"],
              properties: {
                theme: {
                  type: Type.OBJECT,
                  required: ["primaryColor", "fontFamily", "layoutType"],
                  properties: {
                    primaryColor: { type: Type.STRING },
                    fontFamily: { type: Type.STRING },
                    layoutType: { type: Type.STRING }
                  }
                },
                navigation: {
                  type: Type.OBJECT,
                  required: ["title", "links"],
                  properties: {
                    title: { type: Type.STRING },
                    links: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        required: ["label", "route", "icon", "roles"],
                        properties: {
                          label: { type: Type.STRING },
                          route: { type: Type.STRING },
                          icon: { type: Type.STRING },
                          roles: { type: Type.ARRAY, items: { type: Type.STRING } }
                        }
                      }
                    }
                  }
                },
                screens: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["screenId", "title", "route", "layout", "components"],
                    properties: {
                      screenId: { type: Type.STRING },
                      title: { type: Type.STRING },
                      route: { type: Type.STRING },
                      layout: { type: Type.STRING },
                      components: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          required: ["id", "type", "title"],
                          properties: {
                            id: { type: Type.STRING },
                            type: { type: Type.STRING },
                            title: { type: Type.STRING },
                            sourceApi: { type: Type.STRING },
                            fields: { type: Type.ARRAY, items: { type: Type.STRING } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            api: {
              type: Type.OBJECT,
              required: ["endpoints"],
              properties: {
                endpoints: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["path", "method", "description"],
                    properties: {
                      path: { type: Type.STRING },
                      method: { type: Type.STRING },
                      description: { type: Type.STRING },
                      requiredRole: { type: Type.STRING },
                      requestBody: { type: Type.OBJECT },
                      responseBody: { type: Type.OBJECT }
                    }
                  }
                }
              }
            },
            database: {
              type: Type.OBJECT,
              required: ["tables"],
              properties: {
                tables: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["tableName", "columns"],
                    properties: {
                      tableName: { type: Type.STRING },
                      columns: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          required: ["name", "dataType", "isNullable", "isPrimaryKey"],
                          properties: {
                            name: { type: Type.STRING },
                            dataType: { type: Type.STRING },
                            isNullable: { type: Type.BOOLEAN },
                            isPrimaryKey: { type: Type.BOOLEAN },
                            isForeignKey: { type: Type.BOOLEAN },
                            referencesTable: { type: Type.STRING },
                            referencesColumn: { type: Type.STRING }
                          }
                        }
                      }
                    }
                  }
                }
              }
            },
            auth: {
              type: Type.OBJECT,
              required: ["provider", "tokenLifeTimeSec", "rolesConfig", "securedRoutes"],
              properties: {
                provider: { type: Type.STRING },
                tokenLifeTimeSec: { type: Type.INTEGER },
                rolesConfig: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["role", "canRegister", "mfaRequired"],
                    properties: {
                      role: { type: Type.STRING },
                      canRegister: { type: Type.BOOLEAN },
                      mfaRequired: { type: Type.BOOLEAN }
                    }
                  }
                },
                securedRoutes: { type: Type.ARRAY, items: { type: Type.STRING } }
              }
            },
            business_logic: {
              type: Type.OBJECT,
              required: ["hooks"],
              properties: {
                hooks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["onEvent", "actionType", "codeSnippet"],
                    properties: {
                      onEvent: { type: Type.STRING },
                      actionType: { type: Type.STRING },
                      codeSnippet: { type: Type.STRING }
                    }
                  }
                }
              }
            }
          }
        }
      }
    });

    return JSON.parse(response.text || "{}") as GeneratedSchemas;
  } catch (error) {
    console.error("Gemini Schema Generator failed, simulating schemas.", error);
    return simulateSchemaGeneration(intent, design);
  }
}

function simulateSchemaGeneration(intent: IntentSpec, design: SystemDesignSpec): GeneratedSchemas {
  // Extract info from design
  const entityNames = design.entities.map(e => e.name);
  const roles = design.permissions.map(p => p.role).filter((v, i, a) => a.indexOf(v) === i);
  const mainRole = roles[0] || "User";

  // UISchema
  const theme = {
    primaryColor: "#0f172a",
    fontFamily: "Space Grotesk, sans-serif",
    layoutType: "sidebar"
  };

  const links = [
    { label: "Dashboard", route: "/dashboard", icon: "LayoutDashboard", roles }
  ];
  entityNames.forEach(entName => {
    links.push({
      label: `${entName}s`,
      route: `/${entName.toLowerCase()}s`,
      icon: entName.toLowerCase() === "user" ? "Users" : entName.toLowerCase() === "deal" || entName.toLowerCase() === "transaction" ? "DollarSign" : "Database",
      roles
    });
  });

  const screens = design.pages.map(p => {
    return {
      screenId: p.route.replace(/\//g, "") + "_page",
      title: p.name,
      route: p.route,
      layout: "default",
      components: p.components.map((comp, idx) => {
        let type: "header" | "button" | "table" | "chart" | "stat" = "stat";
        if (idx === 0) type = "header";
        else if (comp.toLowerCase().includes("table") || comp.toLowerCase().includes("grid")) type = "table";
        else if (comp.toLowerCase().includes("chart")) type = "chart";
        else if (comp.toLowerCase().includes("stat")) type = "stat";
        else if (comp.toLowerCase().includes("button") || comp.toLowerCase().includes("action")) type = "button";

        let sourceApi: string | undefined;
        let fields: string[] | undefined;

        if (type === "table") {
          const matchingEnt = entityNames.find(e => comp.toLowerCase().includes(e.toLowerCase()));
          const actualEntName = matchingEnt || entityNames[0] || "Item";
          sourceApi = `/api/${actualEntName.toLowerCase()}s`;
          fields = ["id", "createdAt"];
          const fullEnt = design.entities.find(e => e.name === actualEntName);
          if (fullEnt) {
            fields = fullEnt.fields.slice(0, 4).map(f => f.name);
          }
        }

        return {
          id: comp.toLowerCase().replace(/\s+/g, "_") + "_" + idx,
          type,
          title: comp,
          sourceApi,
          fields
        };
      })
    };
  });

  const ui: UISchema = { theme, navigation: { title: intent.appType || "Enterprise Platform", links }, screens };

  // ApiSchema
  const endpoints: any[] = [
    {
      path: "/api/auth/login",
      method: "POST",
      description: "Sign in to compile sessions",
      responseBody: { token: "string", role: "string", email: "string" }
    }
  ];

  entityNames.forEach(entName => {
    endpoints.push({
      path: `/api/${entName.toLowerCase()}s`,
      method: "GET",
      description: `Retrieve all registered ${entName} records`,
      requiredRole: mainRole,
      responseBody: { count: "number", data: "array" }
    });

    endpoints.push({
      path: `/api/${entName.toLowerCase()}s`,
      method: "POST",
      description: `Log new ${entName} detail record`,
      requiredRole: mainRole,
      requestBody: { name: "string" },
      responseBody: { success: "boolean", id: "string" }
    });
  });

  const api: ApiSchema = { endpoints };

  // DatabaseSchema
  const tables = design.entities.map(ent => {
    const columns = ent.fields.map(f => {
      let dataType = "VARCHAR(255)";
      if (f.type === "number") dataType = "DECIMAL(10,2)";
      else if (f.type === "boolean") dataType = "INTEGER"; // SQLite stores boolean as integers 0 or 1
      else if (f.type === "datetime") dataType = "TIMESTAMP";

      return {
        name: f.name,
        dataType,
        isNullable: !f.required,
        isPrimaryKey: f.name === "id",
        isForeignKey: f.type === "relation",
        referencesTable: f.type === "relation" ? `${f.refEntity}s` : undefined,
        referencesColumn: f.type === "relation" ? "id" : undefined
      };
    });

    // Make sure id exists
    if (!columns.some(col => col.name === "id")) {
      columns.unshift({
        name: "id",
        dataType: "VARCHAR(36)",
        isNullable: false,
        isPrimaryKey: true,
        isForeignKey: false,
        referencesTable: undefined,
        referencesColumn: undefined
      });
    }

    return {
      tableName: `${ent.name}s`,
      columns
    };
  });

  const database: DatabaseSchema = { tables };

  // AuthSchema
  const auth: AuthSchema = {
    provider: "jwt",
    tokenLifeTimeSec: 3600,
    rolesConfig: roles.map(r => ({
      role: r,
      canRegister: r === "User",
      mfaRequired: r === "Admin"
    })),
    securedRoutes: endpoints.filter(ep => ep.requiredRole).map(ep => ep.path)
  };

  // BusinessLogicSchema
  const hooks = entityNames.map(ent => {
    return {
      onEvent: `on_create_${ent.toLowerCase()}`,
      actionType: "validate" as const,
      codeSnippet: `// System design hook for ${ent}\nconsole.log("Triggered audit event on create of ${ent}");\nif (!payload.id) { throw new Error("Referential validation state violated"); }`
    };
  });

  const business_logic: BusinessLogicSchema = { hooks };

  return { ui, api, database, auth, business_logic };
}
