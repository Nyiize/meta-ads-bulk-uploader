import { NextResponse } from "next/server";
import { db } from "@/db";
import { creatives } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const batchCreatives = await db
      .select()
      .from(creatives)
      .where(eq(creatives.batchId, parseInt(id)));

    return NextResponse.json({ creatives: batchCreatives });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
