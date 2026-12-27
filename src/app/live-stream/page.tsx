"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import CricbuzzMenu from "@/components/CricbuzzMenu";

type StreamData = {
  title?: string;
  subtitle?: string;
  streamUrl?: string;
  isLive?: boolean;
};

function getEmbedUrl(url?: string) {
  if (!url) return "";
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?autoplay=1&rel=0`;
  if (/facebook\.com|fb\.watch/i.test(u)) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false&autoplay=true`;
  }
  return u;
}

export default function LiveStreamPage() {
  const [data, setData] = useState<StreamData>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDoc(doc(db, "settings", "liveStream"))
      .then((snap) => {
        if (snap.exists()) setData(snap.data() as StreamData);
      })
      .finally(() => setLoading(false));
  }, []);

  const embedUrl = getEmbedUrl(data.streamUrl);
  const isFacebook = /facebook\.com|fb\.watch/i.test(data.streamUrl || "");

  return (
    <main className="min-h-screen bg-[#e5e7eb] pb-20 text-slate-900">
      <header className="sticky top-0 z-40 bg-[#009270] px-3 py-2.5 text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <CricbuzzMenu />
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png?v=3" alt="Royal Cricket Bedauli" className="h-7 w-7 rounded-full border border-yellow-300 bg-white object-cover" />
            <span className="text-base font-black text-white">Royal Cricket Bedauli</span>
          </Link>
          <Link href="/live-score" className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#009270]">SCORE</Link>
        </div>
      </header>

      <div className="mx-auto max-w-2xl bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h1 className="text-base font-extrabold text-slate-900">📺 Live Match Stream</h1>
          {data.isLive && embedUrl ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> LIVE
            </span>
          ) : (
            <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">OFFLINE</span>
          )}
        </div>

        <div className="aspect-video w-full bg-black">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading stream...</div>
          ) : data.isLive && embedUrl ? (
            <iframe
              src={embedUrl}
              title={data.title || "Royal Cricket Bedauli Live Stream"}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
              <span className="text-3xl">🏏</span>
              <p className="mt-2 text-sm font-bold">Abhi koi live stream nahi chal rahi hai</p>
              <p className="mt-1 text-xs text-slate-400">Agle match ke waqt yahan live video chalegi.</p>
            </div>
          )}
        </div>

        <div className="space-y-3 p-4">
          <h2 className="text-lg font-extrabold text-slate-900">{data.title || "Royal Cricket Bedauli Live"}</h2>
          <p className="text-xs text-slate-600">{data.subtitle || "Bedauli Cricket Ground · Yashodhara, Kapilvastu, Nepal"}</p>
          {data.isLive && isFacebook && data.streamUrl && (
            <a
              href={data.streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded bg-blue-600 py-2.5 text-center text-xs font-bold text-white hover:bg-blue-700"
            >
              📘 Facebook par Direct Dekhein
            </a>
          )}
          <div className="flex gap-2.5 pt-1">
            <Link href="/live-score" className="flex-1 rounded bg-[#009270] py-2.5 text-center text-xs font-bold text-white">
              🔴 Live Scorecard Dekhein
            </Link>
            <Link href="/points-table" className="flex-1 rounded border border-slate-300 py-2.5 text-center text-xs font-bold text-slate-700">
              📊 Points Table
            </Link>
          </div>
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-5 py-1.5 text-center text-[11px] font-medium text-slate-600">
          <Link href="/" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏠</span><span>Home</span></Link>
          <Link href="/matches" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏏</span><span>Matches</span></Link>
          <Link href="/tournaments" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏆</span><span>Series</span></Link>
          <Link href="/videos" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">▶️</span><span>Videos</span></Link>
          <Link href="/news" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">📰</span><span>News</span></Link>
        </div>
      </nav>
    </main>
  );
}
