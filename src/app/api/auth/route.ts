import { NextRequest, NextResponse } from "next/server";
import { getDbState, rotateUserApiKey, saveDbState } from "@/lib/db/store";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const db = getDbState();
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const verified = verifySessionToken(token);

  const user =
    (verified && db.users.find((u) => u.id === verified.userId)) || db.users[0];

  return NextResponse.json({
    authenticated: true,
    user,
    sessionToken: signSessionToken(user),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const db = getDbState();

  if (body.action === "rotate_api_key") {
    const newKey = rotateUserApiKey(db.users[0].id);
    return NextResponse.json({
      success: true,
      apiKey: newKey,
      user: db.users[0],
    });
  }

  if (body.action === "update_profile") {
    const user = db.users[0];
    if (body.name) user.name = String(body.name).trim();
    if (body.email) user.email = String(body.email).trim();
    if (body.plan) user.plan = body.plan;
    saveDbState(db);
    return NextResponse.json({
      success: true,
      user,
      sessionToken: signSessionToken(user),
    });
  }

  // Default login / instant session
  const user = db.users[0];
  return NextResponse.json({
    success: true,
    user,
    sessionToken: signSessionToken(user),
  });
}
