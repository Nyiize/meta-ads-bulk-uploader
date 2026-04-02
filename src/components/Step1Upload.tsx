"use client";

import { useState, useRef, DragEvent } from "react";
import { BatchData } from "@/lib/types";

interface Props {
  batch: BatchData;
  updateBatch: (updates: Partial<BatchData>) => void;
  onNext: () => void;
}

export default function Step1Upload({ batch, updateBatch, onNext }: Props) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    setSelectedFiles((prev) => [...prev, ...files]);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setSelectedFiles((prev) => [...prev, ...files]);
    }
  }

  function removeFile(index: number) {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleUpload() {
    if (selectedFiles.length === 0) return;
    setUploading(true);

    try {
      const batchRes = await fetch("/api/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchName: batch.batchName }),
      });
      const batchData = await batchRes.json();
      if (batchData.error) throw new Error(batchData.error);

      const batchId = batchData.batch.id;

      const formData = new FormData();
      formData.append("batchId", batchId.toString());
      for (const file of selectedFiles) {
        formData.append("files", file);
      }

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (uploadData.error) throw new Error(uploadData.error);

      updateBatch({ batchId, creatives: uploadData.creatives });
      onNext();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      {/* Batch Name */}
      <div className="mb-6">
        <label className="block text-[13px] font-medium text-zinc-400 mb-2">
          Batch Name
        </label>
        <input
          type="text"
          value={batch.batchName}
          onChange={(e) => updateBatch({ batchName: e.target.value })}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600"
        />
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border border-dashed rounded-xl p-16 text-center cursor-pointer transition-all ${
          dragOver
            ? "border-white/40 bg-white/[0.02]"
            : "border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900/50"
        }`}
      >
        <div className="mb-4">
          <svg className="w-10 h-10 mx-auto text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
        </div>
        <p className="text-white font-medium text-sm mb-1">
          Drag & drop images or videos
        </p>
        <p className="text-[13px] text-zinc-500 mb-5">
          JPG, PNG, MP4, MOV, WebP
        </p>
        <span className="inline-block px-4 py-2 bg-zinc-800 text-zinc-300 text-[13px] font-medium rounded-lg hover:bg-zinc-700 transition-colors">
          Browse Files
        </span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {/* File List */}
      {selectedFiles.length > 0 && (
        <div className="mt-5 space-y-1.5">
          {selectedFiles.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between bg-zinc-900/80 border border-zinc-800/60 rounded-lg px-4 py-3 group"
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-md flex items-center justify-center text-xs font-bold ${
                  file.type.startsWith("video/")
                    ? "bg-purple-950/60 text-purple-400 border border-purple-900/40"
                    : "bg-blue-950/60 text-blue-400 border border-blue-900/40"
                }`}>
                  {file.type.startsWith("video/") ? "MP4" : "IMG"}
                </div>
                <div>
                  <p className="text-[13px] text-white font-medium">{file.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    {(file.size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
              </div>
              <button
                onClick={() => removeFile(index)}
                className="text-zinc-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      <button
        onClick={handleUpload}
        disabled={selectedFiles.length === 0 || uploading}
        className="w-full mt-6 px-5 py-3 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
      >
        {uploading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-zinc-400 border-t-black rounded-full animate-spin" />
            Uploading...
          </span>
        ) : (
          `Upload ${selectedFiles.length} file${selectedFiles.length !== 1 ? "s" : ""}`
        )}
      </button>
    </div>
  );
}
