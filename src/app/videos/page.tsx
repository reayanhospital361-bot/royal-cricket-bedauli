"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type VideoDoc = {
  id: string;
  title: string;
  videoUrl: string;
  youtubeId?: string;
  thumbnail?: string;
  category?: string;
  duration?: string;
  isFeatured?: boolean;
  published?: boolean;
  createdAt?: number;
};

export default function PublicVideosPage() {
  const [videos, setVideos] = useState<VideoDoc[]>([]);
  const [cat, setCat] = useState("ALL");
  const [playing, setPlaying] = useState<VideoDoc | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "videos"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as VideoDoc)
        .filter((v) => v.published !== false)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setVideos(list);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(
    () => (cat === "ALL" ? videos : videos.filter((v) => v.category === cat)),
    [videos, cat]
  );

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-200">ROYAL CRICKET BEDAULI</p>
          <h1 className="text-base font-black text-white">🎬 Highlights & Videos</h1>
        </div>
        <Link href="/live-score" className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-[#009270]">
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["ALL", "Match Highlights", "Live Stream", "Sixes & Wickets", "Club Anthem", "Interviews", "Shorts"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                cat === c ? "bg-[#009270] text-white" : "bg-slate-900 text-slate-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-xs text-slate-400">
            Abhi koi video available nahi hai.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((v) => (
              <div
                key={v.id}
                onClick={() => setPlaying(v)}
                className="cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow transition hover:border-emerald-500/50"
              >
                <div className="relative h-44 w-full bg-slate-950">
                  {v.thumbnail ? (
                    <img src={v.thumbnail} alt={v.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-4xl">🎬</div>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600/90 text-lg text-white shadow-lg">
                      ▶
                    </span>
                  </div>
                  {v.duration && (
                    <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-0.5 text-[10px] font-bold text-white">
                      {v.duration}
                    </span>
                  )}
                </div>
                <div className="p-3.5">
                  <div className="flex items-center gap-2">
                    {v.isFeatured && <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">FEATURED</span>}
                    <span className="text-[10px] font-bold uppercase text-emerald-400">{v.category || "Highlights"}</span>
                  </div>
                  <h2 className="mt-1 line-clamp-2 text-sm font-black text-white">{v.title}</h2>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      {playing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <h2 className="line-clamp-1 text-sm font-black text-white">{playing.title}</h2>
              <button type="button" onClick={() => setPlaying(null)} className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-black text-white">
                Close ✕
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              {playing.youtubeId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${playing.youtubeId}?autoplay=1`}
                  title={playing.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <video src={playing.videoUrl} controls autoPlay className="h-full w-full" />
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs">
              <span className="font-bold text-emerald-400">{playing.category || "Video"}</span>
              <a href={playing.videoUrl} target="_blank" rel="noreferrer" className="font-bold text-yellow-300 underline">
                Open Original Link ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
