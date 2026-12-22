import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { isGitHubConfigured } from "@/lib/github";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID?.trim() &&
      process.env.R2_ACCESS_KEY_ID?.trim() &&
      process.env.R2_SECRET_ACCESS_KEY?.trim() &&
      process.env.R2_BUCKET_NAME?.trim() &&
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL?.trim()
  );
}

function isAuthConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_PASSWORD?.trim() &&
      (process.env.SESSION_SECRET?.trim().length ?? 0) >= 16
  );
}

/**
 * GET /api/health
 * Lightweight deployment health probe. Returns only basic status publicly, and
 * reveals boolean integration readiness checks when an authenticated admin requests it.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const session = await getAdminSession(request);

  if (!session) {
    return NextResponse.json(
      {
        status: "ok",
        runtime: "nodejs",
        timestamp: new Date().toISOString(),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json(
    {
      status: "ok",
      runtime: "nodejs",
      timestamp: new Date().toISOString(),
      configured: {
        auth: isAuthConfigured(),
        github: isGitHubConfigured(),
        r2: isR2Configured(),
        dataBranch: process.env.GITHUB_DATA_BRANCH?.trim() || process.env.GITHUB_BRANCH?.trim() || "main",
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
