"use client";

import { useEffect, useState } from "react";
import { BatchData } from "@/lib/types";
import FindReplace from "./FindReplace";

interface Campaign {
  id: string;
  name: string;
  status: string;
  objective: string;
}

interface AdSet {
  id: string;
  name: string;
  status: string;
}

interface Props {
  batch: BatchData;
  updateBatch: (updates: Partial<BatchData>) => void;
  onBack: () => void;
  onLaunched: (result: {
    adsCreated: number;
    adsErrored: number;
    errorLog: string[];
  }) => void;
}

export default function Step3Campaign({
  batch,
  updateBatch,
  onBack,
  onLaunched,
}: Props) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [adSets, setAdSets] = useState<AdSet[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [loadingAdSets, setLoadingAdSets] = useState(false);
  const [launching, setLaunching] = useState(false);

  const [showCreateAdSet, setShowCreateAdSet] = useState(false);
  const [newAdSetName, setNewAdSetName] = useState("");
  const [sourceAdSetId, setSourceAdSetId] = useState("");
  const [creatingAdSet, setCreatingAdSet] = useState(false);

  // Bulk Ad Set Creation
  const [showBulkCreate, setShowBulkCreate] = useState(false);
  const [bulkSourceAdSetId, setBulkSourceAdSetId] = useState("");
  const [bulkNamePattern, setBulkNamePattern] = useState("{ad_name}");
  const [bulkCreating, setBulkCreating] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const [bulkAdSets, setBulkAdSets] = useState<{ creativeId: number; adSetId: string; adSetName: string }[]>([]);

  useEffect(() => {
    fetchCampaigns();
  }, []);

  async function fetchCampaigns() {
    setLoadingCampaigns(true);
    try {
      const res = await fetch("/api/meta/campaigns");
      const data = await res.json();
      setCampaigns(data.campaigns || []);
    } catch {
      // handled
    } finally {
      setLoadingCampaigns(false);
    }
  }

  async function fetchAdSets(campaignId: string) {
    setLoadingAdSets(true);
    try {
      const res = await fetch(`/api/meta/adsets?campaignId=${campaignId}`);
      const data = await res.json();
      setAdSets(data.adSets || []);
    } catch {
      // handled
    } finally {
      setLoadingAdSets(false);
    }
  }

  function handleCampaignChange(campaignId: string) {
    const campaign = campaigns.find((c) => c.id === campaignId);
    updateBatch({
      campaignId,
      campaignName: campaign?.name || "",
      adSetId: "",
      adSetName: "",
    });
    if (campaignId) fetchAdSets(campaignId);
  }

  function handleAdSetChange(adSetId: string) {
    const adSet = adSets.find((a) => a.id === adSetId);
    updateBatch({ adSetId, adSetName: adSet?.name || "" });
  }

  async function handleCreateAdSet() {
    if (!newAdSetName || !sourceAdSetId) return;
    setCreatingAdSet(true);
    try {
      const res = await fetch("/api/meta/adsets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAdSetName,
          campaignId: batch.campaignId,
          sourceAdSetId,
        }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      await fetchAdSets(batch.campaignId);
      updateBatch({ adSetId: data.adSet.id, adSetName: newAdSetName });
      setShowCreateAdSet(false);
      setNewAdSetName("");
      setSourceAdSetId("");
    } catch {
      alert("Failed to create ad set");
    } finally {
      setCreatingAdSet(false);
    }
  }

  async function handleBulkCreate() {
    if (!bulkSourceAdSetId || !bulkNamePattern) return;
    setBulkCreating(true);
    const results: { creativeId: number; adSetId: string; adSetName: string }[] = [];

    for (let i = 0; i < batch.creatives.length; i++) {
      const creative = batch.creatives[i];
      setBulkProgress({ current: i + 1, total: batch.creatives.length });

      const name = bulkNamePattern
        .replace("{ad_name}", creative.adName)
        .replace("{file_name}", creative.fileName.replace(/\.[^.]+$/, ""))
        .replace("{index}", String(i + 1));

      try {
        const res = await fetch("/api/meta/adsets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            campaignId: batch.campaignId,
            sourceAdSetId: bulkSourceAdSetId,
          }),
        });
        const data = await res.json();
        if (data.error) {
          alert(`Failed to create ad set for ${creative.adName}: ${data.error}`);
        } else {
          results.push({ creativeId: creative.id, adSetId: data.adSet.id, adSetName: name });
        }
      } catch {
        alert(`Failed to create ad set for ${creative.adName}`);
      }
    }

    setBulkAdSets(results);
    setBulkCreating(false);
    setBulkProgress(null);
    await fetchAdSets(batch.campaignId);

    // If only one creative, auto-select its ad set
    if (results.length === 1) {
      updateBatch({ adSetId: results[0].adSetId, adSetName: results[0].adSetName });
    }
  }

  async function handleLaunch() {
    setLaunching(true);
    try {
      await fetch("/api/batch", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: batch.batchId,
          campaignId: batch.campaignId,
          campaignName: batch.campaignName,
          adSetId: batch.adSetId,
          adSetName: batch.adSetName,
          primaryTexts: batch.primaryTexts.filter((t) => t.trim()),
          headlines: batch.headlines.filter((t) => t.trim()),
          descriptions: batch.descriptions.filter((t) => t.trim()),
          ctaType: batch.ctaType,
          websiteUrl: batch.websiteUrl,
          displayLink: batch.displayLink,
          launchAsPaused: batch.launchAsPaused,
          enhancementsEnabled: batch.enhancementsEnabled,
        }),
      });

      // Pass bulk ad set mappings if available
      const launchBody: Record<string, unknown> = { batchId: batch.batchId };
      if (bulkAdSets.length > 0) {
        launchBody.adSetMap = Object.fromEntries(
          bulkAdSets.map((b) => [b.creativeId, b.adSetId])
        );
      }

      const res = await fetch("/api/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(launchBody),
      });
      const data = await res.json();

      if (data.error) {
        alert(data.error);
      } else {
        onLaunched({
          adsCreated: data.adsCreated,
          adsErrored: data.adsErrored,
          errorLog: data.errorLog || [],
        });
      }
    } catch {
      alert("Launch failed");
    } finally {
      setLaunching(false);
    }
  }

  function handleFindReplace(find: string, replace: string): number {
    let count = 0;
    const regex = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");

    // Replace in ad names
    const newCreatives = batch.creatives.map((c) => {
      const matches = c.adName.match(regex);
      if (matches) count += matches.length;
      return { ...c, adName: c.adName.replace(regex, replace) };
    });

    // Replace in new ad set name
    const nameMatches = newAdSetName.match(regex);
    if (nameMatches) count += nameMatches.length;
    setNewAdSetName((n) => n.replace(regex, replace));

    if (newCreatives.some((c, i) => c.adName !== batch.creatives[i].adName)) {
      updateBatch({ creatives: newCreatives });
      newCreatives.forEach((c) => {
        fetch("/api/creative", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: c.id, adName: c.adName }),
        });
      });
    }

    return count;
  }

  const canLaunch = batch.campaignId && (batch.adSetId || bulkAdSets.length > 0);
  const filledTexts = batch.primaryTexts.filter((t) => t.trim()).length;
  const filledHeadlines = batch.headlines.filter((t) => t.trim()).length;
  const filledDescriptions = batch.descriptions.filter((t) => t.trim()).length;

  return (
    <div>
      {/* Find & Replace */}
      <FindReplace onReplace={handleFindReplace} />

      {/* Campaign Selection */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
        <h3 className="text-sm font-semibold text-white mb-3">Campaign</h3>
        {loadingCampaigns ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <div className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
            Loading campaigns...
          </div>
        ) : (
          <select
            value={batch.campaignId}
            onChange={(e) => handleCampaignChange(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
          >
            <option value="">Select a campaign</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.status})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Ad Set Selection */}
      {batch.campaignId && (
        <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">Ad Set</h3>
            <div className="flex items-center gap-1 bg-zinc-950 rounded-lg p-0.5 border border-zinc-800">
              {[
                { key: "existing", label: "Existing" },
                { key: "new", label: "New" },
                { key: "bulk", label: "Bulk" },
              ].map((mode) => (
                <button
                  key={mode.key}
                  onClick={() => {
                    setShowCreateAdSet(mode.key === "new");
                    setShowBulkCreate(mode.key === "bulk");
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
                    (mode.key === "existing" && !showCreateAdSet && !showBulkCreate) ||
                    (mode.key === "new" && showCreateAdSet) ||
                    (mode.key === "bulk" && showBulkCreate)
                      ? "bg-white text-black"
                      : "text-zinc-500 hover:text-white"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {showBulkCreate ? (
            <div className="space-y-3">
              <p className="text-[12px] text-zinc-400">
                Create one ad set per creative — each creative gets its own ad set with identical settings.
              </p>
              <select
                value={bulkSourceAdSetId}
                onChange={(e) => setBulkSourceAdSetId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
              >
                <option value="">Copy settings from...</option>
                {adSets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 mb-1.5 uppercase tracking-wide">
                  Name Pattern
                </label>
                <input
                  type="text"
                  value={bulkNamePattern}
                  onChange={(e) => setBulkNamePattern(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
                />
                <p className="text-[10px] text-zinc-600 mt-1.5">
                  Variables: <code className="text-zinc-400">{"{ad_name}"}</code> <code className="text-zinc-400">{"{file_name}"}</code> <code className="text-zinc-400">{"{index}"}</code>
                </p>
              </div>

              {/* Preview */}
              <div className="bg-zinc-950/60 rounded-lg p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500 mb-1.5">
                  Preview — {batch.creatives.length} ad sets will be created
                </p>
                {batch.creatives.slice(0, 4).map((c, i) => (
                  <p key={c.id} className="text-[11px] text-zinc-400 truncate mb-0.5">
                    {bulkNamePattern
                      .replace("{ad_name}", c.adName)
                      .replace("{file_name}", c.fileName.replace(/\.[^.]+$/, ""))
                      .replace("{index}", String(i + 1))}
                  </p>
                ))}
                {batch.creatives.length > 4 && (
                  <p className="text-[11px] text-zinc-600">
                    ...and {batch.creatives.length - 4} more
                  </p>
                )}
              </div>

              <button
                onClick={handleBulkCreate}
                disabled={!bulkSourceAdSetId || !bulkNamePattern || bulkCreating}
                className="w-full px-4 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                {bulkCreating ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-3.5 h-3.5 border-2 border-zinc-400 border-t-black rounded-full animate-spin" />
                    Creating {bulkProgress?.current}/{bulkProgress?.total}...
                  </span>
                ) : (
                  `Create ${batch.creatives.length} Ad Sets`
                )}
              </button>

              {bulkAdSets.length > 0 && (
                <div className="bg-emerald-950/20 border border-emerald-900/40 rounded-lg p-3">
                  <p className="text-[12px] text-emerald-400 font-medium mb-1">
                    {bulkAdSets.length} ad sets created
                  </p>
                  {bulkAdSets.map((b) => (
                    <p key={b.creativeId} className="text-[11px] text-zinc-400 truncate">
                      {b.adSetName}
                    </p>
                  ))}
                </div>
              )}
            </div>
          ) : showCreateAdSet ? (
            <div className="space-y-3">
              <select
                value={sourceAdSetId}
                onChange={(e) => setSourceAdSetId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
              >
                <option value="">Copy settings from...</option>
                {adSets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newAdSetName}
                onChange={(e) => setNewAdSetName(e.target.value)}
                placeholder="New ad set name"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
              />
              <button
                onClick={handleCreateAdSet}
                disabled={!sourceAdSetId || !newAdSetName || creatingAdSet}
                className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                {creatingAdSet ? "Creating..." : "Create Ad Set"}
              </button>
              <p className="text-[11px] text-zinc-600">
                Dynamic Creative ad sets only allow 1 ad — create a new ad set
                for bulk uploads.
              </p>
            </div>
          ) : loadingAdSets ? (
            <div className="flex items-center gap-2 text-sm text-zinc-500">
              <div className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
              Loading ad sets...
            </div>
          ) : (
            <select
              value={batch.adSetId}
              onChange={(e) => handleAdSetChange(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
            >
              <option value="">Select an ad set</option>
              {adSets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.status})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Launch Options */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-3">
        <h3 className="text-sm font-semibold text-white mb-4">
          Launch Options
        </h3>
        <label className="flex items-start gap-3 mb-4 cursor-pointer group">
          <div className="relative mt-0.5">
            <input
              type="checkbox"
              checked={batch.launchAsPaused}
              onChange={(e) => updateBatch({ launchAsPaused: e.target.checked })}
              className="peer sr-only"
            />
            <div className="w-4 h-4 rounded border border-zinc-700 bg-zinc-950 peer-checked:bg-white peer-checked:border-white transition-all flex items-center justify-center">
              {batch.launchAsPaused && (
                <svg className="w-2.5 h-2.5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </div>
          </div>
          <div>
            <p className="text-[13px] text-white font-medium">Launch as paused</p>
            <p className="text-[11px] text-zinc-500">
              Review in Ads Manager before activating
            </p>
          </div>
        </label>
        <label className="flex items-start gap-3 cursor-pointer group">
          <div className="relative mt-0.5">
            <input
              type="checkbox"
              checked={batch.enhancementsEnabled}
              onChange={(e) =>
                updateBatch({ enhancementsEnabled: e.target.checked })
              }
              className="peer sr-only"
            />
            <div className="w-4 h-4 rounded border border-zinc-700 bg-zinc-950 peer-checked:bg-white peer-checked:border-white transition-all flex items-center justify-center">
              {batch.enhancementsEnabled && (
                <svg className="w-2.5 h-2.5 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </div>
          </div>
          <div>
            <p className="text-[13px] text-white font-medium">
              Enable creative enhancements
            </p>
            <p className="text-[11px] text-zinc-500">
              Meta AI auto-adjusts your creative
            </p>
          </div>
        </label>
      </div>

      {/* Summary */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-6">
        <h3 className="text-sm font-semibold text-white mb-4">Summary</h3>
        <div className="grid grid-cols-2 gap-y-3 text-[13px]">
          <span className="text-zinc-500">Creatives</span>
          <span className="text-white font-medium">{batch.creatives.length}</span>
          <span className="text-zinc-500">Primary texts</span>
          <span className="text-white font-medium">
            {filledTexts} variation{filledTexts !== 1 ? "s" : ""}
          </span>
          <span className="text-zinc-500">Headlines</span>
          <span className="text-white font-medium">
            {filledHeadlines} variation{filledHeadlines !== 1 ? "s" : ""}
          </span>
          <span className="text-zinc-500">Descriptions</span>
          <span className="text-white font-medium">
            {filledDescriptions} variation{filledDescriptions !== 1 ? "s" : ""}
          </span>
          <span className="text-zinc-500">CTA</span>
          <span className="text-white font-medium">
            {batch.ctaType.replace(/_/g, " ")}
          </span>
          <span className="text-zinc-500">URL</span>
          <span className="text-white font-medium truncate">
            {batch.websiteUrl || "—"}
          </span>
          <span className="text-zinc-500">Enhancements</span>
          <span className="text-white font-medium">
            {batch.enhancementsEnabled ? "On" : "Off"}
          </span>
          <span className="text-zinc-500">Launch status</span>
          <span className="text-white font-medium">
            {batch.launchAsPaused ? "Paused" : "Active"}
          </span>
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
          onClick={handleLaunch}
          disabled={!canLaunch || launching}
          className="flex-1 px-5 py-3 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          {launching ? (
            <span className="flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-zinc-400 border-t-black rounded-full animate-spin" />
              Launching...
            </span>
          ) : (
            `Launch ${batch.creatives.length} Ads`
          )}
        </button>
      </div>
    </div>
  );
}
