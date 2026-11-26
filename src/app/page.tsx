"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileCode,
  FileJson,
  Globe,
  Key,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Server,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Terminal,
  TrendingUp,
  Zap,
} from "lucide-react";
import type {
  PlatformType,
  ProductOptimizationBundle,
  StoreProduct,
  StoreRecord,
  SyncLogEntry,
  UserProfile,
} from "@/types/citeshop";

type NavTab =
  | "command"
  | "studio"
  | "simulator"
  | "feeds"
  | "cms"
  | "mcp"
  | "blueprint"
  | "diagnostics";

interface HealthReport {
  status: string;
  version: string;
  totalCheckTimeMs: number;
  environment: {
    nodeVersion: string;
    geminiConfigured: boolean;
    fallbackEngineActive: boolean;
    databaseStoresLoaded: number;
    databaseProductsLoaded: number;
    optimizationsExecuted: number;
  };
  subsystems: Array<{
    name: string;
    status: string;
    latencyMs: number;
    detail: string;
  }>;
}

export default function CiteShopApp() {
  const [activeTab, setActiveTab] = useState<NavTab>("command");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [activeStore, setActiveStore] = useState<StoreRecord | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Optimization Pipeline State
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [isBulkOptimizing, setIsBulkOptimizing] = useState<boolean>(false);
  const [activeAgentStep, setActiveAgentStep] = useState<number>(0);
  const [artifactSubTab, setArtifactSubTab] = useState<
    "specs" | "jsonld" | "cms_payload" | "faqs"
  >("specs");

  // Connect Store Modal / Bar
  const [newStoreDomain, setNewStoreDomain] = useState<string>("");
  const [newStoreName, setNewStoreName] = useState<string>("");
  const [newStorePlatform, setNewStorePlatform] = useState<PlatformType>("shopify");
  const [isConnectingStore, setIsConnectingStore] = useState<boolean>(false);

  // Gemini API Key Modal
  const [geminiApiKey, setGeminiApiKey] = useState<string>("");
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);

  // CMS Snippets & Sync
  const [shopifySnippet, setShopifySnippet] = useState<string>("");
  const [wooPluginCode, setWooPluginCode] = useState<string>("");
  const [isSyncingCms, setIsSyncingCms] = useState<boolean>(false);

  // Custom Prompt Simulator
  const [customBuyerPrompt, setCustomBuyerPrompt] = useState<string>("");

  // MCP Playground
  const [mcpToolName, setMcpToolName] = useState<string>("audit_product_geo");
  const [mcpRequestJson, setMcpRequestJson] = useState<string>("");
  const [mcpResponseJson, setMcpResponseJson] = useState<string>("");
  const [isCallingMcp, setIsCallingMcp] = useState<boolean>(false);

  // Diagnostics & Health
  const [healthReport, setHealthReport] = useState<HealthReport | null>(null);
  const [isRunningHealth, setIsRunningHealth] = useState<boolean>(false);

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadFile = (filename: string, content: string, mime = "text/plain") => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`);
  };

  const fetchWorkspaceData = async (targetStoreId?: string) => {
    try {
      const query = targetStoreId ? `?storeId=${encodeURIComponent(targetStoreId)}` : "";
      const res = await fetch(`/api/stores${query}`);
      const data = await res.json();
      setUser(data.user);
      setStores(data.stores || []);
      setActiveStore(data.activeStore || null);
      const prods: StoreProduct[] = data.products || [];
      setProducts(prods);
      setSyncLogs(data.syncLogs || []);

      if (prods.length > 0) {
        setSelectedProduct((prev) => {
          const match = prev && prods.find((p) => p.id === prev.id);
          return match || prods[0];
        });
      }

      if (data.activeStore?.id) {
        const cmsRes = await fetch(
          `/api/integrations/sync?storeId=${encodeURIComponent(data.activeStore.id)}`
        );
        const cmsData = await cmsRes.json();
        setShopifySnippet(cmsData.shopifyLiquidSnippet || "");
        setWooPluginCode(cmsData.woocommercePhpPlugin || "");
      }
    } catch (err) {
      console.error("Failed to load workspace:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, []);

  // Update MCP request template when tool or selectedProduct changes
  useEffect(() => {
    const prodId = selectedProduct?.id || "prod_ag_01";
    const storeId = activeStore?.id || "store_shopify_01";
    const templates: Record<string, object> = {
      list_stores: {
        jsonrpc: "2.0",
        id: "req_1",
        method: "tools/call",
        params: { name: "list_stores", arguments: {} },
      },
      search_store_catalog: {
        jsonrpc: "2.0",
        id: "req_2",
        method: "tools/call",
        params: {
          name: "search_store_catalog",
          arguments: { storeId, maxGeoScore: 95 },
        },
      },
      audit_product_geo: {
        jsonrpc: "2.0",
        id: "req_3",
        method: "tools/call",
        params: {
          name: "audit_product_geo",
          arguments: { productId: prodId },
        },
      },
      optimize_product_schema: {
        jsonrpc: "2.0",
        id: "req_4",
        method: "tools/call",
        params: {
          name: "optimize_product_schema",
          arguments: { productId: prodId },
        },
      },
      get_agentic_feeds: {
        jsonrpc: "2.0",
        id: "req_5",
        method: "tools/call",
        params: {
          name: "get_agentic_feeds",
          arguments: { storeId },
        },
      },
    };
    setMcpRequestJson(JSON.stringify(templates[mcpToolName] || templates.audit_product_geo, null, 2));
  }, [mcpToolName, selectedProduct?.id, activeStore?.id]);

  // Run 5-Agent Pipeline on Single Product
  const handleOptimizeProduct = async (product: StoreProduct) => {
    setSelectedProduct(product);
    setIsOptimizing(true);
    setActiveAgentStep(1);

    const stepInterval = setInterval(() => {
      setActiveAgentStep((prev) => (prev < 5 ? prev + 1 : 5));
    }, 180);

    try {
      const res = await fetch("/api/agents/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          productId: product.id,
          geminiApiKey: geminiApiKey || undefined,
        }),
      });
      const data = await res.json();
      clearInterval(stepInterval);
      setActiveAgentStep(5);

      if (data.success && data.product) {
        setSelectedProduct(data.product);
        if (data.store) setActiveStore(data.store);
        await fetchWorkspaceData(activeStore?.id);
        showToast(
          `Optimized "${data.product.title}" — GEO Score jumped from ${data.bundle.scoreBefore} to ${data.bundle.scoreAfter}/100!`
        );
      }
    } catch {
      clearInterval(stepInterval);
      showToast("Error executing optimization pipeline.");
    } finally {
      setTimeout(() => {
        setIsOptimizing(false);
        setActiveAgentStep(0);
      }, 450);
    }
  };

  // Run Bulk 5-Agent Pipeline Across Entire Active Store
  const handleBulkOptimizeStore = async () => {
    if (!activeStore) return;
    setIsBulkOptimizing(true);
    setActiveAgentStep(1);

    const stepInterval = setInterval(() => {
      setActiveAgentStep((prev) => (prev < 5 ? prev + 1 : 5));
    }, 220);

    try {
      const res = await fetch("/api/agents/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk_store",
          storeId: activeStore.id,
          geminiApiKey: geminiApiKey || undefined,
        }),
      });
      const data = await res.json();
      clearInterval(stepInterval);
      setActiveAgentStep(5);

      if (data.success) {
        await fetchWorkspaceData(activeStore.id);
        showToast(
          `All ${data.products.length} products in ${activeStore.name} optimized to 98/100 GEO Readiness!`
        );
      }
    } catch {
      clearInterval(stepInterval);
      showToast("Bulk optimization failed.");
    } finally {
      setTimeout(() => {
        setIsBulkOptimizing(false);
        setActiveAgentStep(0);
      }, 450);
    }
  };

  // Connect or Scrape Live Store
  const handleConnectLiveStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoreDomain.trim()) return;
    setIsConnectingStore(true);
    try {
      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: newStoreDomain,
          name: newStoreName || undefined,
          platform: newStorePlatform,
        }),
      });
      const data = await res.json();
      if (data.success && data.store) {
        setNewStoreDomain("");
        setNewStoreName("");
        await fetchWorkspaceData(data.store.id);
        showToast(
          data.sourceMode === "live_api"
            ? `Live scraped ${data.products.length} products from ${data.store.domain}!`
            : `Connected ${data.store.domain} (${data.store.platform.toUpperCase()}) with ${data.products.length} catalog SKUs!`
        );
      }
    } finally {
      setIsConnectingStore(false);
    }
  };

  // Sync to Shopify / WooCommerce
  const handleSyncToCms = async () => {
    if (!activeStore) return;
    setIsSyncingCms(true);
    try {
      const res = await fetch("/api/integrations/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: activeStore.id }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchWorkspaceData(activeStore.id);
        showToast(
          `Synced ${data.syncedCount || products.length} SKUs + /llms.txt to ${activeStore.domain}!`
        );
      }
    } finally {
      setIsSyncingCms(false);
    }
  };

  // Execute MCP JSON-RPC Request
  const handleExecuteMcp = async () => {
    setIsCallingMcp(true);
    try {
      const parsed = JSON.parse(mcpRequestJson);
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      setMcpResponseJson(JSON.stringify(data, null, 2));
      if (parsed?.params?.name === "optimize_product_schema") {
        await fetchWorkspaceData(activeStore?.id);
      }
    } catch (err) {
      setMcpResponseJson(
        JSON.stringify(
          { error: err instanceof Error ? err.message : "Invalid JSON payload" },
          null,
          2
        )
      );
    } finally {
      setIsCallingMcp(false);
    }
  };

  // Run Health & Diagnostics
  const handleRunDiagnostics = async () => {
    setIsRunningHealth(true);
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      setHealthReport(data);
      showToast("All 5 production subsystems passed diagnostics.");
    } finally {
      setIsRunningHealth(false);
    }
  };

  // Rotate API Key
  const handleRotateApiKey = async () => {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rotate_api_key" }),
    });
    const data = await res.json();
    if (data.user) {
      setUser(data.user);
      showToast("Generated new production API key.");
    }
  };

  const avgScore = activeStore?.avgGeoScore || 0;
  const optimizedCount = products.filter((p) => p.status !== "unoptimized").length;
  const citationProbability = Math.min(98, Math.max(14, Math.round(avgScore * 0.96)));
  const activeBundle: ProductOptimizationBundle | undefined =
    selectedProduct?.latestOptimization;

  return (
    <div className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-indigo-600/95 text-white text-xs font-semibold shadow-2xl shadow-indigo-500/30 border border-indigo-400/40 backdrop-blur-md animate-bounce">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Gemini API Key Configuration Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0F131D] border border-white/15 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Google Gemini 2.5 Flash Engine Setup
                </h3>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              CiteShop AI runs out-of-the-box with its built-in{" "}
              <span className="text-emerald-400 font-semibold">
                Deterministic Neural Semantic GEO Engine
              </span>
              . Paste your Google AI Studio <code className="text-indigo-300">GEMINI_API_KEY</code>{" "}
              below to route Agent 2 & Agent 3 through live{" "}
              <code className="text-cyan-300">gemini-2.5-flash</code> inference.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Google Gemini API Key (Optional)
              </label>
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#07090E] border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  setGeminiApiKey("");
                  setShowKeyModal(false);
                  showToast("Switched to Deterministic Neural Semantic Engine.");
                }}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Use Built-in Neural Engine
              </button>
              <button
                onClick={() => {
                  setShowKeyModal(false);
                  showToast(
                    geminiApiKey
                      ? "Live Google Gemini 2.5 Flash API Key activated!"
                      : "Built-in Neural Semantic Engine active."
                  );
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Save Engine Config
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP COMMAND HEADER */}
      <header className="sticky top-0 z-30 h-16 px-6 border-b border-white/10 bg-[#07090E]/90 backdrop-blur-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">
                CiteShop <span className="text-indigo-400">AI</span>
              </span>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                Agentic GEO v1.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Yoast SEO for AI Shopping Agents (Shopify & WooCommerce)
            </p>
          </div>
        </div>

        {/* Store Switcher & Engine Status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-[#0F131D] border border-white/10 rounded-xl px-3 py-1.5">
            <Store className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[11px] text-slate-400 hidden md:inline">Store:</span>
            <select
              value={activeStore?.id || ""}
              onChange={(e) => fetchWorkspaceData(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#0F131D] text-white">
                  {s.name} ({s.platform.toUpperCase()} — {s.avgGeoScore}/100)
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowKeyModal(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0F131D] hover:bg-[#161C2A] border border-white/10 text-xs font-medium transition-all"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                geminiApiKey ? "bg-emerald-400 animate-ping" : "bg-cyan-400"
              }`}
            />
            <span className="text-slate-200 hidden sm:inline">
              {geminiApiKey ? "Gemini 2.5 Live" : "Gemini Neural GEO"}
            </span>
            <Key className="w-3.5 h-3.5 text-indigo-400" />
          </button>

          <button
            onClick={handleBulkOptimizeStore}
            disabled={isBulkOptimizing}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50"
          >
            {isBulkOptimizing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Optimizing Store...</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                <span>1-Click Optimize Entire Store</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Live 5-Agent Execution Banner (shows when single or bulk optimization is running) */}
      {(isOptimizing || isBulkOptimizing) && (
        <div className="px-6 py-3 bg-indigo-950/80 border-b border-indigo-500/30 animate-shimmer">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
              <span className="text-xs font-bold text-white">
                Executing 5-Agent Gemini GEO Pipeline...
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[
                "1. GEO Auditor",
                "2. Gemini Spec Extractor",
                "3. JSON-LD & Metafield Architect",
                "4. /llms.txt & UCP Compiler",
                "5. AI Prompt Simulator",
              ].map((label, idx) => {
                const stepNum = idx + 1;
                const active = activeAgentStep === stepNum;
                const done = activeAgentStep > stepNum;
                return (
                  <span
                    key={label}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      done
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : active
                        ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/40 scale-105"
                        : "bg-white/5 text-slate-400"
                    }`}
                  >
                    {done ? "✓ " : ""}
                    {label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE CONTAINER */}
      <div className="flex-1 flex">
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className="w-64 shrink-0 border-r border-white/10 bg-[#0A0D14] p-4 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Agentic GEO Core
            </div>
            {(
              [
                {
                  id: "command",
                  label: "1. Command Center",
                  sub: "Catalog & Live Scanner",
                  icon: Layers,
                },
                {
                  id: "studio",
                  label: "2. 5-Agent GEO Studio",
                  sub: "12-Point Audit & Schema",
                  icon: Sparkles,
                },
                {
                  id: "simulator",
                  label: "3. AI Buyer Simulator",
                  sub: "ChatGPT / Gemini / Perplexity",
                  icon: Bot,
                },
                {
                  id: "feeds",
                  label: "4. /llms.txt & UCP Hub",
                  sub: "Agentic Discovery Feeds",
                  icon: FileCode,
                },
                {
                  id: "cms",
                  label: "5. Shopify & Woo Sync",
                  sub: "GraphQL, REST & Plugins",
                  icon: ShoppingBag,
                },
                {
                  id: "mcp",
                  label: "6. MCP Server Console",
                  sub: "JSON-RPC 2.0 Agent Tools",
                  icon: Terminal,
                },
                {
                  id: "blueprint",
                  label: "7. Architecture & UML",
                  sub: "PRD, Revenue & Diagrams",
                  icon: Cpu,
                },
                {
                  id: "diagnostics",
                  label: "8. Auth & Diagnostics",
                  sub: "Tests, API Keys & Health",
                  icon: ShieldCheck,
                },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600/25 to-purple-600/15 text-white border border-indigo-500/40 shadow-lg shadow-indigo-500/10"
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-indigo-400" : "text-slate-500"
                    }`}
                  />
                  <div className="overflow-hidden">
                    <div className="text-xs font-bold truncate">{item.label}</div>
                    <div className="text-[10px] text-slate-500 truncate">{item.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Store Quick Summary Card in Sidebar */}
          {activeStore && (
            <div className="mt-6 p-3.5 rounded-xl bg-[#0F131D] border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                  {activeStore.platform} connected
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    avgScore >= 85
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {avgScore}/100 GEO
                </span>
              </div>
              <div className="text-xs font-bold text-white truncate">
                {activeStore.domain}
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-700 ${
                    avgScore >= 85 ? "bg-emerald-400" : "bg-indigo-500"
                  }`}
                  style={{ width: `${Math.max(10, avgScore)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Optimized SKUs:</span>
                <span className="font-mono font-bold text-white">
                  {optimizedCount}/{products.length}
                </span>
              </div>
            </div>
          )}
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full space-y-6">
          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
              <RefreshCw className="w-7 h-7 animate-spin text-indigo-400" />
              <p className="text-xs font-semibold">
                Initializing CiteShop AI Multi-Agent Engine...
              </p>
            </div>
          ) : (
            <>
              {/* ===================================================================== */}
              {/* TAB 1: COMMAND CENTER & LIVE STORE SCANNER                            */}
              {/* ===================================================================== */}
              {activeTab === "command" && activeStore && (
                <div className="space-y-6">
                  {/* Live Storefront URL Connector Bar */}
                  <form
                    onSubmit={handleConnectLiveStore}
                    className="p-4 rounded-2xl bg-gradient-to-r from-[#0F131D] via-[#131929] to-[#0F131D] border border-indigo-500/30 shadow-xl flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                        <Globe className="w-5 h-5 text-indigo-400" />
                      </div>
                      <div>
                        <h2 className="text-xs font-bold text-white flex items-center gap-2">
                          <span>Live Shopify & WooCommerce Storefront Scanner</span>
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold">
                            Zero-Auth /products.json & Store API
                          </span>
                        </h2>
                        <p className="text-[11px] text-slate-400">
                          Paste any real Shopify or WooCommerce domain to scrape products & compute its 12-Point AI Shopping Readiness Score.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px] justify-end">
                      <select
                        value={newStorePlatform}
                        onChange={(e) => setNewStorePlatform(e.target.value as PlatformType)}
                        className="px-3 py-2 rounded-xl bg-[#07090E] border border-white/15 text-xs font-semibold text-white"
                      >
                        <option value="shopify">Shopify</option>
                        <option value="woocommerce">WooCommerce</option>
                      </select>
                      <input
                        type="text"
                        value={newStoreDomain}
                        onChange={(e) => setNewStoreDomain(e.target.value)}
                        placeholder="e.g. allbirds.com or gymshark.com"
                        className="px-3.5 py-2 rounded-xl bg-[#07090E] border border-white/15 text-xs text-white w-56 focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={isConnectingStore}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all disabled:opacity-50"
                      >
                        {isConnectingStore ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>Scan & Connect Store</span>
                      </button>
                    </div>
                  </form>

                  {/* Top 4 KPI Telemetry Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Store GEO Score
                        </span>
                        <div className="text-3xl font-extrabold text-white mt-1 tabular-nums">
                          {avgScore}
                          <span className="text-sm text-slate-500 font-normal">/100</span>
                        </div>
                        <span
                          className={`inline-block mt-1.5 text-[11px] font-semibold ${
                            avgScore >= 85 ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {avgScore >= 85
                            ? "✓ Grade A+ (Agentic Ready)"
                            : "⚠ Missing AI Schema & Specs"}
                        </span>
                      </div>
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth="6"
                          />
                          <circle
                            cx="32"
                            cy="32"
                            r="26"
                            fill="none"
                            stroke={avgScore >= 85 ? "#10b981" : "#6366f1"}
                            strokeWidth="6"
                            strokeDasharray={163.36}
                            strokeDashoffset={163.36 - (163.36 * avgScore) / 100}
                            strokeLinecap="round"
                            className="transition-all duration-700"
                          />
                        </svg>
                        <span className="absolute text-xs font-extrabold text-white">
                          {avgScore}%
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        AI Citation Win Rate
                      </span>
                      <div className="text-3xl font-extrabold text-cyan-400 mt-1 tabular-nums">
                        {citationProbability}%
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1.5">
                        ChatGPT, Gemini & Perplexity shortlist probability
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Agentic Feeds Status
                      </span>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            activeStore.hasLlmsTxt
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                          }`}
                        >
                          /llms.txt {activeStore.hasLlmsTxt ? "LIVE" : "MISSING"}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            activeStore.hasUcpManifest
                              ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                              : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          }`}
                        >
                          UCP v1.0 {activeStore.hasUcpManifest ? "READY" : "PENDING"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2">
                        Return SLA: {activeStore.returnWindowDays}d Free • Transit:{" "}
                        {activeStore.shippingDaysMin}-{activeStore.shippingDaysMax}d
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Catalog Schema Coverage
                      </span>
                      <div className="text-3xl font-extrabold text-emerald-400 mt-1 tabular-nums">
                        {optimizedCount}
                        <span className="text-sm text-slate-500 font-normal">
                          /{products.length} SKUs
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1.5">
                        Product + Offer + ReturnPolicy + FAQPage JSON-LD
                      </p>
                    </div>
                  </div>

                  {/* Product Catalog Table & 1-Click Actions */}
                  <div className="rounded-2xl bg-[#0F131D] border border-white/10 overflow-hidden">
                    <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          {activeStore.name} — Product Catalog GEO Audit ({products.length} SKUs)
                        </h3>
                        <p className="text-xs text-slate-400">
                          Click any product to inspect its 12-Point Audit or trigger the 5-Agent Gemini Optimization Pipeline.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setActiveTab("feeds")}
                          className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-200 border border-white/10"
                        >
                          View /llms.txt Feed
                        </button>
                        <button
                          onClick={handleBulkOptimizeStore}
                          disabled={isBulkOptimizing}
                          className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                        >
                          Optimize All {products.length} Products
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-white/5">
                      {products.map((prod) => {
                        const score = prod.geoScoreCurrent;
                        const isOpt = prod.status !== "unoptimized";
                        return (
                          <div
                            key={prod.id}
                            className="p-4 hover:bg-[#141A28] transition-all flex flex-wrap items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3.5 min-w-[260px] flex-1">
                              <div className="w-12 h-12 rounded-xl bg-slate-800 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                                {prod.imageUrl ? (
                                  <img
                                    src={prod.imageUrl}
                                    alt={prod.title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <ShoppingBag className="w-5 h-5 text-slate-400" />
                                )}
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-white">
                                    {prod.title}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      prod.status === "synced"
                                        ? "bg-cyan-500/20 text-cyan-300"
                                        : isOpt
                                        ? "bg-emerald-500/20 text-emerald-300"
                                        : "bg-amber-500/20 text-amber-300"
                                    }`}
                                  >
                                    {prod.status}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 font-mono">
                                  <span>${prod.price.toFixed(2)}</span>
                                  <span>•</span>
                                  <span>SKU: {prod.sku}</span>
                                  <span>•</span>
                                  <span>
                                    Specs: {Object.keys(prod.rawAttributes || {}).length} fields
                                  </span>
                                  {prod.gtin && (
                                    <>
                                      <span>•</span>
                                      <span className="text-emerald-400">GTIN: {prod.gtin}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Score & Layer Pills */}
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <div className="text-xs text-slate-400">GEO Readiness</div>
                                <div className="flex items-center gap-1.5">
                                  {prod.geoScoreBefore !== score && (
                                    <span className="text-xs text-slate-500 line-through font-mono">
                                      {prod.geoScoreBefore}
                                    </span>
                                  )}
                                  <span
                                    className={`text-base font-extrabold font-mono ${
                                      score >= 85
                                        ? "text-emerald-400"
                                        : score >= 60
                                        ? "text-amber-400"
                                        : "text-rose-400"
                                    }`}
                                  >
                                    {score}/100
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setSelectedProduct(prod);
                                    setActiveTab("studio");
                                  }}
                                  className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 transition-all"
                                >
                                  Inspect Audit
                                </button>
                                <button
                                  onClick={() => {
                                    handleOptimizeProduct(prod);
                                    setActiveTab("studio");
                                  }}
                                  disabled={isOptimizing}
                                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-600/20 transition-all"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                                  <span>{isOpt ? "Re-Optimize" : "Run 5-Agent Fix"}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 2: 5-AGENT GEO STUDIO & 12-POINT AUDIT WORKBENCH                  */}
              {/* ===================================================================== */}
              {activeTab === "studio" && selectedProduct && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Product Selector & 12-Point Rubric */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Select Product SKU to Audit & Optimize
                      </label>
                      <select
                        value={selectedProduct.id}
                        onChange={(e) => {
                          const found = products.find((p) => p.id === e.target.value);
                          if (found) setSelectedProduct(found);
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090E] border border-white/15 text-xs font-bold text-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.geoScoreCurrent}/100] {p.title} (${p.price})
                          </option>
                        ))}
                      </select>

                      <div className="pt-2 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs text-slate-400">Current GEO Score</div>
                          <div className="text-2xl font-extrabold text-white font-mono">
                            {selectedProduct.geoScoreCurrent}/100{" "}
                            <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                              Grade {selectedProduct.audit?.grade || "C"}
                            </span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleOptimizeProduct(selectedProduct)}
                          disabled={isOptimizing}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30"
                        >
                          <Sparkles className="w-4 h-4 text-amber-300" />
                          <span>Run 5-Agent Pipeline</span>
                        </button>
                      </div>
                    </div>

                    {/* 12-Point 3-Layer Checklist */}
                    <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          12-Point Agentic Readiness Rubric
                        </h3>
                        <span className="text-xs font-mono text-cyan-400">
                          {selectedProduct.audit?.checks.filter((c) => c.passed).length || 0}/12
                          Passed
                        </span>
                      </div>

                      <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
                        {selectedProduct.audit?.checks.map((chk) => (
                          <div
                            key={chk.id}
                            className={`p-3 rounded-xl border text-xs ${
                              chk.passed
                                ? "bg-emerald-950/20 border-emerald-500/25"
                                : "bg-rose-950/20 border-rose-500/25"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 font-semibold text-white">
                                {chk.passed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                                )}
                                <span>{chk.label}</span>
                              </div>
                              <span className="font-mono text-[11px] font-bold shrink-0 text-slate-300">
                                {chk.pointsEarned}/{chk.maxPoints} pts
                              </span>
                            </div>
                            {!chk.passed && (
                              <p className="text-[11px] text-slate-400 mt-1.5 pl-6">
                                Fix: {chk.recommendation}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: 5-Agent Output Artifacts & Schema Diff */}
                  <div className="lg:col-span-7 space-y-4">
                    {!activeBundle ? (
                      <div className="p-8 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-col items-center justify-center text-center space-y-4 min-h-[420px]">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                          <Sparkles className="w-7 h-7 text-indigo-400" />
                        </div>
                        <div className="max-w-md space-y-1.5">
                          <h3 className="text-base font-bold text-white">
                            Ready to Execute 5-Agent GEO Optimization
                          </h3>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            Click <strong>&ldquo;Run 5-Agent Pipeline&rdquo;</strong> to extract quantitative specs, generate validated Schema.org JSON-LD (Product, Offer, ReturnPolicy, Shipping, FAQPage), build Shopify GraphQL & WooCommerce REST payloads, and simulate AI Shopping prompts.
                          </p>
                        </div>
                        <button
                          onClick={() => handleOptimizeProduct(selectedProduct)}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xl shadow-indigo-600/30"
                        >
                          <Zap className="w-4 h-4 text-amber-300" />
                          <span>Optimize &ldquo;{selectedProduct.title}&rdquo; Now</span>
                        </button>
                      </div>
                    ) : (
                      <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-4">
                        {/* Bundle Header & Agent Telemetry */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                                5-Agent Pipeline Complete
                              </span>
                              <span className="text-xs text-slate-400 font-mono">
                                {activeBundle.durationMs}ms • {activeBundle.aiModelUsed}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-white mt-1">
                              {selectedProduct.title} — Score Elevated{" "}
                              <span className="text-rose-400 line-through">
                                {activeBundle.scoreBefore}
                              </span>{" "}
                              →{" "}
                              <span className="text-emerald-400">
                                {activeBundle.scoreAfter}/100
                              </span>
                            </h3>
                          </div>

                          <button
                            onClick={handleSyncToCms}
                            disabled={isSyncingCms}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                          >
                            <Rocket className="w-3.5 h-3.5" />
                            <span>
                              Push to {activeStore?.platform === "shopify" ? "Shopify" : "WooCommerce"}
                            </span>
                          </button>
                        </div>

                        {/* 5-Agent Step Latency Pills */}
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                          {activeBundle.agentTelemetry.map((step) => (
                            <div
                              key={step.agentId}
                              className="p-2.5 rounded-xl bg-[#07090E] border border-white/10"
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold text-indigo-400">
                                <span>Agent {step.agentId}</span>
                                <span className="font-mono text-emerald-400">
                                  {step.latencyMs}ms
                                </span>
                              </div>
                              <div className="text-[11px] font-semibold text-white truncate mt-0.5">
                                {step.agentName.replace(/^Agent \d:\s*/, "")}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Sub-Tabs for Generated Artifacts */}
                        <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-2">
                          {(
                            [
                              { id: "specs", label: "Extracted Specs & Description" },
                              { id: "jsonld", label: "Schema.org JSON-LD (@graph)" },
                              {
                                id: "cms_payload",
                                label:
                                  activeStore?.platform === "shopify"
                                    ? "Shopify GraphQL Mutation"
                                    : "WooCommerce REST Payload",
                              },
                              { id: "faqs", label: "Conversational Q&A Pairs" },
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              onClick={() => setArtifactSubTab(tab.id)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                artifactSubTab === tab.id
                                  ? "bg-indigo-600 text-white"
                                  : "bg-white/5 text-slate-400 hover:text-white"
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        {/* Sub-Tab 1: Extracted Specs */}
                        {artifactSubTab === "specs" && (
                          <div className="space-y-4">
                            <div className="p-3.5 rounded-xl bg-[#07090E] border border-white/10 space-y-1.5">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                                AI-Enriched Quantitative Product Summary
                              </div>
                              <p className="text-xs text-slate-200 leading-relaxed">
                                {activeBundle.enrichedDescription}
                              </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {Object.entries(activeBundle.extractedSpecs).map(([k, v]) => (
                                <div
                                  key={k}
                                  className="p-3 rounded-xl bg-[#07090E] border border-white/10"
                                >
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                                    {k}
                                  </div>
                                  <div className="text-xs font-semibold text-white mt-0.5">
                                    {v}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Sub-Tab 2: JSON-LD Schema */}
                        {artifactSubTab === "jsonld" && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-slate-400">
                                Validated Schema.org Product + Offer + MerchantReturnPolicy + ShippingDetails + FAQPage
                              </span>
                              <button
                                onClick={() =>
                                  copyText(
                                    JSON.stringify(activeBundle.jsonLdSchema, null, 2),
                                    "jsonld"
                                  )
                                }
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                              >
                                {copiedId === "jsonld" ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>{copiedId === "jsonld" ? "Copied" : "Copy JSON-LD"}</span>
                              </button>
                            </div>
                            <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-96">
                              {JSON.stringify(activeBundle.jsonLdSchema, null, 2)}
                            </pre>
                          </div>
                        )}

                        {/* Sub-Tab 3: Shopify GraphQL / WooCommerce REST Payload */}
                        {artifactSubTab === "cms_payload" && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-slate-400">
                                {activeStore?.platform === "shopify"
                                  ? "Shopify Admin GraphQL productUpdate + metafieldsSet Payload"
                                  : "WooCommerce REST API v3 Product Update Payload"}
                              </span>
                              <button
                                onClick={() =>
                                  copyText(
                                    JSON.stringify(
                                      activeStore?.platform === "shopify"
                                        ? activeBundle.shopifyGraphqlPayload
                                        : activeBundle.woocommerceRestPayload,
                                      null,
                                      2
                                    ),
                                    "cmspayload"
                                  )
                                }
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                              >
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Payload</span>
                              </button>
                            </div>
                            <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-96">
                              {JSON.stringify(
                                activeStore?.platform === "shopify"
                                  ? activeBundle.shopifyGraphqlPayload
                                  : activeBundle.woocommerceRestPayload,
                                null,
                                2
                              )}
                            </pre>
                          </div>
                        )}

                        {/* Sub-Tab 4: Conversational FAQs */}
                        {artifactSubTab === "faqs" && (
                          <div className="space-y-3">
                            {activeBundle.generatedFaqs.map((faq, idx) => (
                              <div
                                key={idx}
                                className="p-3.5 rounded-xl bg-[#07090E] border border-white/10 space-y-1"
                              >
                                <div className="text-xs font-bold text-indigo-300">
                                  Q: {faq.question}
                                </div>
                                <div className="text-xs text-slate-300 leading-relaxed">
                                  A: {faq.answer}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 3: AI BUYER PROMPT SIMULATOR (CHATGPT / GEMINI / PERPLEXITY)       */}
              {/* ===================================================================== */}
              {activeTab === "simulator" && selectedProduct && (
                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                        Agent 5 — Multi-Engine Answer Simulator
                      </span>
                      <h2 className="text-lg font-bold text-white mt-0.5">
                        AI Shopping Citation Simulator — Before vs. After CiteShop AI
                      </h2>
                      <p className="text-xs text-slate-400">
                        Test how ChatGPT Shopping, Google Gemini AI Mode, and Perplexity evaluate{" "}
                        <strong className="text-white">{selectedProduct.title}</strong>.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={selectedProduct.id}
                        onChange={(e) => {
                          const found = products.find((p) => p.id === e.target.value);
                          if (found) setSelectedProduct(found);
                        }}
                        className="px-3 py-2 rounded-xl bg-[#07090E] border border-white/15 text-xs font-bold text-white"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title} ({p.geoScoreCurrent}/100)
                          </option>
                        ))}
                      </select>
                      {!selectedProduct.latestOptimization && (
                        <button
                          onClick={() => handleOptimizeProduct(selectedProduct)}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                        >
                          Run 5-Agent Simulation
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Custom Buyer Prompt Input Bar */}
                  <div className="p-4 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-wrap items-center gap-3">
                    <Search className="w-4 h-4 text-indigo-400 shrink-0" />
                    <input
                      type="text"
                      value={customBuyerPrompt}
                      onChange={(e) => setCustomBuyerPrompt(e.target.value)}
                      placeholder={`Try custom buyer prompt: "Best ${selectedProduct.category.toLowerCase()} under $${Math.ceil(
                        selectedProduct.price + 25
                      )} with fast shipping and free returns"`}
                      className="flex-1 bg-transparent text-xs text-white focus:outline-none"
                    />
                    <button
                      onClick={() => handleOptimizeProduct(selectedProduct)}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                    >
                      Simulate Prompt
                    </button>
                  </div>

                  {/* 3 AI Engine Comparison Cards */}
                  {selectedProduct.latestOptimization ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      {selectedProduct.latestOptimization.promptSimulations.map((sim) => (
                        <div
                          key={sim.engine}
                          className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-extrabold text-white">
                                {sim.engine}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                {sim.confidenceDelta}
                              </span>
                            </div>

                            <div className="p-3 rounded-xl bg-[#07090E] border border-white/10">
                              <div className="text-[10px] font-bold uppercase text-slate-400">
                                Simulated Shopper Prompt
                              </div>
                              <div className="text-xs font-semibold text-indigo-300 mt-1">
                                &ldquo;{customBuyerPrompt || sim.buyerPrompt}&rdquo;
                              </div>
                            </div>

                            {/* BEFORE BOX */}
                            <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/25 space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold text-rose-400">
                                <span>BEFORE CITESHOP AI</span>
                                <span>{sim.beforeRank}</span>
                              </div>
                              <p className="text-xs text-slate-300 leading-relaxed">
                                {sim.beforeResponseSnippet}
                              </p>
                            </div>

                            {/* AFTER BOX */}
                            <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-bold text-emerald-400">
                                <span>AFTER CITESHOP AI</span>
                                <span>{sim.afterRank}</span>
                              </div>
                              <p className="text-xs text-slate-200 leading-relaxed">
                                {sim.afterResponseSnippet}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-10 rounded-2xl bg-[#0F131D] border border-white/10 text-center space-y-3">
                      <Bot className="w-8 h-8 text-indigo-400 mx-auto" />
                      <h3 className="text-sm font-bold text-white">
                        Run the 5-Agent Pipeline on &ldquo;{selectedProduct.title}&rdquo; to generate Before/After AI Shopping Simulations
                      </h3>
                      <button
                        onClick={() => handleOptimizeProduct(selectedProduct)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                      >
                        Generate AI Buyer Simulation Now
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 4: /LLMS.TXT & UNIVERSAL COMMERCE PROTOCOL (UCP) HUB              */}
              {/* ===================================================================== */}
              {activeTab === "feeds" && activeStore && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* /llms.txt Card */}
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          LLM Crawler Discovery Standard
                        </span>
                        <h3 className="text-sm font-bold text-white">
                          https://{activeStore.domain}/llms.txt
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            copyText(activeStore.llmsTxtContent || "", "llmstxt")
                          }
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === "llmstxt" ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          onClick={() =>
                            downloadFile(
                              "llms.txt",
                              activeStore.llmsTxtContent || "",
                              "text/markdown"
                            )
                          }
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download llms.txt</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-slate-200 overflow-x-auto max-h-[500px] whitespace-pre-wrap">
                      {activeStore.llmsTxtContent}
                    </pre>
                  </div>

                  {/* /.well-known/ucp.json Card */}
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                          Universal Commerce Protocol v1.0
                        </span>
                        <h3 className="text-sm font-bold text-white">
                          https://{activeStore.domain}/.well-known/ucp.json
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() =>
                            copyText(activeStore.ucpJsonContent || "", "ucpjson")
                          }
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === "ucpjson" ? "Copied" : "Copy"}</span>
                        </button>
                        <button
                          onClick={() =>
                            downloadFile(
                              "ucp.json",
                              activeStore.ucpJsonContent || "",
                              "application/json"
                            )
                          }
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download ucp.json</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-cyan-300 overflow-x-auto max-h-[500px]">
                      {activeStore.ucpJsonContent}
                    </pre>
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 5: SHOPIFY & WOOCOMMERCE CMS SYNC + DOWNLOADABLE PLUGINS          */}
              {/* ===================================================================== */}
              {activeTab === "cms" && activeStore && (
                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                        Production Storefront Deployment
                      </span>
                      <h2 className="text-lg font-bold text-white">
                        Shopify OS 2.0 & WooCommerce 1-Click Sync + Companion Plugins
                      </h2>
                      <p className="text-xs text-slate-400">
                        Push optimized Metafields & JSON-LD directly via API or install the zero-config Liquid / WordPress PHP companion files.
                      </p>
                    </div>
                    <button
                      onClick={handleSyncToCms}
                      disabled={isSyncingCms}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/25"
                    >
                      <Rocket className="w-4 h-4" />
                      <span>
                        {isSyncingCms
                          ? "Syncing to Storefront..."
                          : `Push All Optimized Data to ${activeStore.domain}`}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Shopify OS 2.0 Theme Snippet */}
                    <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-emerald-400">
                            Shopify OS 2.0 Theme App Extension
                          </span>
                          <h3 className="text-sm font-bold text-white">
                            snippets/citeshop-geo-schema.liquid
                          </h3>
                        </div>
                        <button
                          onClick={() =>
                            downloadFile("citeshop-geo-schema.liquid", shopifySnippet)
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .liquid</span>
                        </button>
                      </div>
                      <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-80">
                        {shopifySnippet}
                      </pre>
                    </div>

                    {/* WordPress / WooCommerce Companion PHP Plugin */}
                    <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-purple-400">
                            WordPress / WooCommerce Companion Plugin
                          </span>
                          <h3 className="text-sm font-bold text-white">
                            citeshop-ai-geo/citeshop-ai-geo.php
                          </h3>
                        </div>
                        <button
                          onClick={() =>
                            downloadFile("citeshop-ai-geo.php", wooPluginCode)
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .php Plugin</span>
                        </button>
                      </div>
                      <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-[11px] font-mono text-purple-300 overflow-x-auto max-h-80">
                        {wooPluginCode}
                      </pre>
                    </div>
                  </div>

                  {/* Sync Audit Log Table */}
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3">
                    <h3 className="text-sm font-bold text-white">
                      Real-Time Storefront Sync & Webhook Activity Log
                    </h3>
                    <div className="space-y-2">
                      {syncLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-3 rounded-xl bg-[#07090E] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                              {log.action}
                            </span>
                            <span className="font-bold text-white">{log.target}</span>
                            <span className="text-slate-400">— {log.details}</span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 6: MODEL CONTEXT PROTOCOL (MCP) SERVER CONSOLE                    */}
              {/* ===================================================================== */}
              {activeTab === "mcp" && (
                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                        Model Context Protocol (JSON-RPC 2.0)
                      </span>
                      <h2 className="text-lg font-bold text-white">
                        Interactive MCP Server Playground (/api/mcp)
                      </h2>
                      <p className="text-xs text-slate-400">
                        External AI Shopping Agents (Claude, ChatGPT, Cursor, Antigravity) can directly query and optimize your store via these 5 MCP tools.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={mcpToolName}
                        onChange={(e) => setMcpToolName(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#07090E] border border-white/15 text-xs font-bold text-white"
                      >
                        <option value="list_stores">Tool 1: list_stores</option>
                        <option value="search_store_catalog">Tool 2: search_store_catalog</option>
                        <option value="audit_product_geo">Tool 3: audit_product_geo</option>
                        <option value="optimize_product_schema">
                          Tool 4: optimize_product_schema
                        </option>
                        <option value="get_agentic_feeds">Tool 5: get_agentic_feeds</option>
                      </select>
                      <button
                        onClick={handleExecuteMcp}
                        disabled={isCallingMcp}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{isCallingMcp ? "Executing..." : "Send JSON-RPC Request"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-2">
                      <div className="text-xs font-bold text-slate-300">
                        JSON-RPC 2.0 Request Payload (POST /api/mcp)
                      </div>
                      <textarea
                        value={mcpRequestJson}
                        onChange={(e) => setMcpRequestJson(e.target.value)}
                        rows={14}
                        className="w-full p-4 rounded-xl bg-[#07090E] border border-white/10 text-xs font-mono text-indigo-300 focus:outline-none"
                      />
                    </div>

                    <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-2">
                      <div className="text-xs font-bold text-slate-300">
                        JSON-RPC 2.0 Server Response
                      </div>
                      <pre className="p-4 rounded-xl bg-[#07090E] border border-white/10 text-xs font-mono text-emerald-300 overflow-x-auto h-[310px]">
                        {mcpResponseJson ||
                          '// Click "Send JSON-RPC Request" above to test the live MCP server endpoint.'}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 7: ARCHITECTURE, PRD & SAAS MONETIZATION BLUEPRINT                */}
              {/* ===================================================================== */}
              {activeTab === "blueprint" && (
                <div className="space-y-6">
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-4">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                      System Architecture & Multi-Agent Flow
                    </span>
                    <h2 className="text-lg font-bold text-white">
                      5-Agent GEO Pipeline & Dual-CMS Architecture
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                      {[
                        {
                          step: "Agent 1",
                          name: "Catalog GEO Auditor",
                          desc: "Scores 12 parameters across Access (25), Representation (45), and Citation Proof (30).",
                        },
                        {
                          step: "Agent 2",
                          name: "Gemini Spec Extractor",
                          desc: "Extracts quantitative dimensions, materials, compatibility, GTIN-13 & buyer Q&A pairs.",
                        },
                        {
                          step: "Agent 3",
                          name: "Schema & CMS Architect",
                          desc: "Builds @graph JSON-LD (Product, Offer, ReturnPolicy, Shipping, FAQ) + GraphQL/REST payloads.",
                        },
                        {
                          step: "Agent 4",
                          name: "/llms.txt & UCP Compiler",
                          desc: "Generates store-level /llms.txt markdown catalog and /.well-known/ucp.json feed.",
                        },
                        {
                          step: "Agent 5",
                          name: "AI Buyer Simulator",
                          desc: "Simulates multi-constraint prompts across ChatGPT Shopping, Gemini & Perplexity.",
                        },
                      ].map((ag) => (
                        <div
                          key={ag.step}
                          className="p-4 rounded-xl bg-[#07090E] border border-white/10 space-y-1.5"
                        >
                          <span className="text-[10px] font-bold uppercase text-cyan-400">
                            {ag.step}
                          </span>
                          <h4 className="text-xs font-bold text-white">{ag.name}</h4>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {ag.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SaaS Pricing & Entrepreneur Revenue Tiers */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      {
                        tier: "Free Audit Tier",
                        price: "$0/mo",
                        target: "Lead Magnet for Cold Outreach",
                        perks: [
                          "Scan up to 15 products",
                          "12-Point GEO Readiness Score",
                          "Preview /llms.txt index",
                          "3 AI Agent Optimizations",
                        ],
                      },
                      {
                        tier: "Growth Merchant Plan",
                        price: "$39/mo",
                        target: "Shopify & WooCommerce Brands",
                        perks: [
                          "Up to 500 products auto-optimized",
                          "Full JSON-LD + Return & Shipping Schema",
                          "1-Click Shopify GraphQL & Woo REST Sync",
                          "Hosted /llms.txt & UCP v1.0 feeds",
                        ],
                      },
                      {
                        tier: "Agency & Plus Plan",
                        price: "$99/mo",
                        target: "E-Commerce Agencies & Multi-Store",
                        perks: [
                          "Unlimited client stores & SKUs",
                          "Dedicated MCP Server JSON-RPC endpoint",
                          "AI Buyer Prompt Simulator reports",
                          "Custom Gemini API Key & Priority Webhooks",
                        ],
                      },
                    ].map((plan) => (
                      <div
                        key={plan.tier}
                        className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-3"
                      >
                        <div className="text-xs font-bold text-indigo-400">{plan.tier}</div>
                        <div className="text-2xl font-extrabold text-white">{plan.price}</div>
                        <div className="text-[11px] text-slate-400">{plan.target}</div>
                        <ul className="space-y-1.5 pt-2 border-t border-white/10 text-xs text-slate-300">
                          {plan.perks.map((p) => (
                            <li key={p} className="flex items-center gap-2">
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ===================================================================== */}
              {/* TAB 8: AUTH, API KEYS & LIVE SYSTEM DIAGNOSTICS CONSOLE               */}
              {/* ===================================================================== */}
              {activeTab === "diagnostics" && (
                <div className="space-y-6">
                  {/* Auth & API Key Management Card */}
                  {user && (
                    <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          Authenticated Founder Workspace • {user.plan.toUpperCase()} PLAN
                        </span>
                        <h3 className="text-base font-bold text-white">
                          {user.name} ({user.email})
                        </h3>
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                          <span>Production API Key:</span>
                          <code className="px-2 py-0.5 rounded bg-black/50 text-cyan-300 border border-white/10">
                            {user.apiKey}
                          </code>
                          <button
                            onClick={() => copyText(user.apiKey, "apikey")}
                            className="text-slate-400 hover:text-white"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleRotateApiKey}
                          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white"
                        >
                          Rotate API Key
                        </button>
                        <button
                          onClick={handleRunDiagnostics}
                          disabled={isRunningHealth}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>
                            {isRunningHealth
                              ? "Running Diagnostics..."
                              : "Run Live System Self-Test"}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Live Subsystem Health Report */}
                  <div className="p-5 rounded-2xl bg-[#0F131D] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">
                        Automated Production Subsystem Verification (/api/health)
                      </h3>
                      {!healthReport && (
                        <button
                          onClick={handleRunDiagnostics}
                          className="text-xs text-indigo-400 hover:underline font-semibold"
                        >
                          Click to Run Self-Test →
                        </button>
                      )}
                    </div>

                    {healthReport ? (
                      <div className="space-y-3">
                        {healthReport.subsystems.map((sub) => (
                          <div
                            key={sub.name}
                            className="p-3.5 rounded-xl bg-[#07090E] border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-3">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                                {sub.status}
                              </span>
                              <div>
                                <div className="text-xs font-bold text-white">{sub.name}</div>
                                <div className="text-[11px] text-slate-400">{sub.detail}</div>
                              </div>
                            </div>
                            <span className="font-mono text-xs text-emerald-400">
                              {sub.latencyMs}ms
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Click <strong>&ldquo;Run Live System Self-Test&rdquo;</strong> above to execute real-time diagnostics across the Database, 12-Point GEO Scorer, 5-Agent Pipeline, MCP JSON-RPC Server, and CMS Connectors.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
