import { NextResponse } from "next/server";
import { db } from "@/db";
import { settings, uploadBatches, creatives } from "@/db/schema";
import { eq } from "drizzle-orm";
import { readFile } from "fs/promises";
import {
  uploadImageToMeta,
  uploadVideoToMeta,
  createAdCreative,
  createAd,
} from "@/lib/meta-api";

export async function POST(request: Request) {
  try {
    const { batchId, adSetMap } = await request.json();
    // adSetMap is optional: { [creativeId]: adSetId } for bulk ad set mode

    if (!batchId) {
      return NextResponse.json({ error: "batchId is required" }, { status: 400 });
    }

    // Load settings
    const settingsRows = await db.select().from(settings).limit(1);
    if (!settingsRows.length) {
      return NextResponse.json({ error: "Settings not configured" }, { status: 400 });
    }
    const s = settingsRows[0];
    if (!s.metaAccessToken || !s.adAccountId || !s.pageId) {
      return NextResponse.json(
        { error: "Missing token, ad account, or page in settings" },
        { status: 400 }
      );
    }

    // Load batch
    const batchRows = await db
      .select()
      .from(uploadBatches)
      .where(eq(uploadBatches.id, batchId))
      .limit(1);
    if (!batchRows.length) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }
    const batch = batchRows[0];

    if (!batch.adSetId || !batch.websiteUrl) {
      return NextResponse.json(
        { error: "Batch missing ad set or website URL" },
        { status: 400 }
      );
    }

    const primaryTexts = (batch.primaryTexts || []) as string[];
    const headlines = (batch.headlines || []) as string[];
    const descriptions = (batch.descriptions || []) as string[];

    if (!primaryTexts.length || !headlines.length) {
      return NextResponse.json(
        { error: "Batch missing primary texts or headlines" },
        { status: 400 }
      );
    }

    // Update status to uploading
    await db
      .update(uploadBatches)
      .set({ status: "uploading", updatedAt: new Date() })
      .where(eq(uploadBatches.id, batchId));

    // Load creatives
    const batchCreatives = await db
      .select()
      .from(creatives)
      .where(eq(creatives.batchId, batchId));

    let adsCreated = 0;
    let adsErrored = 0;
    const errorLog: string[] = [];

    for (const creative of batchCreatives) {
      try {
        // Read file
        const fileBuffer = await readFile(creative.filePath);

        let imageHash: string | undefined;
        let videoId: string | undefined;
        let thumbnailUrl: string | undefined;

        if (creative.fileType === "image") {
          imageHash = await uploadImageToMeta(
            s.adAccountId!,
            s.metaAccessToken!,
            fileBuffer,
            creative.fileName
          );
        } else {
          videoId = await uploadVideoToMeta(
            s.adAccountId!,
            s.metaAccessToken!,
            fileBuffer,
            creative.fileName
          );

          // Upload custom thumbnail if exists
          if (creative.thumbnailPath) {
            const thumbBuffer = await readFile(creative.thumbnailPath);
            const thumbHash = await uploadImageToMeta(
              s.adAccountId!,
              s.metaAccessToken!,
              thumbBuffer,
              "thumbnail.jpg"
            );
            // For video thumbnails we need the URL, not hash
            // Meta returns the thumbnail URL after upload
            thumbnailUrl = `https://graph.facebook.com/v22.0/${s.adAccountId}/adimages?hashes=["${thumbHash}"]`;
          }
        }

        // Create ad creative
        const creativeResult = await createAdCreative(
          s.adAccountId!,
          s.metaAccessToken!,
          {
            pageId: s.pageId!,
            primaryTexts,
            headlines,
            descriptions,
            ctaType: batch.ctaType || "LEARN_MORE",
            websiteUrl: batch.websiteUrl!,
            displayLink: batch.displayLink || undefined,
            mediaType: creative.fileType as "image" | "video",
            imageHash,
            videoId,
            thumbnailUrl,
            enhancementsEnabled: batch.enhancementsEnabled || false,
            adName: creative.adName || creative.fileName,
          }
        );

        // Create ad — use per-creative ad set if bulk mode, else batch default
        const creativeAdSetId =
          (adSetMap && adSetMap[creative.id.toString()]) || batch.adSetId!;

        const adResult = await createAd(
          s.adAccountId!,
          s.metaAccessToken!,
          {
            name: creative.adName || creative.fileName,
            adSetId: creativeAdSetId,
            creativeId: creativeResult.id,
            status: batch.launchAsPaused ? "PAUSED" : "ACTIVE",
          }
        );

        // Update creative record
        await db
          .update(creatives)
          .set({
            metaAdId: adResult.id,
            metaCreativeId: creativeResult.id,
            status: "created",
          })
          .where(eq(creatives.id, creative.id));

        adsCreated++;
      } catch (error: unknown) {
        adsErrored++;
        const msg = error instanceof Error ? error.message : "Unknown error";
        const errorEntry = `${creative.fileName}: ${msg}`;
        errorLog.push(errorEntry);

        await db
          .update(creatives)
          .set({ status: "error", errorMessage: msg })
          .where(eq(creatives.id, creative.id));
      }
    }

    // Update batch with results
    const finalStatus = adsErrored === batchCreatives.length ? "error" : "complete";
    await db
      .update(uploadBatches)
      .set({
        status: finalStatus,
        adsCreated,
        adsErrored,
        errorLog,
        updatedAt: new Date(),
      })
      .where(eq(uploadBatches.id, batchId));

    return NextResponse.json({ adsCreated, adsErrored, errorLog });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
