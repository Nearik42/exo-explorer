import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getAlienById } from "@/lib/life/db";
import { detectContentType } from "@/lib/life/image-utils";

const ALIENS_DIR = path.join(process.cwd(), "data", "aliens");

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const safe = id.replace(/[^a-z0-9-]/gi, "");

  // Resolve through DB first to respect soft-deletes and custom filenames.
  let filePath: string | null = null;
  try {
    const row = getAlienById(safe, { includeDeleted: true });
    if (row?.deleted_at) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    if (row?.image_filename) {
      const safeName = row.image_filename.replace(/[^a-z0-9-_.]/gi, "");
      filePath = path.join(ALIENS_DIR, safeName);
    }
  } catch {}

  // Compatibility fallback for old storage layout without DB rows.
  if (!filePath) {
    const directPng = path.join(ALIENS_DIR, `${safe}.png`);
    if (fs.existsSync(directPng)) filePath = directPng;
  }

  if (!filePath || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  const contentType = detectContentType(buffer);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
