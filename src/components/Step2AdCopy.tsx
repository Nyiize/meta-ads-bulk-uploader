"use client";

import { useState, useRef, useEffect } from "react";
import { BatchData } from "@/lib/types";
import AdPreview from "./AdPreview";
import FindReplace from "./FindReplace";
import CsvImport from "./CsvImport";

interface Props {
  batch: BatchData;
  updateBatch: (updates: Partial<BatchData>) => void;
  onBack: () => void;
  onNext: () => void;
}

const CTA_OPTIONS = [
  "LEARN_MORE", "SHOP_NOW", "SIGN_UP", "SUBSCRIBE", "GET_OFFER",
  "ORDER_NOW", "BOOK_NOW", "CONTACT_US", "DOWNLOAD", "GET_QUOTE",
  "APPLY_NOW", "BUY_NOW", "WATCH_MORE", "SEE_MENU", "SEND_MESSAGE",
  "GET_STARTED",
];

export default function Step2AdCopy({ batch, updateBatch, onBack, onNext }: Props) {
  const [thumbUploading, setThumbUploading] = useState<number | null>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const [activeThumbId, setActiveThumbId] = useState<number | null>(null);
  const [previewCreativeIndex, setPreviewCreativeIndex] = useState(0);
  const [previewPlatform, setPreviewPlatform] = useState<"facebook" | "instagram">("facebook");
  const [pageName, setPageName] = useState("Your Page");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.settings?.pageName) setPageName(data.settings.pageName);
      })
      .catch(() => {});
  }, []);

  function updateVariation(
    field: "primaryTexts" | "headlines" | "descriptions",
    index: number,
    value: string
  ) {
    const arr = [...batch[field]];
    arr[index] = value;
    updateBatch({ [field]: arr });
  }

  function addVariation(field: "primaryTexts" | "headlines" | "descriptions") {
    if (batch[field].length >= 5) return;
    updateBatch({ [field]: [...batch[field], ""] });
  }

  function removeVariation(
    field: "primaryTexts" | "headlines" | "descriptions",
    index: number
  ) {
    if (batch[field].length <= 1) return;
    updateBatch({ [field]: batch[field].filter((_, i) => i !== index) });
  }

  async function updateAdName(id: number, adName: string) {
    const updatedCreatives = batch.creatives.map((c) =>
      c.id === id ? { ...c, adName } : c
    );
    updateBatch({ creatives: updatedCreatives });
    await fetch("/api/creative", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, adName }),
    });
  }

  async function uploadThumbnail(creativeId: number, file: File) {
    setThumbUploading(creativeId);
    try {
      const formData = new FormData();
      formData.append("creativeId", creativeId.toString());
      formData.append("thumbnail", file);
      const res = await fetch("/api/creative/thumbnail", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        const updatedCreatives = batch.creatives.map((c) =>
          c.id === creativeId ? { ...c, thumbnailPath: data.thumbnailPath } : c
        );
        updateBatch({ creatives: updatedCreatives });
      }
    } finally {
      setThumbUploading(null);
    }
  }

  function handleFindReplace(find: string, replace: string): number {
    let count = 0;
    const replaceInArray = (arr: string[]) =>
      arr.map((s) => {
        const regex = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
        const matches = s.match(regex);
        if (matches) count += matches.length;
        return s.replace(regex, replace);
      });

    const newPrimaryTexts = replaceInArray(batch.primaryTexts);
    const newHeadlines = replaceInArray(batch.headlines);
    const newDescriptions = replaceInArray(batch.descriptions);
    const newCreatives = batch.creatives.map((c) => {
      const regex = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      const matches = c.adName.match(regex);
      if (matches) count += matches.length;
      return { ...c, adName: c.adName.replace(regex, replace) };
    });

    updateBatch({
      primaryTexts: newPrimaryTexts,
      headlines: newHeadlines,
      descriptions: newDescriptions,
      creatives: newCreatives,
    });

    // Persist ad name changes to DB
    newCreatives.forEach((c) => {
      fetch("/api/creative", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: c.id, adName: c.adName }),
      });
    });

    return count;
  }

  const canProceed =
    batch.primaryTexts.some((t) => t.trim()) &&
    batch.headlines.some((t) => t.trim()) &&
    batch.websiteUrl.trim();

  const currentCreative = batch.creatives[previewCreativeIndex];
  const mediaSrc = currentCreative
    ? `/api/files/${batch.batchId}/${currentCreative.fileName}`
    : undefined;

  return (
    <div className="flex gap-8 items-start">
      {/* Form Column */}
      <div className="flex-1 min-w-0">
        {/* Creatives Summary */}
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold text-zinc-400">
              Uploaded Creatives
            </h3>
            <span className="text-[11px] font-medium text-zinc-600 bg-zinc-800 px-2 py-0.5 rounded-md">
              {batch.creatives.length} files
            </span>
          </div>
          <div className="space-y-1.5">
            {batch.creatives.map((creative, idx) => (
              <div
                key={creative.id}
                onClick={() => setPreviewCreativeIndex(idx)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 cursor-pointer transition-all ${
                  idx === previewCreativeIndex
                    ? "bg-white/5 border border-zinc-700"
                    : "bg-zinc-950/60 border border-transparent hover:bg-zinc-950/80"
                }`}
              >
                {/* Thumbnail */}
                <div className="w-10 h-10 rounded-md overflow-hidden bg-zinc-800 shrink-0">
                  {creative.fileType === "image" ? (
                    <img
                      src={`/api/files/${batch.batchId}/${creative.fileName}`}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-purple-950/40">
                      <svg className="w-4 h-4 text-purple-400" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={creative.adName}
                    onChange={(e) => updateAdName(creative.id, e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full bg-transparent border-none text-[13px] text-white focus:outline-none focus:bg-zinc-900 focus:border focus:border-zinc-700 rounded px-1 -mx-1"
                    placeholder="Ad name"
                  />
                  <p className="text-[10px] text-zinc-600 truncate px-1">{creative.fileName}</p>
                </div>
                {creative.fileType === "video" && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveThumbId(creative.id);
                      thumbInputRef.current?.click();
                    }}
                    disabled={thumbUploading === creative.id}
                    className={`text-[11px] px-2.5 py-1.5 rounded-md font-medium transition-colors shrink-0 ${
                      creative.thumbnailPath
                        ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/40"
                        : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                    }`}
                  >
                    {thumbUploading === creative.id
                      ? "..."
                      : creative.thumbnailPath
                      ? "Thumb"
                      : "+ Thumb"}
                  </button>
                )}
              </div>
            ))}
          </div>
          <input
            ref={thumbInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0] && activeThumbId) {
                uploadThumbnail(activeThumbId, e.target.files[0]);
              }
            }}
          />
        </div>

        {/* Tools Row */}
        <div className="flex items-center gap-4 mb-4">
          <FindReplace onReplace={handleFindReplace} />
          <CsvImport
            onImport={(data) => {
              const updates: Partial<BatchData> = {};
              if (data.primaryTexts) updates.primaryTexts = data.primaryTexts;
              if (data.headlines) updates.headlines = data.headlines;
              if (data.descriptions) updates.descriptions = data.descriptions;
              updateBatch(updates);
            }}
          />
        </div>

        {/* Primary Text */}
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Primary Text</h3>
            <span className="text-[11px] text-zinc-600">
              Meta rotates automatically
            </span>
          </div>
          {batch.primaryTexts.map((text, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <textarea
                value={text}
                onChange={(e) =>
                  updateVariation("primaryTexts", i, e.target.value)
                }
                rows={2}
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600 resize-none"
                placeholder={`Primary text ${i + 1}`}
              />
              {batch.primaryTexts.length > 1 && (
                <button
                  onClick={() => removeVariation("primaryTexts", i)}
                  className="text-zinc-600 hover:text-red-400 px-2 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {batch.primaryTexts.length < 5 && (
            <button
              onClick={() => addVariation("primaryTexts")}
              className="text-[13px] text-zinc-500 hover:text-white mt-1 transition-colors"
            >
              + Add variation
            </button>
          )}
        </div>

        {/* Headlines */}
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
          <h3 className="text-sm font-semibold text-white mb-3">Headlines</h3>
          {batch.headlines.map((text, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                type="text"
                value={text}
                onChange={(e) => updateVariation("headlines", i, e.target.value)}
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                placeholder={`Headline ${i + 1}`}
              />
              {batch.headlines.length > 1 && (
                <button
                  onClick={() => removeVariation("headlines", i)}
                  className="text-zinc-600 hover:text-red-400 px-2 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {batch.headlines.length < 5 && (
            <button
              onClick={() => addVariation("headlines")}
              className="text-[13px] text-zinc-500 hover:text-white mt-1 transition-colors"
            >
              + Add variation
            </button>
          )}
        </div>

        {/* Descriptions */}
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
          <h3 className="text-sm font-semibold text-white mb-3">Descriptions</h3>
          {batch.descriptions.map((text, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <input
                type="text"
                value={text}
                onChange={(e) =>
                  updateVariation("descriptions", i, e.target.value)
                }
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                placeholder={`Description ${i + 1}`}
              />
              {batch.descriptions.length > 1 && (
                <button
                  onClick={() => removeVariation("descriptions", i)}
                  className="text-zinc-600 hover:text-red-400 px-2 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {batch.descriptions.length < 5 && (
            <button
              onClick={() => addVariation("descriptions")}
              className="text-[13px] text-zinc-500 hover:text-white mt-1 transition-colors"
            >
              + Add variation
            </button>
          )}
        </div>

        {/* Destination & CTA */}
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-6">
          <h3 className="text-sm font-semibold text-white mb-3">
            Destination & CTA
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
                Website URL
              </label>
              <input
                type="url"
                value={batch.websiteUrl}
                onChange={(e) => updateBatch({ websiteUrl: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
                Display Link (optional)
              </label>
              <input
                type="text"
                value={batch.displayLink}
                onChange={(e) => updateBatch({ displayLink: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                placeholder="example.com"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
                Call to Action
              </label>
              <select
                value={batch.ctaType}
                onChange={(e) => updateBatch({ ctaType: e.target.value })}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
              >
                {CTA_OPTIONS.map((cta) => (
                  <option key={cta} value={cta}>
                    {cta.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="px-5 py-3 bg-zinc-900 border border-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-800 transition-all"
          >
            Back
          </button>
          <button
            onClick={onNext}
            disabled={!canProceed}
            className="flex-1 px-5 py-3 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            Continue to Campaign
          </button>
        </div>
      </div>

      {/* Preview Column */}
      <div className="sticky top-10 shrink-0 hidden xl:block">
        {/* Platform Toggle */}
        <div className="flex items-center gap-1 mb-4 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
          {(["facebook", "instagram"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPreviewPlatform(p)}
              className={`flex-1 px-3 py-1.5 text-[12px] font-medium rounded-md transition-all ${
                previewPlatform === p
                  ? "bg-white text-black"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {p === "facebook" ? "Facebook" : "Instagram"}
            </button>
          ))}
        </div>

        {/* Creative Selector */}
        {batch.creatives.length > 1 && (
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() =>
                setPreviewCreativeIndex((i) =>
                  i > 0 ? i - 1 : batch.creatives.length - 1
                )
              }
              className="text-zinc-500 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            <span className="text-[11px] text-zinc-500">
              {previewCreativeIndex + 1} / {batch.creatives.length}
            </span>
            <button
              onClick={() =>
                setPreviewCreativeIndex((i) =>
                  i < batch.creatives.length - 1 ? i + 1 : 0
                )
              }
              className="text-zinc-500 hover:text-white transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>
        )}

        <AdPreview
          pageName={pageName}
          primaryText={batch.primaryTexts[0] || ""}
          headline={batch.headlines[0] || ""}
          description={batch.descriptions[0] || ""}
          ctaType={batch.ctaType}
          websiteUrl={batch.websiteUrl}
          displayLink={batch.displayLink}
          mediaType={(currentCreative?.fileType as "image" | "video") || "image"}
          mediaSrc={mediaSrc}
          platform={previewPlatform}
        />

        <p className="text-[10px] text-zinc-600 text-center mt-3">
          Live preview — updates as you type
        </p>
      </div>
    </div>
  );
}
