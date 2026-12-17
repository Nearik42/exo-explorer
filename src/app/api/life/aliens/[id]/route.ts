import { NextRequest, NextResponse } from "next/server";
import { getAlienById, softDeleteAlien } from "@/lib/life/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const safe = id.replace(/[^a-z0-9-]/gi, "");
    const alien = getAlienById(safe);
    if (!alien) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(alien);
  } catch (error) {
    console.error("api/life/aliens/[id] GET failed:", error);
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const configuredToken = process.env.ALIEN_DELETE_TOKEN?.trim();
  if (!configuredToken) {
    return NextResponse.json(
      { error: "delete_not_configured", message: "Set ALIEN_DELETE_TOKEN to enable owner-controlled deletes." },
      { status: 501 }
    );
  }

  const providedToken = (req.headers.get("x-alien-delete-token") || "").trim();
  if (!providedToken || providedToken !== configuredToken) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const safe = id.replace(/[^a-z0-9-]/gi, "");
    const deleted = softDeleteAlien(safe);
    if (!deleted) return NextResponse.json({ error: "not_found_or_deleted" }, { status: 404 });
    return NextResponse.json({ ok: true, id: safe });
  } catch (error) {
    console.error("api/life/aliens/[id] DELETE failed:", error);
    return NextResponse.json({ error: "database_unavailable" }, { status: 503 });
  }
}
