import crypto from "crypto";
import { UserProfile } from "@/types/citeshop";

const JWT_SECRET = process.env.JWT_SECRET || "citeshop-ai-production-hmac-secret-2026";

export interface SessionTokenPayload {
  userId: string;
  email: string;
  name: string;
  role: UserProfile["role"];
  plan: UserProfile["plan"];
  exp: number;
}

export function hashPassword(password: string): string {
  return crypto.createHmac("sha256", JWT_SECRET).update(password).digest("hex");
}

export function generateApiKey(prefix = "cs_live"): string {
  return `${prefix}_${crypto.randomBytes(18).toString("hex")}`;
}

export function signSessionToken(user: UserProfile): string {
  const payload: SessionTokenPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    plan: user.plan,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const base64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(base64Payload)
    .digest("base64url");
  return `${base64Payload}.${signature}`;
}

export function verifySessionToken(token?: string | null): SessionTokenPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [base64Payload, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(base64Payload)
    .digest("base64url");
  if (signature !== expectedSig) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(base64Payload, "base64url").toString("utf8")
    ) as SessionTokenPayload;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}
