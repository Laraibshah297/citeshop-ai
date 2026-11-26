import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const PROJECT_ROOT = process.cwd();

test("1. All Core Production Documentation & Architecture Blueprints Exist", () => {
  const requiredDocs = [
    "README.md",
    "DESIGN.md",
    "docs/PRD.md",
    "docs/ARCHITECTURE.md",
    "docs/PLAN.md",
    "docs/SETUP.md",
    "docs/TESTING_AND_DEBUGGING.md",
    "prisma/schema.prisma",
    "supabase/migrations/001_init.sql",
    "mcp-server/index.mjs",
  ];

  for (const relPath of requiredDocs) {
    const fullPath = path.join(PROJECT_ROOT, relPath);
    assert.equal(
      fs.existsSync(fullPath),
      true,
      `Expected required artifact file to exist: ${relPath}`
    );
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 300, `Expected ${relPath} to contain substantial content`);
  }
});

test("2. Architecture Blueprint Contains All 5 UML Mermaid Diagrams", () => {
  const archContent = fs.readFileSync(
    path.join(PROJECT_ROOT, "docs/ARCHITECTURE.md"),
    "utf8"
  );
  assert.ok(archContent.includes("flowchart TB"), "Missing Component Architecture diagram");
  assert.ok(archContent.includes("sequenceDiagram"), "Missing Multi-Agent Sequence diagram");
  assert.ok(archContent.includes("classDiagram"), "Missing Domain Class diagram");
  assert.ok(archContent.includes("erDiagram"), "Missing Database ER diagram");
  assert.ok(archContent.includes("stateDiagram-v2"), "Missing Lifecycle State diagram");
});

test("3. All 7 Production Next.js API Routes Exist and Export HTTP Handlers", () => {
  const apiRoutes = [
    "src/app/api/auth/route.ts",
    "src/app/api/stores/route.ts",
    "src/app/api/scanner/route.ts",
    "src/app/api/agents/optimize/route.ts",
    "src/app/api/integrations/sync/route.ts",
    "src/app/api/mcp/route.ts",
    "src/app/api/health/route.ts",
  ];

  for (const route of apiRoutes) {
    const fullPath = path.join(PROJECT_ROOT, route);
    assert.equal(fs.existsSync(fullPath), true, `Missing API route: ${route}`);
    const source = fs.readFileSync(fullPath, "utf8");
    assert.ok(
      source.includes("export async function GET") ||
        source.includes("export async function POST"),
      `Route ${route} must export GET or POST handlers`
    );
  }
});

test("4. 3-Layer 12-Point GEO Scorer & 5-Agent Pipeline Modules Are Complete", () => {
  const scorerSource = fs.readFileSync(
    path.join(PROJECT_ROOT, "src/lib/engine/geo-scorer.ts"),
    "utf8"
  );
  assert.ok(scorerSource.includes("acc_robots_ai"));
  assert.ok(scorerSource.includes("acc_llms_txt"));
  assert.ok(scorerSource.includes("acc_ucp_feed"));
  assert.ok(scorerSource.includes("rep_json_ld"));
  assert.ok(scorerSource.includes("rep_return_policy"));
  assert.ok(scorerSource.includes("prf_faq_schema"));

  const pipelineSource = fs.readFileSync(
    path.join(PROJECT_ROOT, "src/lib/agents/pipeline.ts"),
    "utf8"
  );
  assert.ok(pipelineSource.includes("Agent 1: Catalog GEO Auditor"));
  assert.ok(pipelineSource.includes("Agent 2: Gemini Spec & Entity Extractor"));
  assert.ok(pipelineSource.includes("Agent 3: Schema & CMS Metafield Architect"));
  assert.ok(pipelineSource.includes("Agent 4: /llms.txt & UCP Protocol Compiler"));
  assert.ok(pipelineSource.includes("Agent 5: AI Buyer Prompt Simulator"));
});

test("5. Standalone Model Context Protocol (MCP) Server Responds to JSON-RPC 2.0", () => {
  const input =
    JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) +
    "\n" +
    JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }) +
    "\n";

  const proc = spawnSync("node", ["mcp-server/index.mjs"], {
    cwd: PROJECT_ROOT,
    input,
    encoding: "utf8",
  });

  assert.equal(proc.status, 0);
  const lines = proc.stdout.trim().split("\n");
  assert.equal(lines.length, 2);

  const initRes = JSON.parse(lines[0]);
  assert.equal(initRes.jsonrpc, "2.0");
  assert.equal(initRes.id, 1);
  assert.equal(initRes.result.serverInfo.name, "citeshop-ai-mcp-stdio");

  const listRes = JSON.parse(lines[1]);
  assert.equal(listRes.id, 2);
  assert.ok(Array.isArray(listRes.result.tools));
  assert.ok(listRes.result.tools.length >= 3);
});
