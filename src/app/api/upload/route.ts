import { NextResponse } from "next/server";
import { db } from "@/db";
import { creatives } from "@/db/schema";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function getAdNameFromFilename(filename: string): string {
  return path.parse(filename).name.replace(/[_-]/g, " ").trim();
}

function getFileType(mimeType: string): "image" | "video" {
  return mimeType.startsWith("video/") ? "video" : "image";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const batchId = formData.get("batchId") as string;

    if (!batchId) {
      return NextResponse.json({ error: "batchId is required" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "uploads", batchId);
    await mkdir(uploadDir, { recursive: true });

    const files = formData.getAll("files") as File[];
    const results = [];

    for (const file of files) {
      const sanitized = sanitizeFilename(file.name);
      const filePath = path.join(uploadDir, sanitized);
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(filePath, buffer);

      const fileType = getFileType(file.type);
      const adName = getAdNameFromFilename(file.name);

      const [record] = await db
        .insert(creatives)
        .values({
          batchId: parseInt(batchId),
          fileName: sanitized,
          fileType,
          mimeType: file.type,
          filePath,
          fileSize: file.size,
          adName,
          status: "pending",
        })
        .returning();

      results.push(record);
    }

    return NextResponse.json({ creatives: results });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
