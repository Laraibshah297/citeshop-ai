import { getDbState, recalculateStoreMetrics, saveDbState } from "@/lib/db/store";
import { evaluateProductGeoScore } from "@/lib/engine/geo-scorer";
import {
  compileStoreAgenticFeeds,
  runFiveAgentOptimizationPipeline,
} from "@/lib/agents/pipeline";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

export const MCP_TOOLS_CATALOG = [
  {
    name: "list_stores",
    description:
      "List all connected Shopify and WooCommerce stores along with their current GEO Readiness Score (0-100), policy SLAs, and /llms.txt status.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_store_catalog",
    description:
      "Search products across connected Shopify and WooCommerce stores by keyword, platform, or maximum GEO score threshold to find products needing AI optimization.",
    inputSchema: {
      type: "object",
      properties: {
        storeId: { type: "string", description: "Optional store ID filter" },
        query: { type: "string", description: "Optional product keyword search" },
        maxGeoScore: {
          type: "number",
          description: "Optional filter for products scoring at or below this GEO score",
        },
      },
    },
  },
  {
    name: "audit_product_geo",
    description:
      "Run the 3-Layer, 12-Point GEO Readiness Audit on a specific product ID and return its 0-100 score, grade, critical gaps, and AI citation probability.",
    inputSchema: {
      type: "object",
      properties: {
        productId: { type: "string", description: "Product ID (e.g. prod_ag_01)" },
      },
      required: ["productId"],
    },
  },
  {
    name: "optimize_product_schema",
    description:
      "Execute the 5-Agent Gemini GEO Optimization Pipeline on a product to extract specs, generate Schema.org JSON-LD, Shopify GraphQL metafields, WooCommerce REST payloads, and simulate AI buyer prompts.",
    inputSchema: {
      type: "object",
      properties: {
        productId: { type: "string", description: "Product ID to optimize (e.g. prod_ag_01)" },
      },
      required: ["productId"],
    },
  },
  {
    name: "get_agentic_feeds",
    description:
      "Compile and retrieve the machine-readable /llms.txt catalog index and /.well-known/ucp.json Universal Commerce Protocol manifest for a store.",
    inputSchema: {
      type: "object",
      properties: {
        storeId: { type: "string", description: "Store ID (e.g. store_shopify_01)" },
      },
      required: ["storeId"],
    },
  },
];

export async function handleMcpJsonRpcRequest(
  req: JsonRpcRequest
): Promise<JsonRpcResponse> {
  const id = req.id ?? null;

  if (req.jsonrpc !== "2.0" || !req.method) {
    return {
      jsonrpc: "2.0",
      id,
      error: {
        code: -32600,
        message: "Invalid JSON-RPC 2.0 Request",
      },
    };
  }

  try {
    if (req.method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: "citeshop-ai-mcp-server",
            version: "1.0.0",
          },
        },
      };
    }

    if (req.method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: MCP_TOOLS_CATALOG,
        },
      };
    }

    if (req.method === "tools/call") {
      const toolName = req.params?.name as string;
      const args = (req.params?.arguments || {}) as Record<string, unknown>;
      const db = getDbState();

      if (toolName === "list_stores") {
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  db.stores.map((s) => ({
                    id: s.id,
                    name: s.name,
                    domain: s.domain,
                    platform: s.platform,
                    avgGeoScore: s.avgGeoScore,
                    hasLlmsTxt: s.hasLlmsTxt,
                    hasUcpManifest: s.hasUcpManifest,
                    productCount: db.products.filter((p) => p.storeId === s.id).length,
                  })),
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      if (toolName === "search_store_catalog") {
        const storeId = args.storeId as string | undefined;
        const query = ((args.query as string) || "").toLowerCase();
        const maxGeoScore =
          typeof args.maxGeoScore === "number" ? args.maxGeoScore : 100;

        const matches = db.products.filter((p) => {
          if (storeId && p.storeId !== storeId) return false;
          if (p.geoScoreCurrent > maxGeoScore) return false;
          if (
            query &&
            !p.title.toLowerCase().includes(query) &&
            !p.category.toLowerCase().includes(query) &&
            !p.description.toLowerCase().includes(query)
          ) {
            return false;
          }
          return true;
        });

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  matches.map((p) => ({
                    id: p.id,
                    storeId: p.storeId,
                    title: p.title,
                    sku: p.sku,
                    price: p.price,
                    geoScoreBefore: p.geoScoreBefore,
                    geoScoreCurrent: p.geoScoreCurrent,
                    status: p.status,
                  })),
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      if (toolName === "audit_product_geo") {
        const productId = (args.productId as string) || db.products[0]?.id;
        const product = db.products.find((p) => p.id === productId);
        if (!product) {
          return {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Product not found: ${productId}` },
          };
        }
        const store = db.stores.find((s) => s.id === product.storeId);
        const audit = evaluateProductGeoScore(product, store);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    productId: product.id,
                    title: product.title,
                    audit,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      if (toolName === "optimize_product_schema") {
        const productId = (args.productId as string) || db.products[0]?.id;
        const productIndex = db.products.findIndex((p) => p.id === productId);
        if (productIndex === -1) {
          return {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Product not found: ${productId}` },
          };
        }
        const product = db.products[productIndex];
        const store = db.stores.find((s) => s.id === product.storeId) || db.stores[0];
        const storeProducts = db.products.filter((p) => p.storeId === store.id);

        const { updatedProduct, bundle } = await runFiveAgentOptimizationPipeline(
          product,
          store,
          storeProducts
        );

        db.products[productIndex] = updatedProduct;
        db.optimizations.unshift(bundle);
        saveDbState(db);
        recalculateStoreMetrics(store.id);

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    status: "optimized",
                    productId: updatedProduct.id,
                    title: updatedProduct.title,
                    scoreBefore: bundle.scoreBefore,
                    scoreAfter: bundle.scoreAfter,
                    extractedSpecs: bundle.extractedSpecs,
                    jsonLdSchema: bundle.jsonLdSchema,
                    promptSimulations: bundle.promptSimulations,
                  },
                  null,
                  2
                ),
              },
            ],
          },
        };
      }

      if (toolName === "get_agentic_feeds") {
        const storeId = (args.storeId as string) || db.stores[0]?.id;
        const store = db.stores.find((s) => s.id === storeId);
        if (!store) {
          return {
            jsonrpc: "2.0",
            id,
            error: { code: -32602, message: `Store not found: ${storeId}` },
          };
        }
        const storeProducts = db.products.filter((p) => p.storeId === store.id);
        const feeds = compileStoreAgenticFeeds(store, storeProducts);
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(feeds, null, 2),
              },
            ],
          },
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        error: {
          code: -32601,
          message: `Unknown MCP tool: ${toolName}`,
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: {
        code: -32601,
        message: `Method not found: ${req.method}`,
      },
    };
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      error: {
        code: -32603,
        message: err instanceof Error ? err.message : "Internal MCP Server Error",
      },
    };
  }
}
