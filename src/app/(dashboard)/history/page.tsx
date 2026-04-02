"use client";

import dynamic from "next/dynamic";

const HistoryPageClient = dynamic(
  () => import("@/components/HistoryPageClient"),
  { ssr: false }
);

export default function HistoryPage() {
  return <HistoryPageClient />;
}
