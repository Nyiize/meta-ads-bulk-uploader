import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getCampaigns } from "@/lib/meta-api";

export async function GET() {
  try {
    const rows = await db.select().from(settings).limit(1);
    if (!rows.length || !rows[0].metaAccessToken || !rows[0].adAccountId) {
      return NextResponse.json(
        { error: "Settings not configured" },
        { status: 400 }
      );
    }

    const campaigns = await getCampaigns(
      rows[0].adAccountId,
      rows[0].metaAccessToken
    );
    return NextResponse.json({ campaigns });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
