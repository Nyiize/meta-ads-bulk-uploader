export interface Creative {
  id: number;
  batchId: number;
  fileName: string;
  fileType: string;
  mimeType: string;
  filePath: string;
  fileSize: number;
  thumbnailPath: string | null;
  adName: string;
  metaAdId?: string | null;
  metaCreativeId?: string | null;
  status: string;
  errorMessage?: string | null;
}

export interface BatchData {
  batchId: number | null;
  batchName: string;
  creatives: Creative[];
  primaryTexts: string[];
  headlines: string[];
  descriptions: string[];
  ctaType: string;
  websiteUrl: string;
  displayLink: string;
  campaignId: string;
  campaignName: string;
  adSetId: string;
  adSetName: string;
  launchAsPaused: boolean;
  enhancementsEnabled: boolean;
}
