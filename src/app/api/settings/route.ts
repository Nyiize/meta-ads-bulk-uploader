import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db.select().from(settings).limit(1);
    if (rows.length === 0) {
      return NextResponse.json({ settings: null });
    }
    const s = rows[0];
    return NextResponse.json({
      settings: {
        id: s.id,
        hasToken: !!s.metaAccessToken,
        tokenPreview: s.metaAccessToken
          ? "..." + s.metaAccessToken.slice(-8)
          : null,
        adAccountId: s.adAccountId,
        adAccountName: s.adAccountName,
        pageId: s.pageId,
        pageName: s.pageName,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { metaAccessToken, adAccountId, adAccountName, pageId, pageName } =
      body;

    const existing = await db.select().from(settings).limit(1);

    if (existing.length === 0) {
      await db.insert(settings).values({
        metaAccessToken,
        adAccountId,
        adAccountName,
        pageId,
        pageName,
        updatedAt: new Date(),
      });
    } else {
      const updateData: Record<string, unknown> = { updatedAt: new Date() };
      if (metaAccessToken !== undefined)
        updateData.metaAccessToken = metaAccessToken;
      if (adAccountId !== undefined) updateData.adAccountId = adAccountId;
      if (adAccountName !== undefined) updateData.adAccountName = adAccountName;
      if (pageId !== undefined) updateData.pageId = pageId;
      if (pageName !== undefined) updateData.pageName = pageName;

      await db
        .update(settings)
        .set(updateData)
        .where(eq(settings.id, existing[0].id));
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
