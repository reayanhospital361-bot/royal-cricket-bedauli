"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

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
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0`;
  if (/facebook\.com|fb\.watch/i.test(u)) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false`;
  }
  return u;
}

export default function HomeLiveStream() {
  const [data, setData] = useState<StreamData>({});

  useEffect(() => {
    getDoc(doc(db, "settings", "liveStream"))
      .then((snap) => {
        if (snap.exists()) setData(snap.data() as StreamData);
      })
      .catch(() => {});
  }, []);

  const embedUrl = getEmbedUrl(data.streamUrl);
  const isFacebook = /facebook\.com|fb\.watch/i.test(data.streamUrl || "");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
          📺 LIVE STREAM
        </h2>
        <div className="flex items-center gap-2">
          {data.isLive && embedUrl ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> LIVE
            </span>
          ) : (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
              OFFLINE
            </span>
          )}
          <Link href="/live-stream" className="text-xs font-extrabold text-[#009270]">
            FULL SCREEN →
          </Link>
        </div>
      </div>

      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        {data.isLive && embedUrl ? (
          <iframe
            src={embedUrl}
            title={data.title || "Royal Cricket Bedauli Live Stream"}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center text-white">
            <span className="text-2xl">🏏</span>
            <p className="mt-1.5 text-xs font-bold">Abhi koi live stream nahi chal rahi hai</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold text-slate-900">
            {data.title || "Royal Cricket Bedauli Live"}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {data.subtitle || "Bedauli Cricket Ground, Kapilvastu"}
          </p>
        </div>
        {data.isLive && isFacebook && data.streamUrl && (
          <a
            href={data.streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white"
          >
            📘 Facebook Live
          </a>
        )}
      </div>
    </section>
  );
}
