import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings } from "@/db/schema";

const META_API_BASE = "https://graph.facebook.com/v22.0";

export async function GET() {
  try {
    const rows = await db.select().from(settings).limit(1);
    if (!rows.length || !rows[0].metaAccessToken) {
      return NextResponse.json(
        { error: "No access token configured" },
        { status: 400 }
      );
    }

    const token = rows[0].metaAccessToken;
    const url = `${META_API_BASE}/me/adaccounts?fields=id,name,account_id,account_status,currency&access_token=${token}&limit=100`;
    const res = await fetch(url);
    const data = await res.json();

    if (data.error) {
      return NextResponse.json(
        { error: data.error.error_user_msg || data.error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({ accounts: data.data || [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
