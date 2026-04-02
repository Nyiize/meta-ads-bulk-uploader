"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Batch {
  id: number;
  batchName: string;
  campaignName: string | null;
  adSetName: string | null;
  primaryTexts: string[] | null;
  headlines: string[] | null;
  descriptions: string[] | null;
  ctaType: string | null;
  websiteUrl: string | null;
  displayLink: string | null;
  status: string;
  adsCreated: number;
  adsErrored: number;
  errorLog: string[];
  createdAt: string;
}

const statusConfig: Record<
  string,
  { label: string; dot: string; bg: string; text: string }
> = {
  complete: {
    label: "Complete",
    dot: "bg-emerald-400",
    bg: "bg-emerald-950/30 border-emerald-900/40",
    text: "text-emerald-400",
  },
  error: {
    label: "Error",
    dot: "bg-red-400",
    bg: "bg-red-950/30 border-red-900/40",
    text: "text-red-400",
  },
  uploading: {
    label: "Uploading",
    dot: "bg-amber-400 animate-pulse",
    bg: "bg-amber-950/30 border-amber-900/40",
    text: "text-amber-400",
  },
  draft: {
    label: "Draft",
    dot: "bg-zinc-500",
    bg: "bg-zinc-800/50 border-zinc-700/40",
    text: "text-zinc-400",
  },
};

export default function HistoryPageClient() {
  const router = useRouter();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  function handleDuplicate(batch: Batch) {
    const params = new URLSearchParams();
    if (batch.primaryTexts) params.set("primaryTexts", JSON.stringify(batch.primaryTexts));
    if (batch.headlines) params.set("headlines", JSON.stringify(batch.headlines));
    if (batch.descriptions) params.set("descriptions", JSON.stringify(batch.descriptions));
    if (batch.ctaType) params.set("ctaType", batch.ctaType);
    if (batch.websiteUrl) params.set("websiteUrl", batch.websiteUrl);
    if (batch.displayLink) params.set("displayLink", batch.displayLink);
    params.set("batchName", `${batch.batchName} (copy)`);
    router.push(`/upload?${params.toString()}`);
  }

  useEffect(() => {
    fetch("/api/batch")
      .then((r) => r.json())
      .then((data) => setBatches(data.batches || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-zinc-600 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (batches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-2">
          <svg className="w-7 h-7 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold text-white mb-1">
            No uploads yet
          </h2>
          <p className="text-[13px] text-zinc-500 mb-5">
            Upload your first batch of ads to get started.
          </p>
          <Link
            href="/upload"
            className="inline-block px-5 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 transition-all"
          >
            Upload Ads
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-white mb-1">History</h1>
        <p className="text-sm text-zinc-500">
          {batches.length} batch{batches.length !== 1 ? "es" : ""}
        </p>
      </div>

      <div className="space-y-2">
        {batches.map((batch) => {
          const config = statusConfig[batch.status] || statusConfig.draft;
          return (
            <div
              key={batch.id}
              className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-5 hover:border-zinc-700/60 transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-[14px] text-white font-semibold">
                    {batch.batchName}
                  </h3>
                  {batch.campaignName && (
                    <p className="text-[12px] text-zinc-500 mt-0.5 font-mono">
                      {batch.campaignName}
                      {batch.adSetName ? ` / ${batch.adSetName}` : ""}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full border ${config.bg} ${config.text}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
                  {config.label}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-[12px]">
                  <span className="text-zinc-600">
                    {new Date(batch.createdAt).toLocaleString()}
                  </span>
                  {batch.adsCreated > 0 && (
                    <span className="text-emerald-500 font-medium">
                      {batch.adsCreated} created
                    </span>
                  )}
                  {batch.adsErrored > 0 && (
                    <span className="text-red-400 font-medium">
                      {batch.adsErrored} errors
                    </span>
                  )}
                </div>
                {(batch.status === "complete" || batch.status === "error") && (
                  <button
                    onClick={() => handleDuplicate(batch)}
                    className="text-[11px] text-zinc-500 hover:text-white px-2.5 py-1 rounded-md hover:bg-zinc-800 transition-all flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                    </svg>
                    Duplicate
                  </button>
                )}
              </div>
              {batch.errorLog && batch.errorLog.length > 0 && (
                <div className="mt-3 bg-zinc-950/60 rounded-lg p-3">
                  {batch.errorLog.map((err, i) => (
                    <p key={i} className="text-[11px] text-zinc-500 font-mono mb-0.5">
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
