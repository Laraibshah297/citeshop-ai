import { NextRequest, NextResponse } from "next/server";
import {
  handleMcpJsonRpcRequest,
  JsonRpcRequest,
  MCP_TOOLS_CATALOG,
} from "@/lib/mcp/handler";

export async function GET() {
  return NextResponse.json({
    server: "citeshop-ai-mcp-server",
    version: "1.0.0",
    protocolVersion: "2024-11-05",
    transport: ["http-json-rpc-2.0", "stdio-cli"],
    endpoint: "/api/mcp",
    tools: MCP_TOOLS_CATALOG,
  });
}

export async function POST(req: NextRequest) {
  const payload = (await req.json().catch(() => ({}))) as JsonRpcRequest;
  const response = await handleMcpJsonRpcRequest(payload);
  return NextResponse.json(response);
}
