import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { getAdSets, createAdSet } from "@/lib/meta-api";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaignId");

    if (!campaignId) {
      return NextResponse.json(
        { error: "campaignId is required" },
        { status: 400 }
      );
    }

    const rows = await db.select().from(settings).limit(1);
    if (!rows.length || !rows[0].metaAccessToken) {
      return NextResponse.json(
        { error: "Settings not configured" },
        { status: 400 }
      );
    }

    const adSets = await getAdSets(campaignId, rows[0].metaAccessToken);
    return NextResponse.json({ adSets });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, campaignId, sourceAdSetId } = body;

    if (!name || !campaignId || !sourceAdSetId) {
      return NextResponse.json(
        { error: "name, campaignId, and sourceAdSetId are required" },
        { status: 400 }
      );
    }

    const rows = await db.select().from(settings).limit(1);
    if (!rows.length || !rows[0].metaAccessToken || !rows[0].adAccountId) {
      return NextResponse.json(
        { error: "Settings not configured" },
        { status: 400 }
      );
    }

    const result = await createAdSet(
      rows[0].adAccountId,
      rows[0].metaAccessToken,
      { name, campaignId, sourceAdSetId }
    );

    return NextResponse.json({ adSet: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
