import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { extractIntent } from "./server/compiler/intentExtractor";
import { designSystem } from "./server/compiler/systemDesigner";
import { generateSchemas } from "./server/compiler/schemaGenerator";
import { validateApplication } from "./server/compiler/validator";
import { repairApplication } from "./server/compiler/repairEngine";
import { simulateRuntime } from "./server/compiler/runtimeSimulator";
import { MasterApplicationSchema, PromptEvalResult } from "./src/types";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: compiler pipeline
  app.post("/api/compiler/compile", async (req, res) => {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      res.status(400).json({ error: "Prompt is required and must be a string." });
      return;
    }

    try {
      // Stage 1: Intent Extraction
      const extraction = await extractIntent(prompt);
      
      // Handle Vague Prompts
      if (extraction.isVague) {
        res.json({
          status: "vague",
          vaguenessWarning: extraction.vaguenessWarning,
          app_name: extraction.appName
        });
        return;
      }

      // Handle Conflicting Prompts
      if (extraction.conflicts.length > 0) {
        res.json({
          status: "conflict",
          conflictReport: extraction.conflicts,
          app_name: extraction.appName
        });
        return;
      }

      // Stage 2: System Design
      const design = await designSystem(extraction.intent);

      // Stage 3: Schema Generation
      const sheets = await generateSchemas(extraction.intent, design);

      // Assemble Master Schema
      const masterApp: MasterApplicationSchema = {
        app_name: extraction.appName,
        intent: extraction.intent,
        design: design,
        ui: sheets.ui,
        api: sheets.api,
        database: sheets.database,
        auth: sheets.auth,
        business_logic: sheets.business_logic
      };

      // Stage 4: Validation Engine
      const valReport = validateApplication(masterApp);
      masterApp.validation_report = valReport;

      let repairedApp = masterApp;
      let repairReport = {
        repaired: false,
        repairsPerformed: [],
        attempts: 0
      };

      // Stage 5: Repair Engine
      if (!valReport.valid) {
        const repairResult = await repairApplication(masterApp);
        repairedApp = repairResult.app;
        repairReport = repairResult.report;
      }
      repairedApp.repair_report = repairReport;

      // Stage 6: Runtime Simulator
      const simReport = simulateRuntime(repairedApp);
      repairedApp.execution_report = simReport;

      res.json({
        status: "success",
        app: repairedApp,
        assumptionReport: extraction.assumptions
      });
      
    } catch (error: any) {
      console.error("AI Compilation Pipeline failed:", error);
      res.status(500).json({ error: error?.message || "Internal compilation server error." });
    }
  });

  // API Route: Evaluation Suite runner
  app.post("/api/compiler/evaluate", async (req, res) => {
    const { prompts } = req.body as { prompts: { text: string; type: "standard" | "edge" }[] };
    if (!prompts || !Array.isArray(prompts)) {
      res.status(400).json({ error: "Prompts array required." });
      return;
    }

    try {
      const results: PromptEvalResult[] = [];
      
      // Run evaluation requests
      for (const item of prompts) {
        const start = Date.now();
        let success = false;
        let appName = "Pending";
        let stagesCompleted: string[] = ["Started"];
        let repairPerformed = false;
        let validationFailuresCount = 0;
        let runtimeFailuresCount = 0;

        try {
          // 1. Intent
          const extraction = await extractIntent(item.text);
          appName = extraction.appName;
          
          if (extraction.isVague) {
            stagesCompleted.push("Intent Extracted (Vague Flagged)");
            results.push({
              prompt: item.text,
              type: item.type,
              appName,
              success: true, // Vagueness successfully flagged is classified as a handled success state
              stagesCompleted,
              repairPerformed: false,
              latencyMs: Date.now() - start,
              validationFailuresCount: 0,
              runtimeFailuresCount: 0
            });
            continue;
          }

          if (extraction.conflicts.length > 0) {
            stagesCompleted.push("Intent Extracted (Conflict Flagged)");
            results.push({
              prompt: item.text,
              type: item.type,
              appName,
              success: true, // Conflict successfully flagged and handled
              stagesCompleted,
              repairPerformed: false,
              latencyMs: Date.now() - start,
              validationFailuresCount: 0,
              runtimeFailuresCount: 0
            });
            continue;
          }

          stagesCompleted.push("Intent Extraction");

          // 2. Design
          const design = await designSystem(extraction.intent);
          stagesCompleted.push("System Design");

          // 3. Schema
          const sheets = await generateSchemas(extraction.intent, design);
          stagesCompleted.push("Schema Generation");

          const masterApp: MasterApplicationSchema = {
            app_name: extraction.appName,
            intent: extraction.intent,
            design: design,
            ui: sheets.ui,
            api: sheets.api,
            database: sheets.database,
            auth: sheets.auth,
            business_logic: sheets.business_logic
          };

          // 4. Validate
          const valReport = validateApplication(masterApp);
          stagesCompleted.push("Validation");
          validationFailuresCount = valReport.errors.filter(e => e.severity === "error").length;

          let finalApp = masterApp;
          if (!valReport.valid) {
            repairPerformed = true;
            const repairResult = await repairApplication(masterApp);
            finalApp = repairResult.app;
            stagesCompleted.push("Repair Engine");
          }

          // 5. Simulate
          const exeReport = simulateRuntime(finalApp);
          runtimeFailuresCount = exeReport.success ? 0 : 1;
          stagesCompleted.push("Runtime Simulation");

          success = exeReport.success;
          
        } catch (err) {
          console.error("Evaluation element failed", err);
        }

        results.push({
          prompt: item.text,
          type: item.type,
          appName,
          success,
          stagesCompleted,
          repairPerformed,
          latencyMs: Date.now() - start,
          validationFailuresCount,
          runtimeFailuresCount
        });
      }

      res.json({ results });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Evaluation execution error." });
    }
  });

  // Vite Integration for asset loading
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server launched and listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
