"use client";

import { useState } from "react";

interface FindReplaceProps {
  onReplace: (find: string, replace: string) => number;
}

export default function FindReplace({ onReplace }: FindReplaceProps) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [result, setResult] = useState<{ count: number; visible: boolean }>({
    count: 0,
    visible: false,
  });

  function handleReplace() {
    if (!find) return;
    const count = onReplace(find, replace);
    setResult({ count, visible: true });
    setTimeout(() => setResult((r) => ({ ...r, visible: false })), 3000);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-[12px] text-zinc-500 hover:text-white transition-colors"
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
          />
        </svg>
        Find & Replace
      </button>
    );
  }

  return (
    <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13px] font-semibold text-white flex items-center gap-2">
          <svg
            className="w-4 h-4 text-zinc-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
          Find & Replace
        </h3>
        <button
          onClick={() => setOpen(false)}
          className="text-zinc-600 hover:text-white transition-colors"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="block text-[10px] font-medium text-zinc-500 mb-1 uppercase tracking-wide">
            Find
          </label>
          <input
            type="text"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Search text..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
          />
        </div>
        <div className="flex-1">
          <label className="block text-[10px] font-medium text-zinc-500 mb-1 uppercase tracking-wide">
            Replace with
          </label>
          <input
            type="text"
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
            placeholder="Replacement..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-[13px] text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
          />
        </div>
        <button
          onClick={handleReplace}
          disabled={!find}
          className="px-4 py-2 bg-white text-black text-[13px] font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all shrink-0"
        >
          Replace All
        </button>
      </div>
      {result.visible && (
        <p className="text-[11px] mt-2 text-zinc-400">
          {result.count > 0 ? (
            <span className="text-emerald-400">
              Replaced {result.count} occurrence{result.count !== 1 ? "s" : ""}
            </span>
          ) : (
            <span className="text-zinc-500">No matches found</span>
          )}
        </p>
      )}
    </div>
  );
}
