import { GoogleGenAI, Type } from "@google/genai";
import { SystemDesignSpec, IntentSpec } from "../../src/types";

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

export async function designSystem(intent: IntentSpec): Promise<SystemDesignSpec> {
  const client = getGeminiClient();
  if (!client) {
    return simulateSystemDesign(intent);
  }

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `
You are the System Design module (system_designer.py) for the AI Application Compiler.
Your goal is to detail the architectural plan for an application based on its analyzed Intents.

The Output MUST contain:
1. entities: Objects derived from intent entities with specific primitive fields (string, number, boolean, datetime, relation).
2. relationships: Linking generated entities together with explicit mapping types ('one-to-one', 'one-to-many', 'many-to-many').
3. pages: Visual screen routes containing logical UI element designations (form, table, chart, stat, button, etc.) and matching roles.
4. flows: Sequence of user actions linked to actors/roles.
5. permissions: Assign authorizations ('create', 'read', 'update', 'delete') mapping roles directly to entities.
6. businessRules: Core business trigger conditions linked to logical actions.

INTENT SPECIFICATION:
${JSON.stringify(intent, null, 2)}

Return your output EXACTLY matching this JSON layout:
{
  "entities": [
    {
      "name": "EntityName",
      "fields": [
        { "name": "field_name", "type": "string", "required": true },
        { "name": "ref_id", "type": "relation", "required": false, "refEntity": "OtherEntity" }
      ]
    }
  ],
  "relationships": [
    { "fromEntity": "EntityName", "toEntity": "OtherEntity", "type": "one-to-many" }
  ],
  "pages": [
    {
      "name": "Dashboard Page",
      "route": "/dashboard",
      "components": ["Overview Stat Blocks", "Interactive Chart", "Item Table"],
      "allowedRoles": ["Admin", "User"]
    }
  ],
  "flows": [
    {
      "name": "Onboard Lead",
      "description": "Log new contact and tag status",
      "actor": "Sales Agent",
      "steps": ["Open UI", "Input Fields", "Submit and alert database"]
    }
  ],
  "permissions": [
    { "role": "Admin", "entity": "EntityName", "actions": ["create", "read", "update", "delete"] }
  ],
  "businessRules": [
    {
      "name": "Notification Alert",
      "trigger": "on_create_lead",
      "condition": "status == 'urgent'",
      "action": "dispatch_internal_email"
    }
  ]
}

CRITICAL CONSISTENCY CHECKS:
1. All Entities in the 'relationships' and 'permissions' must exist in the 'entities' list.
2. All Roles in 'permissions' and 'pages.allowedRoles' must correspond to the Roles defined in the Intent (${JSON.stringify(intent.roles)}). If no roles were found or defined, default to "User" and "Admin" where appropriate.
3. Every page needs a corresponding router path.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["entities", "relationships", "pages", "flows", "permissions", "businessRules"],
          properties: {
            entities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "fields"],
                properties: {
                  name: { type: Type.STRING },
                  fields: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["name", "type", "required"],
                      properties: {
                        name: { type: Type.STRING },
                        type: { type: Type.STRING },
                        required: { type: Type.BOOLEAN },
                        refEntity: { type: Type.STRING }
                      }
                    }
                  }
                }
              }
            },
            relationships: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["fromEntity", "toEntity", "type"],
                properties: {
                  fromEntity: { type: Type.STRING },
                  toEntity: { type: Type.STRING },
                  type: { type: Type.STRING }
                }
              }
            },
            pages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "route", "components", "allowedRoles"],
                properties: {
                  name: { type: Type.STRING },
                  route: { type: Type.STRING },
                  components: { type: Type.ARRAY, items: { type: Type.STRING } },
                  allowedRoles: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            flows: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "description", "actor", "steps"],
                properties: {
                  name: { type: Type.STRING },
                  description: { type: Type.STRING },
                  actor: { type: Type.STRING },
                  steps: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            permissions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["role", "entity", "actions"],
                properties: {
                  role: { type: Type.STRING },
                  entity: { type: Type.STRING },
                  actions: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              }
            },
            businessRules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["name", "trigger", "condition", "action"],
                properties: {
                  name: { type: Type.STRING },
                  trigger: { type: Type.STRING },
                  condition: { type: Type.STRING },
                  action: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    return JSON.parse(response.text || "{}") as SystemDesignSpec;
  } catch (error) {
    console.error("Gemini System Designer failed, using simulation.", error);
    return simulateSystemDesign(intent);
  }
}

function simulateSystemDesign(intent: IntentSpec): SystemDesignSpec {
  const roles = intent.roles.length > 0 ? intent.roles : ["User", "Admin"];
  const entities = intent.entities.length > 0 ? intent.entities : ["Item", "Transaction", "User"];
  
  // Format entities as specs
  const entitySpecs = entities.map(ent => {
    let fields: any[] = [
      { name: "id", type: "string", required: true },
      { name: "createdAt", type: "datetime", required: true }
    ];
    
    if (ent.toLowerCase() === "user") {
      fields.push(
        { name: "email", type: "string", required: true },
        { name: "role", type: "string", required: true },
        { name: "isActive", type: "boolean", required: true }
      );
    } else if (ent.toLowerCase() === "contact" || ent.toLowerCase() === "lead") {
      fields.push(
        { name: "fullName", type: "string", required: true },
        { name: "email", type: "string", required: true },
        { name: "phone", type: "string", required: false },
        { name: "status", type: "string", required: true },
        { name: "assignedUserId", type: "relation", required: false, refEntity: "User" }
      );
    } else if (ent.toLowerCase() === "deal" || ent.toLowerCase() === "transaction") {
      fields.push(
        { name: "title", type: "string", required: true },
        { name: "amount", type: "number", required: true },
        { name: "stage", type: "string", required: true },
        { name: "contactId", type: "relation", required: true, refEntity: "Contact" }
      );
    } else {
      fields.push(
        { name: "title", type: "string", required: true },
        { name: "description", type: "string", required: false },
        { name: "ownerId", type: "relation", required: true, refEntity: "User" }
      );
    }
    
    return { name: ent, fields };
  });

  // Relationships
  const relationships: any[] = [];
  if (entities.includes("Contact") && entities.includes("User")) {
    relationships.push({ fromEntity: "Contact", toEntity: "User", type: "one-to-many" });
  }
  if (entities.includes("Deal") && entities.includes("Contact")) {
    relationships.push({ fromEntity: "Deal", toEntity: "Contact", type: "one-to-many" });
  }
  if (relationships.length === 0 && entitySpecs.length > 1) {
    relationships.push({ fromEntity: entitySpecs[1].name, toEntity: entitySpecs[0].name, type: "one-to-many" });
  }

  // Navigation pages
  const pages = [
    {
      name: "Dashboard Analytics",
      route: "/dashboard",
      components: ["Performance Stat Cards", "Monthly Activity Line Chart", "Core Actions Widget"],
      allowedRoles: roles
    }
  ];

  entities.forEach(ent => {
    pages.push({
      name: `${ent} Registry`,
      route: `/${ent.toLowerCase()}s`,
      components: [`${ent} Search & Filters`, `${ent} Interactive Data Grid`, `Add ${ent} Popup Modal`],
      allowedRoles: roles
    });
  });

  if (roles.includes("Admin")) {
    pages.push({
      name: "Security Roles Control",
      route: "/admin/roles",
      components: ["Role Configuration Grid", "System Logs Monitor"],
      allowedRoles: ["Admin"]
    });
  }

  // Permissions mappings
  const permissions: any[] = [];
  roles.forEach(role => {
    entitySpecs.forEach(entSpec => {
      let actions = ["read"];
      if (role === "Admin" || role === "Manager") {
        actions = ["create", "read", "update", "delete"];
      } else if (role.toLowerCase().includes("agent") || role.toLowerCase().includes("representative") || role.toLowerCase() === "user") {
        actions = ["create", "read", "update"];
      }
      permissions.push({
        role,
        entity: entSpec.name,
        actions
      });
    });
  });

  // Business Rules
  const businessRules = [
    {
      name: "Integrity Audit Trace",
      trigger: "on_create",
      condition: "entity.id != null",
      action: "write_security_audit_log"
    }
  ];

  if (entities.includes("Deal")) {
    businessRules.push({
      name: "High Value Lead Notification",
      trigger: "on_create_deal",
      condition: "amount > 50000",
      action: "notify_escalation_slack"
    });
  }

  return {
    entities: entitySpecs,
    relationships,
    pages,
    flows: [
      {
        name: "Standard Lifecycle Logging",
        description: `Create record details within system`,
        actor: roles[0],
        steps: ["Visit Registry Page", "Click Add Item Button", "Populate Required Fields", "Press Submit"]
      }
    ],
    permissions,
    businessRules
  };
}
