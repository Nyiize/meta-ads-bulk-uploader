"use client";

import { useRef, useState } from "react";

interface CsvImportProps {
  onImport: (data: {
    primaryTexts?: string[];
    headlines?: string[];
    descriptions?: string[];
  }) => void;
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let inQuotes = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === "," || char === ";" || char === "\t") {
        row.push(current.trim());
        current = "";
      } else if (char === "\n" || (char === "\r" && next === "\n")) {
        row.push(current.trim());
        if (row.some((c) => c)) rows.push(row);
        row = [];
        current = "";
        if (char === "\r") i++;
      } else {
        current += char;
      }
    }
  }
  row.push(current.trim());
  if (row.some((c) => c)) rows.push(row);
  return rows;
}

export default function CsvImport({ onImport }: CsvImportProps) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<{
    primaryTexts: string[];
    headlines: string[];
    descriptions: string[];
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFile(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const rows = parseCSV(text);
      if (rows.length === 0) return;

      const header = rows[0].map((h) => h.toLowerCase().trim());
      const primaryIdx = header.findIndex((h) =>
        ["primary text", "primary_text", "primarytext", "text", "body", "message"].includes(h)
      );
      const headlineIdx = header.findIndex((h) =>
        ["headline", "title", "name", "heading"].includes(h)
      );
      const descIdx = header.findIndex((h) =>
        ["description", "desc", "link_description", "link description"].includes(h)
      );

      const hasHeaders = primaryIdx >= 0 || headlineIdx >= 0 || descIdx >= 0;
      const dataRows = hasHeaders ? rows.slice(1) : rows;

      const result = {
        primaryTexts: [] as string[],
        headlines: [] as string[],
        descriptions: [] as string[],
      };

      if (hasHeaders) {
        for (const row of dataRows) {
          if (primaryIdx >= 0 && row[primaryIdx]) result.primaryTexts.push(row[primaryIdx]);
          if (headlineIdx >= 0 && row[headlineIdx]) result.headlines.push(row[headlineIdx]);
          if (descIdx >= 0 && row[descIdx]) result.descriptions.push(row[descIdx]);
        }
      } else {
        // Single column = primary texts
        for (const row of dataRows) {
          if (row[0]) result.primaryTexts.push(row[0]);
          if (row[1]) result.headlines.push(row[1]);
          if (row[2]) result.descriptions.push(row[2]);
        }
      }

      setPreview(result);
    };
    reader.readAsText(file);
  }

  function handleConfirm() {
    if (!preview) return;
    const data: { primaryTexts?: string[]; headlines?: string[]; descriptions?: string[] } = {};
    if (preview.primaryTexts.length) data.primaryTexts = preview.primaryTexts.slice(0, 5);
    if (preview.headlines.length) data.headlines = preview.headlines.slice(0, 5);
    if (preview.descriptions.length) data.descriptions = preview.descriptions.slice(0, 5);
    onImport(data);
    setPreview(null);
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-[12px] text-zinc-500 hover:text-white transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
        Import CSV
      </button>
    );
  }

  return (
    <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[13px] font-semibold text-white flex items-center gap-2">
          <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          Import from CSV
        </h3>
        <button
          onClick={() => { setOpen(false); setPreview(null); }}
          className="text-zinc-600 hover:text-white transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {!preview ? (
        <div>
          <div
            onClick={() => fileRef.current?.click()}
            className="border border-dashed border-zinc-700 rounded-lg p-6 text-center cursor-pointer hover:border-zinc-500 transition-colors"
          >
            <p className="text-[13px] text-zinc-400 mb-1">Drop a CSV or click to browse</p>
            <p className="text-[11px] text-zinc-600">
              Columns: primary text, headline, description (max 5 each)
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFile(e.target.files[0]);
            }}
          />
          <div className="mt-3 bg-zinc-950/60 rounded-lg p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 mb-1.5">Expected format</p>
            <pre className="text-[11px] text-zinc-500 font-mono leading-relaxed">
{`primary text,headline,description
"Check out our sale!",Shop Now,Best deals today
"Limited offer 🔥",Save 50%,Don't miss out`}
            </pre>
          </div>
        </div>
      ) : (
        <div>
          <div className="space-y-2 mb-4">
            {preview.primaryTexts.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-zinc-400 mb-1">
                  Primary Texts ({Math.min(preview.primaryTexts.length, 5)}{preview.primaryTexts.length > 5 ? ` of ${preview.primaryTexts.length} — max 5` : ""})
                </p>
                {preview.primaryTexts.slice(0, 5).map((t, i) => (
                  <p key={i} className="text-[12px] text-zinc-300 truncate bg-zinc-950/60 rounded px-2.5 py-1.5 mb-1">
                    {t}
                  </p>
                ))}
              </div>
            )}
            {preview.headlines.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-zinc-400 mb-1">
                  Headlines ({Math.min(preview.headlines.length, 5)}{preview.headlines.length > 5 ? ` of ${preview.headlines.length} — max 5` : ""})
                </p>
                {preview.headlines.slice(0, 5).map((t, i) => (
                  <p key={i} className="text-[12px] text-zinc-300 truncate bg-zinc-950/60 rounded px-2.5 py-1.5 mb-1">
                    {t}
                  </p>
                ))}
              </div>
            )}
            {preview.descriptions.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-zinc-400 mb-1">
                  Descriptions ({Math.min(preview.descriptions.length, 5)}{preview.descriptions.length > 5 ? ` of ${preview.descriptions.length} — max 5` : ""})
                </p>
                {preview.descriptions.slice(0, 5).map((t, i) => (
                  <p key={i} className="text-[12px] text-zinc-300 truncate bg-zinc-950/60 rounded px-2.5 py-1.5 mb-1">
                    {t}
                  </p>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setPreview(null)}
              className="px-3 py-2 bg-zinc-800 text-zinc-300 text-[12px] font-medium rounded-lg hover:bg-zinc-700 transition-all"
            >
              Back
            </button>
            <button
              onClick={handleConfirm}
              className="flex-1 px-3 py-2 bg-white text-black text-[12px] font-semibold rounded-lg hover:bg-zinc-200 transition-all"
            >
              Import {[preview.primaryTexts, preview.headlines, preview.descriptions].flat().filter(Boolean).length} variations
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
