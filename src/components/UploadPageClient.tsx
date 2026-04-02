"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import StepIndicator from "@/components/StepIndicator";
import Step1Upload from "@/components/Step1Upload";
import Step2AdCopy from "@/components/Step2AdCopy";
import Step3Campaign from "@/components/Step3Campaign";
import { BatchData } from "@/lib/types";

function getDefaultBatchName() {
  const d = new Date();
  return `Batch ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function UploadPageClient() {
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const [settingsOk, setSettingsOk] = useState<boolean | null>(null);

  // Pre-fill from query params (batch duplicate)
  const initPrimaryTexts = searchParams.get("primaryTexts");
  const initHeadlines = searchParams.get("headlines");
  const initDescriptions = searchParams.get("descriptions");

  const [batch, setBatch] = useState<BatchData>({
    batchId: null,
    batchName: searchParams.get("batchName") || getDefaultBatchName(),
    creatives: [],
    primaryTexts: initPrimaryTexts ? JSON.parse(initPrimaryTexts) : [""],
    headlines: initHeadlines ? JSON.parse(initHeadlines) : [""],
    descriptions: initDescriptions ? JSON.parse(initDescriptions) : [""],
    ctaType: searchParams.get("ctaType") || "LEARN_MORE",
    websiteUrl: searchParams.get("websiteUrl") || "",
    displayLink: searchParams.get("displayLink") || "",
    campaignId: "",
    campaignName: "",
    adSetId: "",
    adSetName: "",
    launchAsPaused: true,
    enhancementsEnabled: false,
  });

  const updateBatch = useCallback(
    (updates: Partial<BatchData>) =>
      setBatch((prev) => ({ ...prev, ...updates })),
    []
  );

  const [launchResult, setLaunchResult] = useState<{
    adsCreated: number;
    adsErrored: number;
    errorLog: string[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        const s = data.settings;
        setSettingsOk(!!(s && s.hasToken && s.adAccountId && s.pageId));
      })
      .catch(() => setSettingsOk(false));
  }, []);

  if (settingsOk === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-zinc-600 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!settingsOk) {
    return (
      <div className="flex flex-col items-center justify-center h-80 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-2">
          <svg className="w-7 h-7 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold text-white mb-1">Setup Required</h2>
          <p className="text-[13px] text-zinc-500 mb-5">
            Connect your Meta account before uploading ads.
          </p>
          <a
            href="/settings"
            className="inline-block px-5 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 transition-all"
          >
            Go to Settings
          </a>
        </div>
      </div>
    );
  }

  if (launchResult) {
    const hasErrors = launchResult.adsErrored > 0;
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div
          className={`rounded-xl p-8 mb-6 border ${
            hasErrors
              ? "bg-amber-950/20 border-amber-900/40"
              : "bg-emerald-950/20 border-emerald-900/40"
          }`}
        >
          <div className="text-center mb-4">
            <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-4 ${
              hasErrors ? "bg-amber-900/30" : "bg-emerald-900/30"
            }`}>
              {hasErrors ? (
                <svg className="w-6 h-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              ) : (
                <svg className="w-6 h-6 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              )}
            </div>
            <h2 className={`text-lg font-semibold mb-1 ${hasErrors ? "text-amber-400" : "text-emerald-400"}`}>
              {hasErrors ? "Upload Complete with Errors" : "Upload Successful"}
            </h2>
            <p className="text-[13px] text-zinc-400">
              <span className={hasErrors ? "text-emerald-400" : "text-white"}>{launchResult.adsCreated}</span> ads created
              {hasErrors && (
                <>
                  {" / "}
                  <span className="text-red-400">{launchResult.adsErrored}</span> errors
                </>
              )}
            </p>
          </div>
          {launchResult.errorLog.length > 0 && (
            <div className="bg-zinc-950/60 rounded-lg p-4 mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-red-400 mb-2">Error Details</p>
              {launchResult.errorLog.map((err, i) => (
                <p key={i} className="text-[12px] text-zinc-500 mb-1 font-mono">
                  {err}
                </p>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={() => {
            setLaunchResult(null);
            setCurrentStep(1);
            setBatch({
              batchId: null,
              batchName: getDefaultBatchName(),
              creatives: [],
              primaryTexts: [""],
              headlines: [""],
              descriptions: [""],
              ctaType: "LEARN_MORE",
              websiteUrl: "",
              displayLink: "",
              campaignId: "",
              campaignName: "",
              adSetId: "",
              adSetName: "",
              launchAsPaused: true,
              enhancementsEnabled: false,
            });
          }}
          className="w-full px-5 py-3 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 transition-all"
        >
          Upload Another Batch
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-white mb-1">Upload Ads</h1>
        <p className="text-sm text-zinc-500">
          Drag, drop, configure, launch.
        </p>
      </div>
      <StepIndicator currentStep={currentStep} />

      {currentStep === 1 && (
        <Step1Upload
          batch={batch}
          updateBatch={updateBatch}
          onNext={() => setCurrentStep(2)}
        />
      )}
      {currentStep === 2 && (
        <Step2AdCopy
          batch={batch}
          updateBatch={updateBatch}
          onBack={() => setCurrentStep(1)}
          onNext={() => setCurrentStep(3)}
        />
      )}
      {currentStep === 3 && (
        <Step3Campaign
          batch={batch}
          updateBatch={updateBatch}
          onBack={() => setCurrentStep(2)}
          onLaunched={setLaunchResult}
        />
      )}
    </div>
  );
}
