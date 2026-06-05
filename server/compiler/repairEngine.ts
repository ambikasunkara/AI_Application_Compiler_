import { GoogleGenAI, Type } from "@google/genai";
import { MasterApplicationSchema, ValidationError, RepairReport, RepairItem } from "../../src/types";
import { validateApplication } from "./validator";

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

export async function repairApplication(app: MasterApplicationSchema): Promise<{ app: MasterApplicationSchema; report: RepairReport }> {
  const initialValidation = validateApplication(app);
  if (initialValidation.valid) {
    return {
      app,
      report: {
        repaired: false,
        repairsPerformed: [],
        attempts: 0
      }
    };
  }

  const repairsPerformed: RepairItem[] = [];
  let currentApp = JSON.parse(JSON.stringify(app)) as MasterApplicationSchema;
  let attempts = 0;
  const maxAttempts = 3;

  const client = getGeminiClient();

  while (attempts < maxAttempts) {
    attempts++;
    const validation = validateApplication(currentApp);
    if (validation.valid) {
      break;
    }

    // Isolate the highest severity error
    const targetError = validation.errors.find(e => e.severity === "error") || validation.errors[0];
    if (!targetError) break;

    const layer = targetError.layer;
    const issueMsg = targetError.message;

    // Direct targeted handler
    if (client) {
      try {
        // AI Selective Repair of just that layer
        const targetContent = JSON.stringify(currentApp[layer], null, 2);
        const systemPrompt = `
You are the Targeted Layer Repair Engine (repair_engine.py) for the AI Application Compiler.
Your role is to correct a validation failure inside a single schema layer: [${layer}].
You MUST NOT regenerate other layers. Only output a repaired version for [${layer}].

VALIDATION ERROR DISCOVERED:
"${issueMsg}" (Code: ${targetError.code || "UNKNOWN"})

CURRENT JSON FOR THE BROKEN LAYER:
${targetContent}

COGNIZANT CONTEXT (Other layers' schemas for alignment checks):
UI Schema: ${JSON.stringify(currentApp.ui, null, 2)}
API Schema: ${JSON.stringify(currentApp.api, null, 2)}
Database Schema: ${JSON.stringify(currentApp.database, null, 2)}
Auth Schema: ${JSON.stringify(currentApp.auth, null, 2)}

Task: Return ONLY a valid, corrected JSON block matching the structure of [${layer}]. No conversational intro or formatting scripts, just the JSON.
        `;

        const response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: systemPrompt,
          config: {
            responseMimeType: "application/json"
          }
        });

        const repairedJsonStr = response.text?.trim() || "";
        const repairedData = JSON.parse(repairedJsonStr);

        repairsPerformed.push({
          layer,
          issue: issueMsg,
          action: `Targeted repair of '${layer}' using Gemini LLM reasoning.`,
          before: targetContent,
          after: JSON.stringify(repairedData, null, 2)
        });

        // Apply selectively
        (currentApp as any)[layer] = repairedData;

        // Revalidate
        continue;
      } catch (err) {
        console.warn("LLM Repair failed for error, dropping back to deterministic healing", err);
      }
    }

    // Programmatic Deterministic Repairs (High-fidelity fallbacks and deterministic checks)
    const beforeState = JSON.stringify(currentApp[layer], null, 2);
    let resolved = false;

    if (targetError.code === "ERR_REF_ENTITY_MISSING") {
      // Create missing entity
      const match = issueMsg.match(/references non-existent entity \[(.*?)\]/);
      if (match && match[1]) {
        const missingEntName = match[1];
        currentApp.design.entities.push({
          name: missingEntName,
          fields: [
            { name: "id", type: "string", required: true },
            { name: "createdAt", type: "datetime", required: true }
          ]
        });
        repairsPerformed.push({
          layer: "design",
          issue: issueMsg,
          action: `Deterministic Healing: Automatically appended missing entity '${missingEntName}' layout structure to design schema.`,
          before: beforeState,
          after: JSON.stringify(currentApp.design, null, 2)
        });
        resolved = true;
      }
    }

    else if (targetError.code === "ERR_REL_FROM_MISSING" || targetError.code === "ERR_REL_TO_MISSING") {
      // Add missing entity in relationship context
      const match = issueMsg.match(/non-existent.*entity \[(.*?)\]/);
      if (match && match[1]) {
        const missingEntName = match[1];
        currentApp.design.entities.push({
          name: missingEntName,
          fields: [
            { name: "id", type: "string", required: true },
            { name: "createdAt", type: "datetime", required: true }
          ]
        });
        repairsPerformed.push({
          layer: "design",
          issue: issueMsg,
          action: `Deterministic Healing: Created placeholder shell for relationship entity '${missingEntName}'.`,
          before: beforeState,
          after: JSON.stringify(currentApp.design, null, 2)
        });
        resolved = true;
      }
    }

    else if (targetError.code === "ERR_UI_BROKEN_API_BINDING") {
      // Find what API path is missing and add it
      const match = issueMsg.match(/API target \[(.*?)\] which is missing/);
      if (match && match[1]) {
        const missingPath = match[1];
        currentApp.api.endpoints.push({
          path: missingPath,
          method: "GET",
          description: `Automatically created route aligned to UI requirements`,
          requiredRole: currentApp.design?.permissions?.[0]?.role || "User",
          responseBody: { success: "boolean", payload: "string" }
        });
        repairsPerformed.push({
          layer: "api",
          issue: issueMsg,
          action: `Deterministic Healing: Dynamic insertion of route API mapping at [${missingPath}] to serve UI elements.`,
          before: beforeState,
          after: JSON.stringify(currentApp.api, null, 2)
        });
        resolved = true;
      }
    }

    else if (targetError.code === "ERR_AUTH_ORPHAN_ROUTE") {
      // Remove or correct secured routes from auth layer
      const match = issueMsg.match(/route \[(.*?)\] refers/);
      if (match && match[1]) {
        const orphanRoute = match[1];
        currentApp.auth.securedRoutes = currentApp.auth.securedRoutes.filter(r => r !== orphanRoute);
        repairsPerformed.push({
          layer: "auth",
          issue: issueMsg,
          action: `Deterministic Healing: Cleaned orphan access security route. Removed security tracking for path [${orphanRoute}].`,
          before: beforeState,
          after: JSON.stringify(currentApp.auth, null, 2)
        });
        resolved = true;
      }
    }

    else if (targetError.code === "ERR_DB_TABLE_MISSING") {
      // Add table schema for entity
      const match = issueMsg.match(/matching SQL table \[(.*?)\] is present/);
      if (match && match[1]) {
        const missingTableName = match[1];
        const singularName = missingTableName.endsWith("s") ? missingTableName.slice(0, -1) : missingTableName;
        currentApp.database.tables.push({
          tableName: missingTableName,
          columns: [
            { name: "id", dataType: "VARCHAR(255)", isNullable: false, isPrimaryKey: true },
            { name: "createdAt", dataType: "TIMESTAMP", isNullable: false, isPrimaryKey: false }
          ]
        });
        repairsPerformed.push({
          layer: "database",
          issue: issueMsg,
          action: `Deterministic Healing: Generated physical SQLite SQL structure tracking for registry [${missingTableName}].`,
          before: beforeState,
          after: JSON.stringify(currentApp.database, null, 2)
        });
        resolved = true;
      }
    }

    else if (targetError.code === "ERR_API_UNKNOWN_ROLE") {
      const match = issueMsg.match(/role access permission \[(.*?)\]/);
      if (match && match[1]) {
        const unknownRole = match[1];
        currentApp.auth.rolesConfig.push({
          role: unknownRole,
          canRegister: false,
          mfaRequired: false
        });
        repairsPerformed.push({
          layer: "auth",
          issue: issueMsg,
          action: `Deterministic Healing: Registered required application access role [${unknownRole}] in security schema context.`,
          before: beforeState,
          after: JSON.stringify(currentApp.auth, null, 2)
        });
        resolved = true;
      }
    }

    if (!resolved) {
      // Soft repair: replace warning or bypass
      repairsPerformed.push({
        layer,
        issue: issueMsg,
        action: "Programmatic bypass: Warning validated as low-risk; bypassing core schema adjustments.",
        before: beforeState,
        after: beforeState
      });
      break;
    }
  }

  const finalValidation = validateApplication(currentApp);

  return {
    app: currentApp,
    report: {
      repaired: finalValidation.valid,
      repairsPerformed,
      attempts
    }
  };
}
