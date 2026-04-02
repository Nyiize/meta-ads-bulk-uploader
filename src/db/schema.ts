import {
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  bigint,
} from "drizzle-orm/pg-core";

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  metaAccessToken: text("meta_access_token"),
  adAccountId: text("ad_account_id"),
  adAccountName: text("ad_account_name"),
  pageId: text("page_id"),
  pageName: text("page_name"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const uploadBatches = pgTable("upload_batches", {
  id: serial("id").primaryKey(),
  batchName: text("batch_name").notNull(),
  campaignId: text("campaign_id"),
  campaignName: text("campaign_name"),
  adSetId: text("ad_set_id"),
  adSetName: text("ad_set_name"),
  primaryTexts: jsonb("primary_texts").$type<string[]>().default([]),
  headlines: jsonb("headlines").$type<string[]>().default([]),
  descriptions: jsonb("descriptions").$type<string[]>().default([]),
  ctaType: text("cta_type").default("LEARN_MORE"),
  websiteUrl: text("website_url"),
  displayLink: text("display_link"),
  launchAsPaused: boolean("launch_as_paused").default(true),
  enhancementsEnabled: boolean("enhancements_enabled").default(false),
  status: text("status").default("draft"),
  adsCreated: integer("ads_created").default(0),
  adsErrored: integer("ads_errored").default(0),
  errorLog: jsonb("error_log").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const creatives = pgTable("creatives", {
  id: serial("id").primaryKey(),
  batchId: integer("batch_id")
    .notNull()
    .references(() => uploadBatches.id),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(), // "image" | "video"
  mimeType: text("mime_type").notNull(),
  filePath: text("file_path").notNull(),
  fileSize: bigint("file_size", { mode: "number" }),
  thumbnailPath: text("thumbnail_path"),
  adName: text("ad_name"),
  metaAdId: text("meta_ad_id"),
  metaCreativeId: text("meta_creative_id"),
  status: text("status").default("pending"),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});
