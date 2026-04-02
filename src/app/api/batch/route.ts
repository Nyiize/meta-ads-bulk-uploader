import { NextResponse } from "next/server";
import { db } from "@/db";
import { uploadBatches } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const batches = await db
      .select()
      .from(uploadBatches)
      .orderBy(uploadBatches.createdAt);
    // Reverse for newest first (drizzle doesn't have .desc() on all dialects easily)
    return NextResponse.json({ batches: batches.reverse() });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { batchName } = body;

    const [batch] = await db
      .insert(uploadBatches)
      .values({
        batchName: batchName || `Batch ${new Date().toLocaleDateString()}`,
        status: "draft",
      })
      .returning();

    return NextResponse.json({ batch });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await db
      .update(uploadBatches)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(uploadBatches.id, id));

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
