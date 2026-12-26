"use client";
import HomeShowcaseSections from "@/components/HomeShowcaseSections";

import ClubInfoSection from "@/components/ClubInfoSection";


import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";

type Match = {
  id: string;
  teamA?: string;
  teamB?: string;
  matchDate?: string;
  venue?: string;
  tournament?: string;
  status?: string;
  overs?: number;
  liveScore?: {
    runs?: number;
    wickets?: number;
    balls?: number;
    innings?: number;
  };
  scoreHistory?: any[];
  winner?: string;
  result?: string;
};

type ContentItem = {
  id: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  published?: boolean;
};

function youtubeEmbed(url: string) {
  try {
    const parsed = new URL(url);
    let videoId = "";

    if (parsed.hostname.includes("youtu.be")) {
      videoId = parsed.pathname.slice(1);
    } else if (parsed.hostname.includes("youtube.com")) {
      videoId =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/").filter(Boolean).pop() ||
        "";
    }

    return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
  } catch {
    return "";
  }
}

function SectionTitle({
  title,
  href,
  linkText = "VIEW ALL →",
}: {
  title: string;
  href: string;
  linkText?: string;
}) {
  return (
    <div className="flex items-center justify-between border-b-2 border-[#009270] px-3 py-3">
      <h2 className="text-sm font-black tracking-wide text-[#183b30]">
        {title}
      </h2>
      <Link
        href={href}
        className="text-[10px] font-black text-[#007a5e] hover:text-[#d69b10]"
      >
        {linkText}
      </Link>
    </div>
  );
}

