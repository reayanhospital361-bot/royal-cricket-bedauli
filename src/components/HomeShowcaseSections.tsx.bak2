"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type VideoDoc = {
  id: string;
  title?: string;
  description?: string;
  url?: string;
  youtubeUrl?: string;
  videoUrl?: string;
  createdAt?: number;
};

type MatchDoc = {
  id: string;
  teamA?: string;
  teamB?: string;
  team1?: string;
  team2?: string;
  date?: string;
  venue?: string;
  ground?: string;
  status?: string;
  result?: string;
  scoreA?: string;
  scoreB?: string;
  createdAt?: number;
};

function getYoutubeId(url?: string): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

export default function HomeShowcaseSections() {
  const [videos, setVideos] = useState<VideoDoc[]>([]);
  const [matches, setMatches] = useState<MatchDoc[]>([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "videos"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as VideoDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setVideos(list);
    });
    const u2 = onSnapshot(collection(db, "matches"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as MatchDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMatches(list);
    });
    return () => { u1(); u2(); };
  }, []);

  const upcomingMatches = useMemo(
    () =>
      matches
        .filter((m) => {
          const st = (m.status || "upcoming").toLowerCase();
          return st === "upcoming" || st === "scheduled";
        })
        .slice(0, 4),
    [matches]
  );

  const recentResults = useMemo(
    () =>
      matches
        .filter((m) => {
          const st = (m.status || "").toLowerCase();
          return st === "completed" || st === "finished" || Boolean(m.result);
        })
        .slice(0, 4),
    [matches]
  );

  const featuredVideo = videos[0] || null;
  const ytId = getYoutubeId(featuredVideo?.youtubeUrl || featuredVideo?.url || featuredVideo?.videoUrl);

  return (
    <div className="mx-auto my-4 max-w-5xl space-y-5 px-3">
      {/* 1. FEATURED VIDEOS */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between bg-[#0b2a5b] px-4 py-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider" style={{ color: "#ffffff" }}>
            🎬 FEATURED VIDEOS
          </h2>
          <Link href="/videos" className="text-xs font-bold" style={{ color: "#fef08a" }}>
            View All →
          </Link>
        </div>

        {featuredVideo ? (
          <div className="p-3.5">
            <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-sm">
              {ytId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${ytId}`}
                  title={featuredVideo.title || "Match Highlights"}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs font-bold" style={{ color: "#ffffff" }}>
                  ▶ Video Preview Available in Gallery
                </div>
              )}
            </div>
            <div className="mt-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-black leading-snug" style={{ color: "#0f172a" }}>
                  {featuredVideo.title || "Royal Cricket Bedauli Match Highlights"}
                </h3>
                {featuredVideo.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs" style={{ color: "#475569" }}>
                    {featuredVideo.description}
                  </p>
                )}
              </div>
              <span
                className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase"
                style={{ backgroundColor: "#fee2e2", color: "#b91c1c" }}
              >
                HD
              </span>
            </div>
          </div>
        ) : (
          <div className="p-5 text-center text-xs font-semibold" style={{ color: "#64748b" }}>
            Abhi koi featured video upload nahi hua hai.
          </div>
        )}
      </section>

      {/* 2. UPCOMING MATCHES */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between bg-[#009270] px-4 py-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider" style={{ color: "#ffffff" }}>
            📅 UPCOMING MATCHES
          </h2>
          <Link href="/matches" className="text-xs font-bold" style={{ color: "#fef08a" }}>
            View All →
          </Link>
        </div>

        <div className="space-y-2.5 p-3.5">
          {upcomingMatches.length === 0 ? (
            <p className="py-3 text-center text-xs font-semibold" style={{ color: "#64748b" }}>
              Abhi koi upcoming match schedule nahi hai.
            </p>
          ) : (
            upcomingMatches.map((m) => {
              const tA = m.teamA || m.team1 || "Team A";
              const tB = m.teamB || m.team2 || "Team B";
              return (
                <Link
                  key={m.id}
                  href="/matches"
                  className="block rounded-xl border border-slate-200 bg-[#f8fafc] p-3 transition hover:border-[#009270]"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold" style={{ color: "#475569" }}>
                      🗓️ {m.date || "TBA"} · 📍 {m.venue || m.ground || "Bedauli"}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase"
                      style={{ backgroundColor: "#fef08a", color: "#854d0e" }}
                    >
                      UPCOMING
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black"
                        style={{ backgroundColor: "#009270", color: "#ffffff" }}
                      >
                        {tA.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate text-sm font-black" style={{ color: "#0f172a" }}>
                        {tA}
                      </span>
                    </div>

                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-black"
                      style={{ backgroundColor: "#e2e8f0", color: "#0b2a5b" }}
                    >
                      VS
                    </span>

                    <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                      <span className="truncate text-right text-sm font-black" style={{ color: "#0f172a" }}>
                        {tB}
                      </span>
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-black"
                        style={{ backgroundColor: "#0b2a5b", color: "#fef08a" }}
                      >
                        {tB.slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* 3. RECENT RESULTS */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between bg-[#0f172a] px-4 py-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider" style={{ color: "#ffffff" }}>
            🏆 RECENT RESULTS
          </h2>
          <Link href="/matches" className="text-xs font-bold" style={{ color: "#4ade80" }}>
            Scorecards →
          </Link>
        </div>

        <div className="space-y-2.5 p-3.5">
          {recentResults.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-5 text-center">
              <p className="text-xs font-bold" style={{ color: "#475569" }}>
                🏏 Completed match results will appear here.
              </p>
            </div>
          ) : (
            recentResults.map((m) => {
              const tA = m.teamA || m.team1 || "Team A";
              const tB = m.teamB || m.team2 || "Team B";
              return (
                <Link
                  key={m.id}
                  href="/matches"
                  className="block rounded-xl border border-slate-200 bg-[#f8fafc] p-3 transition hover:border-[#009270]"
                >
                  <div className="flex items-center justify-between text-xs font-black" style={{ color: "#0f172a" }}>
                    <span>{tA}</span>
                    <span>{m.scoreA || "—"}</span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs font-black" style={{ color: "#0f172a" }}>
                    <span>{tB}</span>
                    <span>{m.scoreB || "—"}</span>
                  </div>
                  {m.result && (
                    <p
                      className="mt-2 rounded-lg px-2.5 py-1 text-[11px] font-black"
                      style={{ backgroundColor: "#ecfdf5", color: "#007a5e" }}
                    >
                      ✅ {m.result}
                    </p>
                  )}
                </Link>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
