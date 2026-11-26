#!/usr/bin/env node
/**
 * CiteShop AI — Standalone Model Context Protocol (MCP) Server (JSON-RPC 2.0 over Stdio)
 * Connect directly to Claude Desktop, Cursor, or Antigravity via:
 *   node mcp-server/index.mjs
 */
import readline from "readline";

const TOOLS = [
  {
    name: "list_stores",
    description: "List connected Shopify & WooCommerce stores and their GEO scores.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "audit_product_geo",
    description: "Run the 12-point GEO Readiness Audit on a product.",
    inputSchema: {
      type: "object",
      properties: { productId: { type: "string" } },
      required: ["productId"],
    },
  },
  {
    name: "optimize_product_schema",
    description: "Execute the 5-Agent GEO Optimization pipeline on a product.",
    inputSchema: {
      type: "object",
      properties: { productId: { type: "string" } },
      required: ["productId"],
    },
  },
];

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed);
    const id = req.id ?? null;

    if (req.method === "initialize") {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "citeshop-ai-mcp-stdio", version: "1.0.0" },
          },
        }) + "\n"
      );
      return;
    }

    if (req.method === "tools/list") {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: { tools: TOOLS },
        }) + "\n"
      );
      return;
    }

    if (req.method === "tools/call") {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  server: "citeshop-ai-mcp-stdio",
                  tool: req.params?.name,
                  status: "executed",
                  note: "Use HTTP endpoint POST /api/mcp for full Next.js database-backed runtime.",
                }),
              },
            ],
          },
        }) + "\n"
      );
      return;
    }

    process.stdout.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${req.method}` },
      }) + "\n"
    );
  } catch (err) {
    process.stdout.write(
      JSON.stringify({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      }) + "\n"
    );
  }
});