export default function Home() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [news, setNews] = useState<ContentItem[]>([]);
  const [videos, setVideos] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stopMatches = onSnapshot(
      collection(db, "publicMatches"),
      (snapshot) => {
        setMatches(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as Match[]
        );
        setLoading(false);
      },
      (error) => {
        console.error("Public matches error:", error);
        setLoading(false);
      }
    );

    const stopNews = onSnapshot(
      query(collection(db, "news"), where("published", "==", true)),
      (snapshot) => {
        setNews(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as ContentItem[]
        );
      },
      (error) => console.error("Public news error:", error)
    );

    const stopVideos = onSnapshot(
      query(collection(db, "videos"), where("published", "==", true)),
      (snapshot) => {
        setVideos(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })) as ContentItem[]
        );
      },
      (error) => console.error("Public videos error:", error)
    );

    return () => {
      stopMatches();
      stopNews();
      stopVideos();
    };
  }, []);

  const liveMatches = matches.filter((m) => m.status === "Live");
  const upcomingMatches = matches.filter((m) => m.status === "Upcoming");
  const completedMatches = matches.filter((m) => m.status === "Completed");

  const runScorers: Record<string, number> = {};
  const wicketTakers: Record<string, number> = {};

  matches.forEach((match) => {
    (match.scoreHistory || []).forEach((ball: any) => {
      const batter = ball.striker;
      const bowler = ball.bowler;

      if (batter) {
        runScorers[batter] =
          (runScorers[batter] || 0) + Number(ball.batterRuns || 0);
      }

      if (bowler && ball.bowlerWicket) {
        wicketTakers[bowler] = (wicketTakers[bowler] || 0) + 1;
      }
    });
  });

  const topRuns = Object.entries(runScorers)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topWickets = Object.entries(wicketTakers)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const getOvers = (balls = 0) =>
    `${Math.floor(balls / 6)}.${balls % 6}`;

  const latestNews = news.slice(0, 4);
  const featuredVideos = videos.slice(0, 2);

  return (
    <div className="min-h-screen bg-[#edf0ee] pb-20 text-[#202b26]">
      <PublicNav />

      <div className="border-b border-gray-300 bg-[#173b32] text-white">
        <div className="mx-auto flex max-w-[1180px] items-center gap-3 overflow-x-auto px-3 py-2 text-[11px] sm:px-5">
          <span className="shrink-0 rounded bg-red-600 px-3 py-1 font-black">
            {liveMatches.length > 0 ? "● LIVE" : "CRICKET"}
          </span>
          {liveMatches.length > 0 ? (
            liveMatches.map((match) => (
              <Link
                key={match.id}
                href="/live-score"
                className="shrink-0 font-bold hover:text-yellow-300"
              >
                {match.teamA || "Team A"}{" "}
                {match.liveScore?.runs ?? 0}/
                {match.liveScore?.wickets ?? 0} vs{" "}
                {match.teamB || "Team B"} • OV{" "}
                {getOvers(match.liveScore?.balls || 0)}
              </Link>
            ))
          ) : (
            <span className="shrink-0 font-semibold text-green-100">
              Royal Cricket Bedauli • Live Scores • Match Updates • Tournaments
            </span>
          )}
        </div>
      </div>

      <main className="mx-auto max-w-[1180px] px-3 py-4 sm:px-5">
        

        {/* Three column layout - continuation in Part 2B */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[230px_minmax(0,1fr)_270px]">
          <aside className="space-y-4">
            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="LATEST NEWS" href="/news" />
              {latestNews.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">No latest news published yet.</p>
              ) : latestNews.map((item) => (
                <Link key={item.id} href="/news" className="block border-b p-3 hover:bg-green-50">
                  {item.imageUrl && <img src={item.imageUrl} alt={item.title || "Cricket news"} width={640} height={360} loading="lazy" decoding="async" className="mb-2 h-28 w-full rounded object-cover" />}
                  <h3 className="text-xs font-bold">{item.title || "Royal Cricket News"}</h3>
                  <p className="mt-1 text-[10px] text-gray-500">{item.description || "Latest cricket updates."}</p>
                </Link>
              ))}
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="QUICK LINKS" href="/services" />
              <div className="grid grid-cols-2 gap-2 p-3">
                {[
                  ["🏏", "Live Score", "/live-score"],
                  ["📅", "Fixtures", "/matches"],
                  ["📊", "Points Table", "/points-table"],
                  ["👥", "Teams", "/teams"],
                  ["🏆", "Tournaments", "/tournaments"],
                  ["🎬", "Videos", "/videos"],
                  ["📈", "Records", "/records"],
                  ["📰", "News", "/news"],
                ].map(([icon, label, href]) => (
                  <Link key={href} href={href} className="rounded border border-gray-100 bg-[#f7faf8] px-2 py-3 text-center text-[10px] font-bold text-[#245344] hover:bg-green-50">
                    <span className="mb-1 block text-xl">{icon}</span>{label}
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-lg border bg-white p-4 shadow-sm">
              <h3 className="border-b-2 border-[#009270] pb-2 text-xs font-black text-[#183b30]">ABOUT OUR CLUB</h3>
              <p className="mt-3 text-xs leading-5 text-gray-600">
                Royal Cricket Bedauli promotes cricket, sportsmanship and young talent in Bedauli, Kapilvastu, Nepal.
              </p>
              <Link href="/support" className="mt-3 inline-block text-[10px] font-black text-[#007a5e]">CONTACT & SUPPORT →</Link>
            </section>
          </aside>

          
      <HomeShowcaseSections />


          <aside className="space-y-4">
            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="POINTS TABLE" href="/points-table" />
              <div className="p-4">
                <div className="mb-3 rounded bg-[#edf7f0] p-3 text-center">
                  <div className="text-2xl">🏆</div>
                  <p className="mt-1 text-xs font-black text-[#183b30]">Tournament Standings</p>
                  <p className="mt-1 text-[10px] text-gray-500">Check team positions and NRR</p>
                </div>
                <Link href="/points-table" className="block rounded bg-[#009270] px-3 py-2 text-center text-[10px] font-black text-white">VIEW FULL POINTS TABLE →</Link>
              </div>
            </section>

            

            

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="EXPLORE ROYAL CRICKET" href="/services" />
              <div className="space-y-1 p-3">
                {[
                  ["🏆 Tournaments", "/tournaments"],
                  ["👥 Teams & Players", "/teams"],
                  ["📊 Cricket Records", "/records"],
                  ["🎥 Video Gallery", "/videos"],
                  ["📞 Contact Us", "/support"],
                ].map(([label, href]) => (
                  <Link key={href} href={href} className="block rounded px-2 py-2 text-xs font-bold text-gray-700 hover:bg-green-50 hover:text-[#007a5e]">{label} →</Link>
                ))}
              </div>
            </section>
          </aside>
        </div>
      
      <ClubInfoSection />
    </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-gray-200 bg-white shadow-[0_-3px_12px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            ["⌂", "Home", "/"],
            ["🏏", "Matches", "/matches"],
            ["🏆", "Series", "/tournaments"],
            ["▶", "Videos", "/videos"],
            ["📰", "News", "/news"],
          ].map(([icon, label, href]) => (
            <Link key={href} href={href} className="flex flex-col items-center justify-center gap-1 py-2 text-[9px] font-bold text-[#315346] hover:bg-green-50">
              <span className="text-lg leading-5">{icon}</span>
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
