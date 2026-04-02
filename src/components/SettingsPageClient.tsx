"use client";

import { useEffect, useState } from "react";

interface AdAccount {
  id: string;
  name: string;
  account_id: string;
  account_status: number;
  currency: string;
}

interface Page {
  id: string;
  name: string;
}

export default function SettingsPageClient() {
  const [token, setToken] = useState("");
  const [tokenPreview, setTokenPreview] = useState<string | null>(null);
  const [adAccounts, setAdAccounts] = useState<AdAccount[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [selectedAccount, setSelectedAccount] = useState("");
  const [selectedAccountName, setSelectedAccountName] = useState("");
  const [selectedPage, setSelectedPage] = useState("");
  const [selectedPageName, setSelectedPageName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      if (data.settings) {
        setTokenPreview(data.settings.tokenPreview);
        setSelectedAccount(data.settings.adAccountId || "");
        setSelectedAccountName(data.settings.adAccountName || "");
        setSelectedPage(data.settings.pageId || "");
        setSelectedPageName(data.settings.pageName || "");
        if (data.settings.hasToken) {
          fetchMetaData();
        }
      }
    } catch {
      setMessage({ type: "error", text: "Failed to load settings" });
    } finally {
      setLoading(false);
    }
  }

  async function fetchMetaData() {
    setFetchingMeta(true);
    try {
      const [accountsRes, pagesRes] = await Promise.all([
        fetch("/api/meta/accounts"),
        fetch("/api/meta/pages"),
      ]);
      const accountsData = await accountsRes.json();
      const pagesData = await pagesRes.json();

      if (accountsData.error) {
        setMessage({ type: "error", text: accountsData.error });
      } else {
        setAdAccounts(accountsData.accounts || []);
      }

      if (pagesData.error) {
        setMessage({ type: "error", text: pagesData.error });
      } else {
        setPages(pagesData.pages || []);
      }
    } catch {
      setMessage({ type: "error", text: "Failed to fetch Meta data" });
    } finally {
      setFetchingMeta(false);
    }
  }

  async function saveToken() {
    if (!token.trim()) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metaAccessToken: token }),
      });
      const data = await res.json();
      if (data.error) {
        setMessage({ type: "error", text: data.error });
      } else {
        setTokenPreview("..." + token.slice(-8));
        setToken("");
        setMessage({
          type: "success",
          text: "Token saved. Fetching accounts and pages...",
        });
        fetchMetaData();
      }
    } catch {
      setMessage({ type: "error", text: "Failed to save token" });
    } finally {
      setSaving(false);
    }
  }

  async function saveSelections() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adAccountId: selectedAccount,
          adAccountName: selectedAccountName,
          pageId: selectedPage,
          pageName: selectedPageName,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setMessage({ type: "error", text: data.error });
      } else {
        setMessage({ type: "success", text: "Settings saved successfully" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-5 h-5 border-2 border-zinc-600 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-xl font-semibold text-white mb-1">Settings</h1>
        <p className="text-sm text-zinc-500">
          Connect your Meta account to start uploading ads.
        </p>
      </div>

      {message && (
        <div
          className={`mb-6 px-4 py-3 rounded-lg text-[13px] border ${
            message.type === "success"
              ? "bg-emerald-950/40 text-emerald-400 border-emerald-900/60"
              : "bg-red-950/40 text-red-400 border-red-900/60"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Access Token */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">
            Meta Access Token
          </h2>
          {tokenPreview && (
            <span className="text-xs font-mono text-zinc-500 bg-zinc-800 px-2.5 py-1 rounded-md">
              {tokenPreview}
            </span>
          )}
        </div>
        <div className="flex gap-3">
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste your Meta access token"
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
          />
          <button
            onClick={saveToken}
            disabled={saving || !token.trim()}
            className="px-5 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* Ad Account Selection */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-white mb-4">Ad Account</h2>
        {fetchingMeta ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <div className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
            Loading accounts...
          </div>
        ) : adAccounts.length > 0 ? (
          <select
            value={selectedAccount}
            onChange={(e) => {
              const account = adAccounts.find((a) => a.id === e.target.value);
              setSelectedAccount(e.target.value);
              setSelectedAccountName(
                account ? `${account.name} (${account.currency})` : ""
              );
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
          >
            <option value="">Select an ad account</option>
            {adAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} — {account.account_id} ({account.currency})
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-zinc-600">
            {tokenPreview
              ? "No accounts found. Check your token permissions."
              : "Save a token first to load accounts."}
          </p>
        )}
      </div>

      {/* Facebook Page Selection */}
      <div className="bg-zinc-900/80 border border-zinc-800/60 rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-white mb-4">
          Facebook Page
        </h2>
        {fetchingMeta ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <div className="w-3.5 h-3.5 border-2 border-zinc-700 border-t-zinc-400 rounded-full animate-spin" />
            Loading pages...
          </div>
        ) : pages.length > 0 ? (
          <select
            value={selectedPage}
            onChange={(e) => {
              const page = pages.find((p) => p.id === e.target.value);
              setSelectedPage(e.target.value);
              setSelectedPageName(page?.name || "");
            }}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-600 appearance-none"
          >
            <option value="">Select a Facebook page</option>
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-sm text-zinc-600">
            {tokenPreview
              ? "No pages found. Check your token permissions."
              : "Save a token first to load pages."}
          </p>
        )}
      </div>

      {/* Save Button */}
      <button
        onClick={saveSelections}
        disabled={saving || !selectedAccount || !selectedPage}
        className="w-full px-5 py-3 bg-white text-black font-semibold rounded-lg hover:bg-zinc-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sm"
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </div>
  );
}
