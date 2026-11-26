"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Globe,
  KeyRound,
  Layers,
  Loader2,
  Package,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
  Terminal,
  X,
} from "lucide-react";
import type {
  PlatformType,
  ProductOptimizationBundle,
  StoreProduct,
  StoreRecord,
  SyncLogEntry,
  UserProfile,
} from "@/types/citeshop";

type NavSection =
  | "catalog"
  | "preview"
  | "feeds"
  | "install"
  | "mcp"
  | "settings";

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

const PIPELINE_STEPS = [
  "Auditing 12-point schema baseline",
  "Extracting quantitative specifications",
  "Compiling Schema.org JSON-LD graph",
  "Updating /llms.txt & UCP index",
  "Running buyer query verification",
];

export default function CiteShopWorkspace() {
  const [activeNav, setActiveNav] = useState<NavSection>("catalog");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [activeStore, setActiveStore] = useState<StoreRecord | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Enrichment / Pipeline state
  const [isOptimizing, setIsOptimizing] = useState<boolean>(false);
  const [isBulkOptimizing, setIsBulkOptimizing] = useState<boolean>(false);
  const [pipelineStepIdx, setPipelineStepIdx] = useState<number>(0);
  const [inspectorTab, setInspectorTab] = useState<
    "audit" | "specs" | "jsonld" | "cms" | "faq"
  >("audit");

  // Connect Store Modal
  const [showAddStoreModal, setShowAddStoreModal] = useState<boolean>(false);
  const [newStoreDomain, setNewStoreDomain] = useState<string>("");
  const [newStoreName, setNewStoreName] = useState<string>("");
  const [newStorePlatform, setNewStorePlatform] = useState<PlatformType>("shopify");
  const [isConnectingStore, setIsConnectingStore] = useState<boolean>(false);

  // Settings & API Key
  const [geminiApiKey, setGeminiApiKey] = useState<string>("");
  const [shopifySnippet, setShopifySnippet] = useState<string>("");
  const [wooPluginCode, setWooPluginCode] = useState<string>("");
  const [isSyncingCms, setIsSyncingCms] = useState<boolean>(false);

  // Search Preview custom prompt
  const [customBuyerPrompt, setCustomBuyerPrompt] = useState<string>("");

  // MCP Console
  const [mcpToolName, setMcpToolName] = useState<string>("audit_product_geo");
  const [mcpRequestJson, setMcpRequestJson] = useState<string>("");
  const [mcpResponseJson, setMcpResponseJson] = useState<string>("");
  const [isCallingMcp, setIsCallingMcp] = useState<boolean>(false);

  // System Health
  const [healthReport, setHealthReport] = useState<HealthReport | null>(null);
  const [isRunningHealth, setIsRunningHealth] = useState<boolean>(false);

  // Subtle status banner & copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3800);
  };

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadFile = (filename: string, content: string, mime = "text/plain") => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Saved ${filename}`);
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
          const existing = prev && prods.find((p) => p.id === prev.id);
          return existing || prods[0];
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
      console.error("Failed to fetch workspace:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, []);

  useEffect(() => {
    const prodId = selectedProduct?.id || "prod_ag_01";
    const storeId = activeStore?.id || "store_shopify_01";
    const templates: Record<string, object> = {
      list_stores: {
        jsonrpc: "2.0",
        id: "1",
        method: "tools/call",
        params: { name: "list_stores", arguments: {} },
      },
      search_store_catalog: {
        jsonrpc: "2.0",
        id: "2",
        method: "tools/call",
        params: {
          name: "search_store_catalog",
          arguments: { storeId, maxGeoScore: 95 },
        },
      },
      audit_product_geo: {
        jsonrpc: "2.0",
        id: "3",
        method: "tools/call",
        params: {
          name: "audit_product_geo",
          arguments: { productId: prodId },
        },
      },
      optimize_product_schema: {
        jsonrpc: "2.0",
        id: "4",
        method: "tools/call",
        params: {
          name: "optimize_product_schema",
          arguments: { productId: prodId },
        },
      },
      get_agentic_feeds: {
        jsonrpc: "2.0",
        id: "5",
        method: "tools/call",
        params: {
          name: "get_agentic_feeds",
          arguments: { storeId },
        },
      },
    };
    setMcpRequestJson(
      JSON.stringify(templates[mcpToolName] || templates.audit_product_geo, null, 2)
    );
  }, [mcpToolName, selectedProduct?.id, activeStore?.id]);

  const handleOptimizeProduct = async (product: StoreProduct) => {
    setSelectedProduct(product);
    setIsOptimizing(true);
    setPipelineStepIdx(0);

    const timer = setInterval(() => {
      setPipelineStepIdx((prev) => (prev < 4 ? prev + 1 : 4));
    }, 170);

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
      clearInterval(timer);
      setPipelineStepIdx(4);

      if (data.success && data.product) {
        setSelectedProduct(data.product);
        setInspectorTab("specs");
        if (data.store) setActiveStore(data.store);
        await fetchWorkspaceData(activeStore?.id);
        notify(
          `Enriched "${data.product.title}" (${data.bundle.scoreBefore} → ${data.bundle.scoreAfter}/100)`
        );
      }
    } catch {
      clearInterval(timer);
      notify("Unable to complete enrichment request.");
    } finally {
      setTimeout(() => {
        setIsOptimizing(false);
      }, 350);
    }
  };

  const handleBulkOptimizeStore = async () => {
    if (!activeStore) return;
    setIsBulkOptimizing(true);
    setPipelineStepIdx(0);

    const timer = setInterval(() => {
      setPipelineStepIdx((prev) => (prev < 4 ? prev + 1 : 4));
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
      clearInterval(timer);
      setPipelineStepIdx(4);

      if (data.success) {
        await fetchWorkspaceData(activeStore.id);
        setInspectorTab("specs");
        notify(
          `Completed catalog enrichment across ${data.products.length} products.`
        );
      }
    } catch {
      clearInterval(timer);
      notify("Bulk catalog enrichment encountered an error.");
    } finally {
      setTimeout(() => {
        setIsBulkOptimizing(false);
      }, 350);
    }
  };

  const handleConnectStore = async (e: React.FormEvent) => {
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
        setShowAddStoreModal(false);
        await fetchWorkspaceData(data.store.id);
        notify(
          data.sourceMode === "live_api"
            ? `Imported ${data.products.length} live products from ${data.store.domain}`
            : `Connected ${data.store.domain} (${data.products.length} products)`
        );
      }
    } finally {
      setIsConnectingStore(false);
    }
  };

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
        notify(`Published structured data to ${activeStore.domain}`);
      }
    } finally {
      setIsSyncingCms(false);
    }
  };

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
          { error: err instanceof Error ? err.message : "Malformed JSON" },
          null,
          2
        )
      );
    } finally {
      setIsCallingMcp(false);
    }
  };

  const handleRunDiagnostics = async () => {
    setIsRunningHealth(true);
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      setHealthReport(data);
      notify(`Health check passed in ${data.totalCheckTimeMs}ms`);
    } finally {
      setIsRunningHealth(false);
    }
  };

  const handleRotateApiKey = async () => {
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rotate_api_key" }),
    });
    const data = await res.json();
    if (data.user) {
      setUser(data.user);
      notify("Issued new workspace API key");
    }
  };

  const avgScore = activeStore?.avgGeoScore || 0;
  const enrichedCount = products.filter((p) => p.status !== "unoptimized").length;
  const activeBundle: ProductOptimizationBundle | undefined =
    selectedProduct?.latestOptimization;

  return (
    <div className="min-h-screen flex bg-[#F7F6F2] text-[#161615]">
      {/* Subtle Bottom-Right Editorial Notification */}
      {notice && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#161615] text-[#FAF9F6] text-xs font-medium shadow-lg border border-black/10 animate-reveal">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {/* Connect Store Modal */}
      {showAddStoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#161615]/40 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-xl bg-white border border-[#E4E1D8] shadow-xl p-6 space-y-5 animate-reveal">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-editorial text-2xl text-[#161615] leading-tight">
                  Connect a storefront
                </h3>
                <p className="text-xs text-[#57554F] mt-1">
                  Enter any public Shopify or WooCommerce domain to import products and audit structured schema.
                </p>
              </div>
              <button
                onClick={() => setShowAddStoreModal(false)}
                className="p-1 rounded-md text-[#8A877E] hover:text-[#161615] hover:bg-[#F7F6F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConnectStore} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Platform
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F1EFE9] border border-[#E4E1D8]">
                  {(["shopify", "woocommerce"] as const).map((plat) => (
                    <button
                      type="button"
                      key={plat}
                      onClick={() => setNewStorePlatform(plat)}
                      className={`py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                        newStorePlatform === plat
                          ? "bg-white text-[#161615] shadow-sm border border-[#E4E1D8]"
                          : "text-[#57554F] hover:text-[#161615]"
                      }`}
                    >
                      {plat === "shopify" ? "Shopify" : "WooCommerce"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Storefront domain
                </label>
                <input
                  type="text"
                  required
                  value={newStoreDomain}
                  onChange={(e) => setNewStoreDomain(e.target.value)}
                  placeholder="allbirds.com or yourstore.myshopify.com"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#CFCBC0] text-xs text-[#161615] placeholder:text-[#8A877E] focus:outline-none focus:border-[#161615] focus:bg-white transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Display label <span className="text-[#8A877E] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  placeholder="e.g. Allbirds US"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#CFCBC0] text-xs text-[#161615] placeholder:text-[#8A877E] focus:outline-none focus:border-[#161615] focus:bg-white transition-colors"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E4E1D8]">
                <button
                  type="button"
                  onClick={() => setShowAddStoreModal(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#57554F] hover:bg-[#F7F6F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConnectingStore}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#161615] hover:bg-[#2B2B29] text-white text-xs font-medium transition-colors disabled:opacity-50"
                >
                  {isConnectingStore && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Import catalog</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LEFT NAVIGATION RAIL (Warm Stone #F1EFE9)                                 */}
      {/* ========================================================================= */}
      <aside className="w-60 shrink-0 bg-[#F1EFE9] border-r border-[#E4E1D8] flex flex-col justify-between select-none">
        <div className="p-4 space-y-5">
          {/* Editorial Brand Mark */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-[6px] bg-[#161615] text-[#FAF9F6] flex items-center justify-center font-editorial text-lg leading-none">
                C
              </div>
              <span className="font-semibold text-sm tracking-tight text-[#161615]">
                CiteShop
              </span>
            </div>
            <span className="font-mono-code text-[10px] text-[#8A877E] px-1.5 py-0.5 rounded border border-[#DBD7CC] bg-[#FAF9F6]">
              GEO
            </span>
          </div>

          {/* Active Storefront Switcher Card */}
          <div className="p-2.5 rounded-lg bg-white border border-[#E4E1D8] shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#8A877E]">
                Storefront
              </span>
              <button
                onClick={() => setShowAddStoreModal(true)}
                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#166534] hover:underline"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            </div>
            <select
              value={activeStore?.id || ""}
              onChange={(e) => fetchWorkspaceData(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-[#161615] focus:outline-none cursor-pointer truncate"
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {activeStore && (
              <div className="flex items-center justify-between pt-1.5 border-t border-[#F1EFE9] text-[11px] text-[#57554F]">
                <span className="capitalize">{activeStore.platform}</span>
                <span className="font-mono-code text-[#161615] font-medium">
                  {activeStore.avgGeoScore}/100
                </span>
              </div>
            )}
          </div>

          {/* Navigation Groups */}
          <nav className="space-y-5">
            <div className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[#8A877E]">
                Catalog & Search
              </div>
              {(
                [
                  { id: "catalog", label: "Catalog & Schema", icon: Package },
                  { id: "preview", label: "Search Preview", icon: Search },
                  { id: "feeds", label: "Discovery Feeds", icon: FileText },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                      active
                        ? "bg-white text-[#161615] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-[#E4E1D8]"
                        : "text-[#57554F] hover:text-[#161615] hover:bg-[#E8E5DD]/60 font-medium"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active ? "text-[#161615]" : "text-[#8A877E]"
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-0.5">
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[#8A877E]">
                Integration
              </div>
              {(
                [
                  { id: "install", label: "Theme & Plugin", icon: Layers },
                  { id: "mcp", label: "MCP Endpoint", icon: Terminal },
                  { id: "settings", label: "API & System", icon: SlidersHorizontal },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors ${
                      active
                        ? "bg-white text-[#161615] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.04)] border border-[#E4E1D8]"
                        : "text-[#57554F] hover:text-[#161615] hover:bg-[#E8E5DD]/60 font-medium"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        active ? "text-[#161615]" : "text-[#8A877E]"
                      }`}
                      strokeWidth={1.75}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Footer Workspace Status */}
        <div className="p-4 border-t border-[#E4E1D8] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#57554F] flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  geminiApiKey ? "bg-[#166534]" : "bg-[#161615]"
                }`}
              />
              {geminiApiKey ? "Gemini 2.5 API" : "Semantic Engine"}
            </span>
            <button
              onClick={() => setActiveNav("settings")}
              className="text-[11px] text-[#57554F] hover:text-[#161615] underline underline-offset-2"
            >
              Configure
            </button>
          </div>
          {user && (
            <div className="text-[11px] text-[#8A877E] truncate">{user.email}</div>
          )}
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* MAIN EDITORIAL WORKSPACE                                                  */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Subtle Pipeline Progress Strip */}
        {(isOptimizing || isBulkOptimizing) && (
          <div className="bg-[#161615] text-[#FAF9F6] px-8 py-2.5 flex items-center justify-between text-xs border-b border-black">
            <div className="flex items-center gap-2.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              <span className="font-medium">
                {PIPELINE_STEPS[pipelineStepIdx] || "Processing catalog..."}
              </span>
            </div>
            <div className="hidden md:flex items-center gap-1.5 font-mono-code text-[11px] text-[#A8A499]">
              <span>Step {pipelineStepIdx + 1} of 5</span>
            </div>
          </div>
        )}

        <main className="flex-1 px-8 py-7 max-w-[1360px] w-full mx-auto space-y-6">
          {loading ? (
            <div className="h-96 flex items-center justify-center gap-2.5 text-[#57554F] text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading storefront catalog…</span>
            </div>
          ) : (
            <>
              {/* ================================================================= */}
              {/* VIEW 1: CATALOG & SCHEMA WORKBENCH                                */}
              {/* ================================================================= */}
              {activeNav === "catalog" && activeStore && (
                <div className="space-y-6 animate-reveal">
                  {/* Editorial Header */}
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#8A877E] mb-1">
                        <span>{activeStore.domain}</span>
                        <ChevronRight className="w-3 h-3" />
                        <span className="capitalize">{activeStore.platform}</span>
                      </div>
                      <h1 className="font-editorial text-[32px] leading-tight text-[#161615] tracking-tight">
                        Catalog & Structured Schema
                      </h1>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => setShowAddStoreModal(true)}
                        className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FAF9F6] border border-[#CFCBC0] text-xs font-medium text-[#161615] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all"
                      >
                        Scan another domain
                      </button>
                      <button
                        onClick={handleSyncToCms}
                        disabled={isSyncingCms}
                        className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#FAF9F6] border border-[#CFCBC0] text-xs font-medium text-[#161615] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all disabled:opacity-50"
                      >
                        {isSyncingCms ? "Publishing…" : "Publish to storefront"}
                      </button>
                      <button
                        onClick={handleBulkOptimizeStore}
                        disabled={isBulkOptimizing}
                        className="px-4 py-2 rounded-lg bg-[#161615] hover:bg-[#2B2B29] active:translate-y-[0.5px] text-[#FAF9F6] text-xs font-medium shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-all disabled:opacity-50"
                      >
                        {isBulkOptimizing
                          ? "Enriching catalog…"
                          : `Enrich all ${products.length} products`}
                      </button>
                    </div>
                  </div>

                  {/* Calm Horizontal Ledger Strip */}
                  <div className="sheet-card rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E1D8]">
                    <div className="p-4 space-y-1.5">
                      <div className="text-xs text-[#57554F]">Readiness index</div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-editorial text-3xl text-[#161615]">
                          {avgScore}
                        </span>
                        <span className="font-mono-code text-xs text-[#8A877E]">/ 100</span>
                        <span
                          className={`ml-auto px-2 py-0.5 rounded text-[11px] font-medium ${
                            avgScore >= 85
                              ? "bg-[#EAF5EE] text-[#166534]"
                              : "bg-[#FEF3C7] text-[#9A3412]"
                          }`}
                        >
                          {avgScore >= 85 ? "Agent-ready" : "Needs schema"}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="text-xs text-[#57554F]">Structured products</div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-editorial text-3xl text-[#161615]">
                          {enrichedCount}
                        </span>
                        <span className="text-xs text-[#8A877E]">
                          of {products.length} SKUs enriched
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="text-xs text-[#57554F]">Merchant policy SLA</div>
                      <div className="text-sm font-semibold text-[#161615] pt-1">
                        {activeStore.returnWindowDays}-day{" "}
                        {activeStore.freeReturns ? "free returns" : "returns"}
                      </div>
                      <div className="text-[11px] text-[#8A877E]">
                        {activeStore.shippingDaysMin}–{activeStore.shippingDaysMax} business day fulfillment
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="text-xs text-[#57554F]">Machine discovery feeds</div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          onClick={() => setActiveNav("feeds")}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-code border ${
                            activeStore.hasLlmsTxt
                              ? "bg-[#EAF5EE] text-[#166534] border-[#BBDEC9]"
                              : "bg-[#FAF9F6] text-[#57554F] border-[#E4E1D8]"
                          }`}
                        >
                          /llms.txt {activeStore.hasLlmsTxt ? "✓" : "○"}
                        </button>
                        <button
                          onClick={() => setActiveNav("feeds")}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-code border ${
                            activeStore.hasUcpManifest
                              ? "bg-[#EAF5EE] text-[#166534] border-[#BBDEC9]"
                              : "bg-[#FAF9F6] text-[#57554F] border-[#E4E1D8]"
                          }`}
                        >
                          ucp.json {activeStore.hasUcpManifest ? "✓" : "○"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Master-Detail Split View: Product Table (Left) + Inspector Sheet (Right) */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left 7 Cols: Crisp Product Table */}
                    <div className="lg:col-span-7 sheet-card rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#161615]">
                          Products ({products.length})
                        </span>
                        <span className="text-[11px] text-[#8A877E]">
                          Select a row to inspect schema & attributes
                        </span>
                      </div>

                      <div className="divide-y divide-[#E4E1D8]">
                        {products.map((prod) => {
                          const isSelected = selectedProduct?.id === prod.id;
                          const score = prod.geoScoreCurrent;
                          const passedChecks =
                            prod.audit?.checks.filter((c) => c.passed).length || 0;

                          return (
                            <div
                              key={prod.id}
                              onClick={() => setSelectedProduct(prod)}
                              className={`px-4 py-3.5 flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                                isSelected
                                  ? "bg-[#F7F6F2]"
                                  : "bg-white hover:bg-[#FAF9F6]"
                              }`}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-11 h-11 rounded-md bg-[#F1EFE9] border border-[#E4E1D8] overflow-hidden shrink-0 flex items-center justify-center">
                                  {prod.imageUrl ? (
                                    <img
                                      src={prod.imageUrl}
                                      alt={prod.title}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Package className="w-4 h-4 text-[#8A877E]" />
                                  )}
                                </div>

                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[13px] font-semibold text-[#161615] truncate">
                                      {prod.title}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] text-[#57554F] font-mono-code mt-0.5">
                                    <span>${prod.price.toFixed(2)}</span>
                                    <span className="text-[#CFCBC0]">•</span>
                                    <span>{prod.sku}</span>
                                    <span className="text-[#CFCBC0]">•</span>
                                    <span>{passedChecks}/12 checks</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                {/* 10-segment micro bar */}
                                <div className="hidden sm:flex flex-col items-end gap-1">
                                  <div className="flex items-center gap-1.5 font-mono-code text-xs">
                                    {prod.geoScoreBefore !== score && (
                                      <span className="text-[#8A877E] line-through text-[11px]">
                                        {prod.geoScoreBefore}
                                      </span>
                                    )}
                                    <span
                                      className={`font-semibold ${
                                        score >= 85
                                          ? "text-[#166534]"
                                          : "text-[#9A3412]"
                                      }`}
                                    >
                                      {score}
                                    </span>
                                  </div>
                                  <div className="w-20 h-1.5 rounded-full bg-[#E4E1D8] overflow-hidden">
                                    <div
                                      className={`h-full transition-all duration-500 ${
                                        score >= 85
                                          ? "bg-[#166534]"
                                          : "bg-[#B45309]"
                                      }`}
                                      style={{ width: `${score}%` }}
                                    />
                                  </div>
                                </div>

                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOptimizeProduct(prod);
                                  }}
                                  disabled={isOptimizing}
                                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                                    prod.status !== "unoptimized"
                                      ? "bg-[#FAF9F6] hover:bg-[#F1EFE9] text-[#161615] border border-[#E4E1D8]"
                                      : "bg-[#161615] hover:bg-[#2B2B29] text-white"
                                  }`}
                                >
                                  {prod.status !== "unoptimized"
                                    ? "Refresh"
                                    : "Enrich"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right 5 Cols: Editorial Product Inspector Sheet */}
                    {selectedProduct && (
                      <div className="lg:col-span-5 sheet-card rounded-xl overflow-hidden">
                        {/* Inspector Header */}
                        <div className="p-5 border-b border-[#E4E1D8] space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="font-mono-code text-[11px] text-[#8A877E]">
                                {selectedProduct.sku}
                                {selectedProduct.gtin
                                  ? ` • GTIN ${selectedProduct.gtin}`
                                  : " • Missing GTIN"}
                              </span>
                              <h2 className="font-editorial text-2xl text-[#161615] leading-snug mt-0.5">
                                {selectedProduct.title}
                              </h2>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize shrink-0 ${
                                selectedProduct.status !== "unoptimized"
                                  ? "bg-[#EAF5EE] text-[#166534]"
                                  : "bg-[#FEF3C7] text-[#9A3412]"
                              }`}
                            >
                              {selectedProduct.status}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <div className="text-xs text-[#57554F]">
                              Score:{" "}
                              <strong className="font-mono-code text-[#161615]">
                                {selectedProduct.geoScoreCurrent}/100
                              </strong>{" "}
                              (Grade {selectedProduct.audit?.grade || "C"})
                            </div>
                            <button
                              onClick={() => handleOptimizeProduct(selectedProduct)}
                              disabled={isOptimizing}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161615] hover:bg-[#2B2B29] text-white text-xs font-medium transition-colors disabled:opacity-50"
                            >
                              {isOptimizing && (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              )}
                              <span>
                                {activeBundle
                                  ? "Re-run enrichment"
                                  : "Generate schema & specs"}
                              </span>
                            </button>
                          </div>

                          {/* Tactile Segmented Control */}
                          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#F1EFE9] border border-[#E4E1D8] text-[11px] font-medium">
                            {(
                              [
                                { id: "audit", label: "Audit (12)" },
                                { id: "specs", label: "Specs" },
                                { id: "jsonld", label: "JSON-LD" },
                                { id: "cms", label: "CMS Sync" },
                              ] as const
                            ).map((t) => (
                              <button
                                key={t.id}
                                onClick={() => setInspectorTab(t.id)}
                                className={`py-1 rounded-md transition-all ${
                                  inspectorTab === t.id
                                    ? "bg-white text-[#161615] shadow-sm font-semibold"
                                    : "text-[#57554F] hover:text-[#161615]"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Inspector Body */}
                        <div className="p-5 max-h-[520px] overflow-y-auto space-y-3">
                          {inspectorTab === "audit" && (
                            <div className="space-y-2">
                              {selectedProduct.audit?.checks.map((chk) => (
                                <div
                                  key={chk.id}
                                  className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] space-y-1"
                                >
                                  <div className="flex items-start justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 font-medium text-[#161615]">
                                      <span
                                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                                          chk.passed
                                            ? "bg-[#EAF5EE] text-[#166534]"
                                            : "bg-[#FEE2E2] text-[#B91C1C]"
                                        }`}
                                      >
                                        {chk.passed ? "✓" : "!"}
                                      </span>
                                      <span>{chk.label}</span>
                                    </div>
                                    <span className="font-mono-code text-[11px] text-[#8A877E] shrink-0">
                                      {chk.pointsEarned}/{chk.maxPoints}
                                    </span>
                                  </div>
                                  {!chk.passed && (
                                    <p className="text-[11px] text-[#57554F] pl-6 leading-relaxed">
                                      {chk.recommendation}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          {inspectorTab === "specs" && (
                            <div className="space-y-4">
                              {!activeBundle ? (
                                <div className="py-8 text-center space-y-2">
                                  <p className="text-xs text-[#57554F]">
                                    Only {Object.keys(selectedProduct.rawAttributes || {}).length} basic attribute(s) present in raw catalog.
                                  </p>
                                  <button
                                    onClick={() => handleOptimizeProduct(selectedProduct)}
                                    className="px-3.5 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                                  >
                                    Extract specifications & buyer Q&A
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] space-y-1">
                                    <div className="text-[11px] font-semibold text-[#166534]">
                                      Factual catalog description
                                    </div>
                                    <p className="text-xs text-[#161615] leading-relaxed">
                                      {activeBundle.enrichedDescription}
                                    </p>
                                  </div>

                                  <div className="divide-y divide-[#E4E1D8] border border-[#E4E1D8] rounded-lg bg-white">
                                    {Object.entries(activeBundle.extractedSpecs).map(
                                      ([k, v]) => (
                                        <div
                                          key={k}
                                          className="px-3.5 py-2.5 flex flex-col gap-0.5"
                                        >
                                          <span className="text-[11px] text-[#8A877E]">
                                            {k}
                                          </span>
                                          <span className="text-xs font-medium text-[#161615]">
                                            {v}
                                          </span>
                                        </div>
                                      )
                                    )}
                                  </div>

                                  <div className="space-y-2 pt-1">
                                    <div className="text-xs font-semibold text-[#161615]">
                                      Structured Buyer Q&A (FAQPage Schema)
                                    </div>
                                    {activeBundle.generatedFaqs.map((f, i) => (
                                      <div
                                        key={i}
                                        className="p-3 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] space-y-1"
                                      >
                                        <div className="text-xs font-semibold text-[#161615]">
                                          {f.question}
                                        </div>
                                        <div className="text-xs text-[#57554F] leading-relaxed">
                                          {f.answer}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          )}

                          {inspectorTab === "jsonld" && (
                            <div className="space-y-2">
                              {!activeBundle ? (
                                <div className="py-8 text-center">
                                  <button
                                    onClick={() => handleOptimizeProduct(selectedProduct)}
                                    className="px-3.5 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                                  >
                                    Compile Schema.org JSON-LD
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-[#57554F]">
                                      application/ld+json (@graph)
                                    </span>
                                    <button
                                      onClick={() =>
                                        copyText(
                                          JSON.stringify(
                                            activeBundle.jsonLdSchema,
                                            null,
                                            2
                                          ),
                                          "jsonld"
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#161615] hover:underline"
                                    >
                                      {copiedId === "jsonld" ? (
                                        <Check className="w-3.5 h-3.5 text-[#166534]" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                      <span>
                                        {copiedId === "jsonld" ? "Copied" : "Copy"}
                                      </span>
                                    </button>
                                  </div>
                                  <pre className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] font-mono-code text-[11px] text-[#161615] overflow-x-auto">
                                    {JSON.stringify(activeBundle.jsonLdSchema, null, 2)}
                                  </pre>
                                </>
                              )}
                            </div>
                          )}

                          {inspectorTab === "cms" && (
                            <div className="space-y-2">
                              {!activeBundle ? (
                                <div className="py-8 text-center">
                                  <button
                                    onClick={() => handleOptimizeProduct(selectedProduct)}
                                    className="px-3.5 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                                  >
                                    Generate API Payload
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-[#57554F]">
                                      {activeStore.platform === "shopify"
                                        ? "Shopify Admin GraphQL (metafieldsSet)"
                                        : "WooCommerce REST v3 Payload"}
                                    </span>
                                    <button
                                      onClick={() =>
                                        copyText(
                                          JSON.stringify(
                                            activeStore.platform === "shopify"
                                              ? activeBundle.shopifyGraphqlPayload
                                              : activeBundle.woocommerceRestPayload,
                                            null,
                                            2
                                          ),
                                          "cms"
                                        )
                                      }
                                      className="inline-flex items-center gap-1 text-xs font-medium text-[#161615] hover:underline"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </button>
                                  </div>
                                  <pre className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] font-mono-code text-[11px] text-[#161615] overflow-x-auto">
                                    {JSON.stringify(
                                      activeStore.platform === "shopify"
                                        ? activeBundle.shopifyGraphqlPayload
                                        : activeBundle.woocommerceRestPayload,
                                      null,
                                      2
                                    )}
                                  </pre>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW 2: SEARCH & ANSWER ENGINE PREVIEW                            */}
              {/* ================================================================= */}
              {activeNav === "preview" && selectedProduct && (
                <div className="space-y-6 animate-reveal">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#8A877E] mb-1">
                        Answer Engine Verification
                      </div>
                      <h1 className="font-editorial text-[32px] leading-tight text-[#161615]">
                        How AI shopping assistants read your product
                      </h1>
                    </div>

                    <select
                      value={selectedProduct.id}
                      onChange={(e) => {
                        const found = products.find((p) => p.id === e.target.value);
                        if (found) setSelectedProduct(found);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.geoScoreCurrent}/100)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Buyer Query Input */}
                  <div className="sheet-card rounded-xl p-3 flex items-center gap-3">
                    <Search className="w-4 h-4 text-[#8A877E] ml-1 shrink-0" />
                    <input
                      type="text"
                      value={customBuyerPrompt}
                      onChange={(e) => setCustomBuyerPrompt(e.target.value)}
                      placeholder={`Test a buyer query, e.g. "Best ${selectedProduct.category.toLowerCase()} under $${Math.ceil(
                        selectedProduct.price + 20
                      )} with free returns"`}
                      className="flex-1 bg-transparent text-xs text-[#161615] placeholder:text-[#8A877E] focus:outline-none"
                    />
                    <button
                      onClick={() => handleOptimizeProduct(selectedProduct)}
                      disabled={isOptimizing}
                      className="px-3.5 py-1.5 rounded-lg bg-[#161615] text-white text-xs font-medium"
                    >
                      Run simulation
                    </button>
                  </div>

                  {selectedProduct.latestOptimization ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      {selectedProduct.latestOptimization.promptSimulations.map(
                        (sim) => (
                          <div
                            key={sim.engine}
                            className="sheet-card rounded-xl p-5 flex flex-col justify-between space-y-4"
                          >
                            <div className="space-y-4">
                              <div className="flex items-center justify-between pb-3 border-b border-[#E4E1D8]">
                                <span className="text-sm font-semibold text-[#161615]">
                                  {sim.engine}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#EAF5EE] text-[#166534] text-[11px] font-medium">
                                  {sim.confidenceDelta}
                                </span>
                              </div>

                              <div>
                                <div className="text-[11px] text-[#8A877E] mb-1">
                                  Shopper prompt
                                </div>
                                <p className="font-editorial italic text-lg text-[#161615] leading-snug">
                                  &ldquo;{customBuyerPrompt || sim.buyerPrompt}&rdquo;
                                </p>
                              </div>

                              <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-medium text-[#8A877E]">
                                    Unstructured catalog
                                  </span>
                                  <span className="text-[#B91C1C] font-medium">
                                    {sim.beforeRank}
                                  </span>
                                </div>
                                <p className="text-xs text-[#57554F] leading-relaxed">
                                  {sim.beforeResponseSnippet}
                                </p>
                              </div>

                              <div className="p-3.5 rounded-lg bg-[#EAF5EE]/50 border border-[#BBDEC9] space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-semibold text-[#166534]">
                                    With CiteShop schema
                                  </span>
                                  <span className="text-[#166534] font-semibold">
                                    {sim.afterRank}
                                  </span>
                                </div>
                                <p className="text-xs text-[#161615] leading-relaxed">
                                  {sim.afterResponseSnippet}
                                </p>
                              </div>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="sheet-card rounded-xl p-12 text-center space-y-3">
                      <h3 className="font-editorial text-2xl text-[#161615]">
                        No simulation generated for {selectedProduct.title} yet
                      </h3>
                      <p className="text-xs text-[#57554F] max-w-md mx-auto">
                        Enrich this product first to compare how answer engines respond before and after structured JSON-LD and /llms.txt indexing.
                      </p>
                      <button
                        onClick={() => handleOptimizeProduct(selectedProduct)}
                        className="px-4 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                      >
                        Enrich & simulate now
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW 3: MACHINE DISCOVERY FEEDS (/LLMS.TXT & UCP.JSON)            */}
              {/* ================================================================= */}
              {activeNav === "feeds" && activeStore && (
                <div className="space-y-6 animate-reveal">
                  <div>
                    <div className="text-xs text-[#8A877E] mb-1">
                      Open Discovery Protocols
                    </div>
                    <h1 className="font-editorial text-[32px] leading-tight text-[#161615]">
                      Storefront /llms.txt & UCP Manifest
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                        <div>
                          <div className="font-mono-code text-xs font-semibold text-[#161615]">
                            https://{activeStore.domain}/llms.txt
                          </div>
                          <div className="text-[11px] text-[#8A877E]">
                            Markdown catalog summary for LLM crawlers
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              copyText(activeStore.llmsTxtContent || "", "llms")
                            }
                            className="px-2.5 py-1.5 rounded-md bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                          >
                            {copiedId === "llms" ? "Copied" : "Copy"}
                          </button>
                          <button
                            onClick={() =>
                              downloadFile(
                                "llms.txt",
                                activeStore.llmsTxtContent || "",
                                "text/markdown"
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#161615] text-white text-xs font-medium"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </div>
                      </div>
                      <pre className="p-5 font-mono-code text-[11px] text-[#161615] overflow-x-auto max-h-[500px] whitespace-pre-wrap leading-relaxed">
                        {activeStore.llmsTxtContent}
                      </pre>
                    </div>

                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                        <div>
                          <div className="font-mono-code text-xs font-semibold text-[#161615]">
                            https://{activeStore.domain}/.well-known/ucp.json
                          </div>
                          <div className="text-[11px] text-[#8A877E]">
                            Universal Commerce Protocol v1.0 feed
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              copyText(activeStore.ucpJsonContent || "", "ucp")
                            }
                            className="px-2.5 py-1.5 rounded-md bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                          >
                            {copiedId === "ucp" ? "Copied" : "Copy"}
                          </button>
                          <button
                            onClick={() =>
                              downloadFile(
                                "ucp.json",
                                activeStore.ucpJsonContent || "",
                                "application/json"
                              )
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#161615] text-white text-xs font-medium"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        </div>
                      </div>
                      <pre className="p-5 font-mono-code text-[11px] text-[#161615] overflow-x-auto max-h-[500px] leading-relaxed">
                        {activeStore.ucpJsonContent}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW 4: THEME & PLUGIN INSTALLATION                               */}
              {/* ================================================================= */}
              {activeNav === "install" && activeStore && (
                <div className="space-y-6 animate-reveal">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#8A877E] mb-1">
                        Storefront Deployment
                      </div>
                      <h1 className="font-editorial text-[32px] leading-tight text-[#161615]">
                        Shopify Liquid & WooCommerce Plugin
                      </h1>
                    </div>
                    <button
                      onClick={handleSyncToCms}
                      disabled={isSyncingCms}
                      className="px-4 py-2 rounded-lg bg-[#161615] hover:bg-[#2B2B29] text-white text-xs font-medium"
                    >
                      {isSyncingCms
                        ? "Syncing metafields…"
                        : `Sync metafields to ${activeStore.domain}`}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-[#161615]">
                            Shopify OS 2.0 Theme Snippet
                          </div>
                          <div className="font-mono-code text-[11px] text-[#8A877E]">
                            snippets/citeshop-geo-schema.liquid
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            downloadFile("citeshop-geo-schema.liquid", shopifySnippet)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .liquid</span>
                        </button>
                      </div>
                      <pre className="p-5 font-mono-code text-[11px] text-[#161615] overflow-x-auto max-h-80">
                        {shopifySnippet}
                      </pre>
                    </div>

                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                        <div>
                          <div className="text-xs font-semibold text-[#161615]">
                            WordPress / WooCommerce Plugin
                          </div>
                          <div className="font-mono-code text-[11px] text-[#8A877E]">
                            citeshop-ai-geo.php
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            downloadFile("citeshop-ai-geo.php", wooPluginCode)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download .php</span>
                        </button>
                      </div>
                      <pre className="p-5 font-mono-code text-[11px] text-[#161615] overflow-x-auto max-h-80">
                        {wooPluginCode}
                      </pre>
                    </div>
                  </div>

                  {/* Clean Activity Ledger */}
                  <div className="sheet-card rounded-xl overflow-hidden">
                    <div className="px-5 py-3 bg-[#FAF9F6] border-b border-[#E4E1D8] text-xs font-semibold text-[#161615]">
                      Recent synchronization activity
                    </div>
                    <div className="divide-y divide-[#E4E1D8]">
                      {syncLogs.map((log) => (
                        <div
                          key={log.id}
                          className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono-code text-[11px] px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E4E1D8] text-[#161615]">
                              {log.action}
                            </span>
                            <span className="font-medium text-[#161615]">
                              {log.target}
                            </span>
                            <span className="text-[#57554F]">{log.details}</span>
                          </div>
                          <span className="font-mono-code text-[11px] text-[#8A877E]">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW 5: MODEL CONTEXT PROTOCOL (MCP) CONSOLE                      */}
              {/* ================================================================= */}
              {activeNav === "mcp" && (
                <div className="space-y-6 animate-reveal">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#8A877E] mb-1">
                        JSON-RPC 2.0 Agent Interface
                      </div>
                      <h1 className="font-editorial text-[32px] leading-tight text-[#161615]">
                        Model Context Protocol Endpoint
                      </h1>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={mcpToolName}
                        onChange={(e) => setMcpToolName(e.target.value)}
                        className="px-3 py-2 rounded-lg bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                      >
                        <option value="list_stores">list_stores</option>
                        <option value="search_store_catalog">search_store_catalog</option>
                        <option value="audit_product_geo">audit_product_geo</option>
                        <option value="optimize_product_schema">optimize_product_schema</option>
                        <option value="get_agentic_feeds">get_agentic_feeds</option>
                      </select>
                      <button
                        onClick={handleExecuteMcp}
                        disabled={isCallingMcp}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                      >
                        <Play className="w-3 h-3" />
                        <span>{isCallingMcp ? "Running…" : "Execute RPC"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#E4E1D8] font-mono-code text-xs text-[#57554F]">
                        POST /api/mcp — Request
                      </div>
                      <textarea
                        value={mcpRequestJson}
                        onChange={(e) => setMcpRequestJson(e.target.value)}
                        rows={14}
                        className="w-full p-4 bg-white font-mono-code text-xs text-[#161615] focus:outline-none"
                      />
                    </div>

                    <div className="sheet-card rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-[#FAF9F6] border-b border-[#E4E1D8] font-mono-code text-xs text-[#57554F]">
                        JSON-RPC 2.0 Response
                      </div>
                      <pre className="p-4 bg-white font-mono-code text-xs text-[#161615] overflow-x-auto h-[305px]">
                        {mcpResponseJson ||
                          '// Click "Execute RPC" to query the live MCP endpoint.'}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* ================================================================= */}
              {/* VIEW 6: API CREDENTIALS, GEMINI KEY & SYSTEM HEALTH               */}
              {/* ================================================================= */}
              {activeNav === "settings" && (
                <div className="space-y-6 animate-reveal">
                  <div>
                    <div className="text-xs text-[#8A877E] mb-1">
                      Workspace Configuration
                    </div>
                    <h1 className="font-editorial text-[32px] leading-tight text-[#161615]">
                      API Keys & System Diagnostics
                    </h1>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Gemini Model Configuration */}
                    <div className="sheet-card rounded-xl p-5 space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-[#161615]">
                          Google Gemini 2.5 Flash API Key
                        </h3>
                        <p className="text-xs text-[#57554F] mt-1 leading-relaxed">
                          By default, CiteShop uses its built-in deterministic semantic synthesizer. Provide a Google AI Studio key to run live LLM extraction.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          value={geminiApiKey}
                          onChange={(e) => setGeminiApiKey(e.target.value)}
                          placeholder="AIzaSy..."
                          className="flex-1 px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#CFCBC0] font-mono-code text-xs text-[#161615] focus:outline-none focus:border-[#161615]"
                        />
                        <button
                          onClick={() =>
                            notify(
                              geminiApiKey
                                ? "Saved Google Gemini API key"
                                : "Using built-in deterministic engine"
                            )
                          }
                          className="px-4 py-2 rounded-lg bg-[#161615] text-white text-xs font-medium"
                        >
                          Save
                        </button>
                      </div>
                    </div>

                    {/* Workspace API Key */}
                    {user && (
                      <div className="sheet-card rounded-xl p-5 space-y-4">
                        <div>
                          <h3 className="text-sm font-semibold text-[#161615]">
                            CiteShop Workspace Key
                          </h3>
                          <p className="text-xs text-[#57554F] mt-1">
                            Authenticate external webhooks, CI pipelines, or remote MCP clients.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 px-3 py-2 rounded-lg bg-[#FAF9F6] border border-[#E4E1D8] font-mono-code text-xs text-[#161615] truncate">
                            {user.apiKey}
                          </code>
                          <button
                            onClick={() => copyText(user.apiKey, "wkey")}
                            className="px-3 py-2 rounded-lg bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                          >
                            {copiedId === "wkey" ? "Copied" : "Copy"}
                          </button>
                          <button
                            onClick={handleRotateApiKey}
                            className="px-3 py-2 rounded-lg bg-white border border-[#CFCBC0] text-xs font-medium text-[#161615]"
                          >
                            Rotate
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Subsystem Health Verification */}
                  <div className="sheet-card rounded-xl overflow-hidden">
                    <div className="px-5 py-3.5 bg-[#FAF9F6] border-b border-[#E4E1D8] flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-[#161615]">
                          Production Subsystem Self-Test (/api/health)
                        </div>
                        <div className="text-[11px] text-[#8A877E]">
                          Verifies database state, 12-point GEO scorer, MCP JSON-RPC, and CMS generators
                        </div>
                      </div>
                      <button
                        onClick={handleRunDiagnostics}
                        disabled={isRunningHealth}
                        className="px-3.5 py-1.5 rounded-lg bg-[#161615] text-white text-xs font-medium"
                      >
                        {isRunningHealth ? "Testing…" : "Run diagnostics"}
                      </button>
                    </div>

                    {healthReport ? (
                      <div className="divide-y divide-[#E4E1D8]">
                        {healthReport.subsystems.map((sub) => (
                          <div
                            key={sub.name}
                            className="px-5 py-3 flex items-center justify-between gap-4 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="px-2 py-0.5 rounded bg-[#EAF5EE] text-[#166534] font-mono-code text-[10px] font-semibold">
                                {sub.status}
                              </span>
                              <div>
                                <div className="font-semibold text-[#161615]">
                                  {sub.name}
                                </div>
                                <div className="text-[11px] text-[#57554F]">
                                  {sub.detail}
                                </div>
                              </div>
                            </div>
                            <span className="font-mono-code text-xs text-[#8A877E]">
                              {sub.latencyMs}ms
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-xs text-[#57554F]">
                        Click &ldquo;Run diagnostics&rdquo; to verify all runtime subsystems and inspect latencies.
                      </div>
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
