"use client";

import dynamic from "next/dynamic";

const UploadPageClient = dynamic(
  () => import("@/components/UploadPageClient"),
  { ssr: false }
);

export default function UploadPage() {
  return <UploadPageClient />;
}
