"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ScorecardsRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const qs = typeof window !== "undefined" ? window.location.search : "";
    router.replace(`/live-score${qs}`);
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f2f5f7]">
      <p className="text-sm font-bold" style={{ color: "#007a5e" }}>
        Opening Cricbuzz Score View...
      </p>
    </main>
  );
}
