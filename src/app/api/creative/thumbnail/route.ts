import { NextResponse } from "next/server";
import { db } from "@/db";
import { creatives } from "@/db/schema";
import { eq } from "drizzle-orm";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const creativeId = formData.get("creativeId") as string;
    const file = formData.get("thumbnail") as File;

    if (!creativeId || !file) {
      return NextResponse.json(
        { error: "creativeId and thumbnail are required" },
        { status: 400 }
      );
    }

    const thumbDir = path.join(process.cwd(), "uploads", "thumbnails");
    await mkdir(thumbDir, { recursive: true });

    const fileName = `thumb_${creativeId}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const filePath = path.join(thumbDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    await db
      .update(creatives)
      .set({ thumbnailPath: filePath })
      .where(eq(creatives.id, parseInt(creativeId)));

    return NextResponse.json({ success: true, thumbnailPath: filePath });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
