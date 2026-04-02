"use client";

import { useState } from "react";

interface AdPreviewProps {
  pageName: string;
  primaryText: string;
  headline: string;
  description: string;
  ctaType: string;
  websiteUrl: string;
  displayLink: string;
  mediaType: "image" | "video";
  mediaSrc?: string; // object URL or path
  platform: "facebook" | "instagram";
}

function truncateWithSeeMore(text: string, limit: number) {
  if (text.length <= limit) return { text, truncated: false };
  return { text: text.slice(0, limit).trimEnd(), truncated: true };
}

function formatCta(cta: string) {
  return cta.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bUrl\b/, "URL");
}

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace("www.", "");
  } catch {
    return url;
  }
}

export default function AdPreview({
  pageName,
  primaryText,
  headline,
  description,
  ctaType,
  websiteUrl,
  displayLink,
  mediaType,
  mediaSrc,
  platform,
}: AdPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  const primary = truncateWithSeeMore(primaryText, 125);
  const headlineTrunc = headline.length > 40 ? headline.slice(0, 40) + "..." : headline;
  const descTrunc = description.length > 30 ? description.slice(0, 30) + "..." : description;
  const domain = displayLink || getDomain(websiteUrl);

  return (
    <div className="w-[360px] bg-[#242526] rounded-lg overflow-hidden border border-[#3a3b3c] text-[#e4e6eb] font-sans shadow-2xl">
      {/* Header — Page Info */}
      <div className="flex items-center gap-2.5 px-3 pt-3 pb-2">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-500 to-zinc-700 flex items-center justify-center text-white text-xs font-bold shrink-0">
          {pageName ? pageName.charAt(0).toUpperCase() : "P"}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-[#e4e6eb] leading-tight">
            {pageName || "Your Page"}
          </p>
          <div className="flex items-center gap-1 text-[12px] text-[#b0b3b8]">
            <span>Sponsored</span>
            <span>·</span>
            <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0a8 8 0 1 0 0 16A8 8 0 0 0 8 0zm3.8 5.3-4.5 6a.7.7 0 0 1-1 .1L3.8 9.2a.7.7 0 1 1 .9-1l2 1.7 4-5.3a.7.7 0 1 1 1.1.8z" />
            </svg>
          </div>
        </div>
        <button className="text-[#b0b3b8] p-1">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
          </svg>
        </button>
      </div>

      {/* Primary Text */}
      {primaryText && (
        <div className="px-3 pb-2">
          <p className="text-[14px] leading-[1.35] text-[#e4e6eb] whitespace-pre-wrap">
            {expanded ? primaryText : primary.text}
            {!expanded && primary.truncated && (
              <>
                {"... "}
                <button
                  onClick={() => setExpanded(true)}
                  className="text-[#b0b3b8] hover:underline text-[14px]"
                >
                  See more
                </button>
              </>
            )}
          </p>
        </div>
      )}

      {/* Media Area */}
      <div className="w-full aspect-square bg-[#18191a] relative overflow-hidden">
        {mediaSrc ? (
          mediaType === "video" ? (
            <div className="w-full h-full flex items-center justify-center relative">
              <video
                src={mediaSrc}
                className="w-full h-full object-cover"
                muted
                playsInline
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-14 h-14 bg-black/60 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>
            </div>
          ) : (
            <img
              src={mediaSrc}
              alt="Ad creative"
              className="w-full h-full object-cover"
            />
          )
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#b0b3b8]">
            <svg className="w-16 h-16 mb-2 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={0.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
            <span className="text-[12px] opacity-40">Your creative here</span>
          </div>
        )}
      </div>

      {/* Link Info + CTA */}
      <div className="bg-[#3a3b3c]/40 px-3 py-2.5 flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          {domain && (
            <p className="text-[12px] text-[#b0b3b8] uppercase tracking-wide truncate">
              {domain}
            </p>
          )}
          <p className="text-[15px] font-semibold text-[#e4e6eb] leading-tight truncate">
            {headlineTrunc || "Headline"}
          </p>
          {description && (
            <p className="text-[13px] text-[#b0b3b8] truncate">
              {descTrunc}
            </p>
          )}
        </div>
        <button className="shrink-0 px-4 py-2 bg-[#4a4b4d] hover:bg-[#5a5b5d] text-[#e4e6eb] text-[13px] font-semibold rounded-md transition-colors whitespace-nowrap">
          {formatCta(ctaType)}
        </button>
      </div>

      {/* Engagement Bar */}
      <div className="px-3 py-1.5 border-t border-[#3a3b3c]/60">
        <div className="flex items-center justify-between text-[#b0b3b8]">
          <div className="flex items-center gap-1">
            <div className="flex -space-x-0.5">
              <span className="w-[18px] h-[18px] rounded-full bg-blue-500 flex items-center justify-center text-[10px]">👍</span>
              <span className="w-[18px] h-[18px] rounded-full bg-red-500 flex items-center justify-center text-[10px]">❤️</span>
            </div>
            <span className="text-[13px] ml-1">128</span>
          </div>
          <span className="text-[13px]">24 comments · 8 shares</span>
        </div>
      </div>

      <div className="px-3 py-1 border-t border-[#3a3b3c]/60 flex justify-around">
        {[
          { icon: "👍", label: "Like" },
          { icon: "💬", label: "Comment" },
          { icon: "↗️", label: "Share" },
        ].map((action) => (
          <button
            key={action.label}
            className="flex items-center gap-1.5 py-2 px-4 text-[#b0b3b8] text-[13px] font-semibold hover:bg-[#3a3b3c]/40 rounded-md transition-colors"
          >
            <span className="text-[15px]">{action.icon}</span>
            {action.label}
          </button>
        ))}
      </div>

      {/* Platform Badge */}
      <div className="px-3 py-1.5 border-t border-[#3a3b3c]/30 text-center">
        <span className="text-[10px] text-[#686a6e] uppercase tracking-wider font-medium">
          {platform === "instagram" ? "Instagram Feed" : "Facebook Feed"} Preview
        </span>
      </div>
    </div>
  );
}
