"use client";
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
        <section className="mb-5">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-black tracking-[0.2em] text-[#009270]">
                ROYAL CRICKET BEDAULI
              </p>
              <h1 className="text-xl font-black tracking-tight text-[#183b30] sm:text-2xl">
                MATCH CENTRE
              </h1>
              <p className="text-[11px] text-gray-500">
                Live scores, upcoming fixtures and recent results
              </p>
            </div>
            <Link
              href="/matches"
              className="shrink-0 rounded bg-[#009270] px-3 py-2 text-[10px] font-black text-white shadow-sm hover:bg-[#007a5e]"
            >
              ALL MATCHES →
            </Link>
          </div>

          {loading ? (
            <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
              Loading matches...
            </div>
          ) : matches.length === 0 ? (
            <div className="rounded-lg border border-gray-200 bg-white p-7 text-center shadow-sm">
              <div className="text-4xl">🏏</div>
              <p className="mt-2 text-sm font-black">
                No matches available right now
              </p>
              <p className="mt-1 text-xs text-gray-500">
                New match schedules will appear here.
              </p>
            </div>
          ) : (
            <div className="flex snap-x gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]">
              {matches.slice(0, 8).map((match) => {
                const live = match.status === "Live";
                const completed = match.status === "Completed";

                return (
                  <article
                    key={match.id}
                    className="w-[280px] shrink-0 snap-start overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm hover:shadow-md sm:w-[310px]"
                  >
                    <div className="flex items-center justify-between border-b border-gray-100 bg-[#f8faf8] px-3 py-2">
                      <span className="truncate text-[10px] font-bold text-gray-500">
                        {match.tournament || "Royal Cricket Match"}
                      </span>
                      <span
                        className={`ml-2 shrink-0 rounded px-2 py-1 text-[9px] font-black ${
                          live
                            ? "bg-red-600 text-white"
                            : completed
                              ? "bg-gray-200 text-gray-700"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {live ? "● LIVE" : completed ? "RESULT" : "UPCOMING"}
                      </span>
                    </div>

                    <div className="space-y-3 px-4 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-black">
                          {match.teamA || "Team A"}
                        </span>
                        {live && (
                          <strong className="shrink-0 text-base text-[#007a5e]">
                            {match.liveScore?.runs ?? 0}/
                            {match.liveScore?.wickets ?? 0}
                          </strong>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-black">
                          {match.teamB || "Team B"}
                        </span>
                        <span className="shrink-0 text-[10px] font-black text-gray-400">
                          VS
                        </span>
                      </div>
                      {live && (
                        <p className="text-[11px] font-semibold text-gray-500">
                          Overs {getOvers(match.liveScore?.balls || 0)} /{" "}
                          {match.overs || 0}
                        </p>
                      )}
                      {completed && (
                        <p className="text-[11px] font-bold text-[#007a5e]">
                          {match.result || match.winner || "Match completed"}
                        </p>
                      )}
                      {!live && !completed && (
                        <p className="text-[11px] text-gray-500">
                          {match.matchDate || "Date not announced"}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-100 bg-[#f7f9f7] px-3 py-2">
                      <span className="truncate text-[10px] text-gray-500">
                        {match.venue || "Bedauli"}
                      </span>
                      <Link
                        href={
                          live
                            ? "/live-score"
                            : completed
                              ? "/scorecards"
                              : "/matches"
                        }
                        className="shrink-0 text-[10px] font-black text-[#007a5e]"
                      >
                        {live
                          ? "LIVE SCORE →"
                          : completed
                            ? "SCORECARD →"
                            : "SCHEDULE →"}
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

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

          <section className="min-w-0 space-y-4">
            <div className="relative overflow-hidden rounded-lg bg-gradient-to-r from-[#075b43] via-[#009270] to-[#75a92d] p-5 text-white shadow-sm sm:p-7">
              <div className="relative z-10 max-w-md">
                <p className="text-[10px] font-black tracking-[0.25em] text-yellow-200">BEDAULI • KAPILVASTU • NEPAL</p>
                <h2 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">ROYAL CRICKET<br />BEDAULI</h2>
                <p className="mt-2 text-xs text-green-50">One Club. One Team. One Passion.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href="/matches" className="rounded bg-white px-4 py-2 text-[10px] font-black text-[#007a5e]">MATCH FIXTURES →</Link>
                  <Link href="/teams" className="rounded border border-white/70 px-4 py-2 text-[10px] font-black text-white">OUR TEAMS</Link>
                </div>
              </div>
              <div className="pointer-events-none absolute -right-5 -bottom-10 text-[150px] opacity-15">🏏</div>
            </div>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="FEATURED VIDEOS" href="/videos" />
              {featuredVideos.length === 0 ? (
                <div className="p-5 text-center">
                  <div className="text-3xl">🎬</div>
                  <p className="mt-2 text-xs font-bold text-gray-700">Cricket videos coming here</p>
                  <p className="mt-1 text-[10px] text-gray-500">Published videos will appear automatically.</p>
                </div>
              ) : (
                <div className="grid gap-3 p-3 sm:grid-cols-2">
                  {featuredVideos.map((video) => {
                    const embed = youtubeEmbed(video.videoUrl || "");
                    return (
                      <div key={video.id} className="min-w-0">
                        {embed ? (
                          <iframe width="640" height="360" loading="lazy" src={embed} title={video.title || "Cricket video"} className="aspect-video w-full rounded bg-gray-100" allowFullScreen />
                        ) : video.imageUrl ? (
                          <img src={video.imageUrl} alt={video.title || "Cricket video"} width={640} height={360} loading="lazy" decoding="async" className="aspect-video w-full rounded object-cover" />
                        ) : (
                          <div className="flex aspect-video items-center justify-center rounded bg-[#edf5ef] text-4xl">▶️</div>
                        )}
                        <h3 className="mt-2 text-xs font-black text-gray-800">{video.title || "Royal Cricket Video"}</h3>
                        <p className="mt-1 text-[10px] text-gray-500">{video.description || "Watch Royal Cricket Bedauli."}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="UPCOMING MATCHES" href="/matches" />
              {upcomingMatches.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">No upcoming matches scheduled.</p>
              ) : upcomingMatches.slice(0, 5).map((match) => (
                <div key={match.id} className="flex items-center justify-between gap-3 border-b p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black">{match.teamA || "Team A"} vs {match.teamB || "Team B"}</p>
                    <p className="mt-1 text-[10px] text-gray-500">{match.matchDate || "Date not announced"} • {match.venue || "Bedauli"}</p>
                  </div>
                  <span className="shrink-0 rounded bg-yellow-100 px-2 py-1 text-[9px] font-black text-yellow-800">UPCOMING</span>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="RECENT RESULTS" href="/scorecards" />
              {completedMatches.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">Completed match results will appear here.</p>
              ) : completedMatches.slice(0, 5).map((match) => (
                <div key={match.id} className="flex items-center justify-between gap-3 border-b p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black">{match.teamA || "Team A"} vs {match.teamB || "Team B"}</p>
                    <p className="mt-1 text-[10px] text-[#007a5e]">{match.result || match.winner || "Match completed"}</p>
                  </div>
                  <Link href="/scorecards" className="shrink-0 text-[10px] font-black text-[#007a5e]">SCORECARD →</Link>
                </div>
              ))}
            </section>
          </section>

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
              <SectionTitle title="TOP RUN SCORERS" href="/records" />
              {topRuns.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">Player batting records will appear after scoring.</p>
              ) : topRuns.map(([player, runs], index) => (
                <div key={player} className="flex items-center justify-between border-b p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6f4ec] text-[10px] font-black text-[#007a5e]">{index + 1}</span>
                    <span className="truncate text-xs font-bold text-gray-700">{player}</span>
                  </div>
                  <strong className="text-xs text-[#007a5e]">{runs} Runs</strong>
                </div>
              ))}
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
              <SectionTitle title="TOP WICKET TAKERS" href="/records" />
              {topWickets.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">Bowling records will appear after scoring.</p>
              ) : topWickets.map(([player, wickets], index) => (
                <div key={player} className="flex items-center justify-between border-b p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fff4d8] text-[10px] font-black text-[#a36a00]">{index + 1}</span>
                    <span className="truncate text-xs font-bold text-gray-700">{player}</span>
                  </div>
                  <strong className="text-xs text-[#a36a00]">{wickets} Wkts</strong>
                </div>
              ))}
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
