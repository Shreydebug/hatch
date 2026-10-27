import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  if (!isDbConfigured()) {
    return NextResponse.json(
      {
        status: "degraded",
        database: "not_configured",
        storage: process.env.S3_BUCKET ? "s3" : "local",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        storage: process.env.S3_BUCKET ? "s3" : "local",
        time: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
