const META_API_BASE = "https://graph.facebook.com/v22.0";

function extractMetaError(data: Record<string, unknown>): string {
  const error = data.error as Record<string, unknown> | undefined;
  if (!error) return "Unknown Meta API error";
  const userMsg = error.error_user_msg as string | undefined;
  const msg = error.message as string | undefined;
  const errorData = error.error_data as string | undefined;
  let result = userMsg || msg || "Unknown Meta API error";
  if (errorData) result += ` — ${errorData}`;
  return result;
}

export async function metaGet(
  endpoint: string,
  accessToken: string,
  params: Record<string, string> = {}
) {
  const url = new URL(`${META_API_BASE}${endpoint}`);
  url.searchParams.set("access_token", accessToken);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  const res = await fetch(url.toString());
  const data = await res.json();
  if (data.error) throw new Error(extractMetaError(data));
  return data;
}

export async function metaPost(
  endpoint: string,
  accessToken: string,
  body: Record<string, unknown>
) {
  const res = await fetch(`${META_API_BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, access_token: accessToken }),
  });
  const data = await res.json();
  if (data.error) throw new Error(extractMetaError(data));
  return data;
}

export async function getAdAccounts(accessToken: string) {
  const data = await metaGet("/me/adaccounts", accessToken, {
    fields: "id,name,account_id,account_status,currency",
    limit: "100",
  });
  return data.data || [];
}

export async function getCampaigns(
  adAccountId: string,
  accessToken: string
) {
  const data = await metaGet(`/${adAccountId}/campaigns`, accessToken, {
    fields: "id,name,status,objective",
    limit: "100",
  });
  return data.data || [];
}

export async function getAdSets(
  campaignId: string,
  accessToken: string
) {
  const data = await metaGet(`/${campaignId}/adsets`, accessToken, {
    fields: "id,name,status",
    limit: "100",
  });
  return data.data || [];
}

export async function getAdSetDetails(
  adSetId: string,
  accessToken: string
) {
  return metaGet(`/${adSetId}`, accessToken, {
    fields:
      "id,name,status,targeting,billing_event,optimization_goal,bid_amount,bid_strategy,daily_budget,lifetime_budget,promoted_object,destination_type,attribution_spec",
  });
}

export async function createAdSet(
  adAccountId: string,
  accessToken: string,
  {
    name,
    campaignId,
    sourceAdSetId,
  }: { name: string; campaignId: string; sourceAdSetId: string }
) {
  const source = await getAdSetDetails(sourceAdSetId, accessToken);

  const adSetData: Record<string, unknown> = {
    name,
    campaign_id: campaignId,
    status: "PAUSED",
    targeting: source.targeting,
    billing_event: source.billing_event,
    optimization_goal: source.optimization_goal,
  };

  if (source.bid_amount) adSetData.bid_amount = source.bid_amount;
  if (source.bid_strategy) adSetData.bid_strategy = source.bid_strategy;
  if (source.daily_budget) adSetData.daily_budget = source.daily_budget;
  if (source.lifetime_budget) adSetData.lifetime_budget = source.lifetime_budget;
  if (source.promoted_object) adSetData.promoted_object = source.promoted_object;
  if (source.destination_type) adSetData.destination_type = source.destination_type;
  if (source.attribution_spec) adSetData.attribution_spec = source.attribution_spec;

  return metaPost(`/${adAccountId}/adsets`, accessToken, adSetData);
}

export async function uploadImageToMeta(
  adAccountId: string,
  accessToken: string,
  imageBuffer: Buffer,
  fileName: string
) {
  // Auto-convert WebP/BMP/TIFF to JPEG (Meta doesn't accept these)
  let buffer = imageBuffer;
  let name = fileName;
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".webp") || lower.endsWith(".bmp") || lower.endsWith(".tiff") || lower.endsWith(".tif")) {
    const sharp = (await import("sharp")).default;
    buffer = await sharp(imageBuffer).jpeg({ quality: 90 }).toBuffer();
    name = fileName.replace(/\.(webp|bmp|tiff|tif)$/i, ".jpg");
  }

  const formData = new FormData();
  formData.append("access_token", accessToken);
  formData.append("filename", new Blob([new Uint8Array(buffer)]), name);

  const res = await fetch(`${META_API_BASE}/${adAccountId}/adimages`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (data.error) throw new Error(extractMetaError(data));

  const images = data.images;
  const key = Object.keys(images)[0];
  return images[key].hash as string;
}

export async function uploadVideoToMeta(
  adAccountId: string,
  accessToken: string,
  videoBuffer: Buffer,
  fileName: string
) {
  const formData = new FormData();
  formData.append("access_token", accessToken);
  formData.append("source", new Blob([new Uint8Array(videoBuffer)]), fileName);

  const res = await fetch(`${META_API_BASE}/${adAccountId}/advideos`, {
    method: "POST",
    body: formData,
  });
  const data = await res.json();
  if (data.error) throw new Error(extractMetaError(data));
  return data.id as string;
}

export async function createAdCreative(
  adAccountId: string,
  accessToken: string,
  {
    pageId,
    primaryTexts,
    headlines,
    descriptions,
    ctaType,
    websiteUrl,
    displayLink,
    mediaType,
    imageHash,
    videoId,
    thumbnailUrl,
    enhancementsEnabled,
    adName,
  }: {
    pageId: string;
    primaryTexts: string[];
    headlines: string[];
    descriptions: string[];
    ctaType: string;
    websiteUrl: string;
    displayLink?: string;
    mediaType: "image" | "video";
    imageHash?: string;
    videoId?: string;
    thumbnailUrl?: string;
    enhancementsEnabled?: boolean;
    adName?: string;
  }
) {
  const isMultiVariation =
    primaryTexts.length > 1 || headlines.length > 1 || descriptions.length > 1;

  const creativeData: Record<string, unknown> = {
    name: adName || "Bulk Upload Creative",
  };

  if (enhancementsEnabled !== undefined) {
    creativeData.degrees_of_freedom_spec = {
      creative_features_spec: {
        standard_enhancements: {
          enroll_status: enhancementsEnabled ? "OPT_IN" : "OPT_OUT",
        },
      },
    };
  }

  if (isMultiVariation) {
    // CASE 1: Multiple text variations — use asset_feed_spec
    const assetFeedSpec: Record<string, unknown> = {
      bodies: primaryTexts.map((text) => ({ text })),
      titles: headlines.map((text) => ({ text })),
      descriptions: descriptions.map((text) => ({ text })),
      call_to_action_types: [ctaType],
      link_urls: [{ website_url: websiteUrl, ...(displayLink ? { display_url: displayLink } : {}) }],
    };

    if (mediaType === "image" && imageHash) {
      assetFeedSpec.images = [{ hash: imageHash }];
      assetFeedSpec.ad_formats = ["SINGLE_IMAGE"];
    } else if (mediaType === "video" && videoId) {
      assetFeedSpec.videos = [
        { video_id: videoId, ...(thumbnailUrl ? { thumbnail_url: thumbnailUrl } : {}) },
      ];
      assetFeedSpec.ad_formats = ["SINGLE_VIDEO"];
    }

    creativeData.asset_feed_spec = assetFeedSpec;
    creativeData.object_story_spec = { page_id: pageId };
  } else {
    // CASE 2: Single text variation
    const primaryText = primaryTexts[0] || "";
    const headline = headlines[0] || "";
    const description = descriptions[0] || "";

    if (mediaType === "image" && imageHash) {
      creativeData.object_story_spec = {
        page_id: pageId,
        link_data: {
          image_hash: imageHash,
          link: websiteUrl,
          message: primaryText,
          name: headline,
          description: description,
          call_to_action: { type: ctaType },
          ...(displayLink ? { caption: displayLink } : {}),
        },
      };
    } else if (mediaType === "video" && videoId) {
      creativeData.object_story_spec = {
        page_id: pageId,
        video_data: {
          video_id: videoId,
          message: primaryText,
          title: headline,
          link_description: description,
          call_to_action: {
            type: ctaType,
            value: { link: websiteUrl },
          },
          ...(thumbnailUrl ? { image_url: thumbnailUrl } : {}),
        },
      };
    }
  }

  return metaPost(`/${adAccountId}/adcreatives`, accessToken, creativeData);
}

export async function createAd(
  adAccountId: string,
  accessToken: string,
  {
    name,
    adSetId,
    creativeId,
    status,
  }: { name: string; adSetId: string; creativeId: string; status: string }
) {
  return metaPost(`/${adAccountId}/ads`, accessToken, {
    name,
    adset_id: adSetId,
    creative: { creative_id: creativeId },
    status,
  });
}

export async function getPages(accessToken: string) {
  const data = await metaGet("/me/accounts", accessToken, {
    fields: "id,name",
    limit: "100",
  });
  return data.data || [];
}
