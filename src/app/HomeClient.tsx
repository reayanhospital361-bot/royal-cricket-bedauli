"use client";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";
import HomeLiveStream from "@/components/HomeLiveStream";
import ClubInfoSection from "@/components/ClubInfoSection";


import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where , limit } from "firebase/firestore";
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

function getHomeBattingSide(m: any): "A" | "B" {
  const tA = String(m?.teamA || "").trim().toLowerCase();
  const tB = String(m?.teamB || "").trim().toLowerCase();
  const exp = String(m?.battingTeam || m?.liveScore?.battingTeam || "").trim().toLowerCase();
  if (exp && tB && exp === tB) return "B";
  if (exp && tA && exp === tA) return "A";
  if (m?.currentBattingTeam === "B") return "B";
  if (m?.currentBattingTeam === "A") return "A";
  const inn = Number(m?.innings || m?.liveScore?.innings || 1);
  const tw = String(m?.tossWinner || "").trim().toLowerCase();
  const td = String(m?.tossDecision || "").trim().toLowerCase();
  if (inn === 1 && tw && td) {
    if (td.includes("bowl")) {
      if (tw === tA) return "B";
      if (tw === tB) return "A";
    } else if (td.includes("bat")) {
      if (tw === tA) return "A";
      if (tw === tB) return "B";
    }
  }
  return "A";
}

export default function HomeClient({ initialMatches = [], initialNews = [], initialVideos = [] }: { initialMatches?: unknown[]; initialNews?: unknown[]; initialVideos?: unknown[] }) {
  const [matches, setMatches] = useState<Match[]>(initialMatches as Match[]);
  const [news, setNews] = useState<ContentItem[]>(initialNews as ContentItem[]);
  const [videos, setVideos] = useState<ContentItem[]>(initialVideos as ContentItem[]);
  const [loading, setLoading] = useState(initialMatches.length === 0);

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
      query(collection(db, "news"), where("published", "==", true), limit(4)),
      (snapshot) => {
        const toMs = (v: unknown) => {
          if (typeof v === "number") return v;
          if (v && typeof (v as { toMillis?: () => number }).toMillis === "function") {
            return (v as { toMillis: () => number }).toMillis();
          }
          if (v && typeof (v as { seconds?: number }).seconds === "number") {
            return (v as { seconds: number }).seconds * 1000;
          }
          if (typeof v === "string") {
            const t = Date.parse(v);
            return Number.isNaN(t) ? 0 : t;
          }
          return 0;
        };
        const list = snapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .filter((item: any) => item.published !== false)
          .sort((a: any, b: any) => toMs(b.createdAt ?? b.updatedAt) - toMs(a.createdAt ?? a.updatedAt));
        setNews(list as ContentItem[]);
      },
      (error) => console.error("Public news error:", error)
    );

    const stopVideos = onSnapshot(
      query(collection(db, "videos"), where("published", "==", true), limit(4)),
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
                {getHomeBattingSide(match) === "B" ? (match.teamB || "Team B") : (match.teamA || "Team A")}{" "}
                  {match.liveScore?.runs ?? 0}/{match.liveScore?.wickets ?? 0} vs{" "}
                  {getHomeBattingSide(match) === "B" ? (match.teamA || "Team A") : (match.teamB || "Team B")} • OV{" "}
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
            <div className="flex min-h-[260px] items-center justify-center rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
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
              {matches.filter((m) => String(m.teamA || "").trim() || String(m.teamB || "").trim()).slice(0, 8).map((match) => {
                const live = match.status === "Live";
                const completed = match.status === "Completed";
            const batSide = getHomeBattingSide(match);
            const liveScoreText = `${match.liveScore?.runs ?? 0}/${match.liveScore?.wickets ?? 0}`;
            const inn1Data = (match as any)?.firstInnings;
            const inn1Text = inn1Data ? `${inn1Data.runs ?? 0}/${inn1Data.wickets ?? 0}` : "";
            const inn1IsA = Boolean(inn1Data?.team && String(inn1Data.team).trim().toLowerCase() === String(match.teamA || "").trim().toLowerCase());
            const teamAScoreText = batSide === "A" ? liveScoreText : (inn1Text && inn1IsA ? inn1Text : (live ? "Yet to bat" : ""));
            const teamBScoreText = batSide === "B" && (live || completed) ? liveScoreText : (inn1Text && !inn1IsA ? inn1Text : "VS");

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
                            <span className={batSide === "A" ? "" : "text-xs font-semibold text-gray-400"}>{teamAScoreText}</span>
                          </strong>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-black">
                          {match.teamB || "Team B"}
                        </span>
                        <span className="shrink-0 text-[10px] font-black text-gray-400">
                          <span className={batSide === "B" && (live || completed) ? "text-sm font-black text-[#009270]" : ""}>{teamBScoreText}</span>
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
                          {match.matchDate || formatTournamentSchedule()}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between border-t border-gray-100 bg-[#f7f9f7] px-3 py-2">
                      <span className="truncate text-[10px] text-gray-500">
                        {match.venue || "Bedauli"}
                      </span>
                      <Link
                        href={`/live-score?matchId=${match.id}`}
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
            <section className="overflow-hidden rounded-lg border bg-white shadow-sm min-h-[360px]">
              <SectionTitle title="LATEST NEWS" href="/news" />
              {latestNews.length === 0 ? (
                <p className="p-4 text-xs text-gray-500">No latest news published yet.</p>
              ) : latestNews.map((item, idx) => (
                <div key={item.id} className="border-b p-3 hover:bg-gray-50">
  <Link href="/news" className="block">
                  {((item as any).imageUrl || (item as any).image) && <img src={(item as any).imageUrl || (item as any).image} alt={item.title || "Cricket news"} width={640} height={360} loading={idx === 0 ? "eager" : "lazy"} fetchPriority={idx === 0 ? "high" : "auto"} decoding="async" className="mb-2 h-28 w-full rounded object-cover" />}
                  <h3 className="text-xs font-bold">{item.title || "Royal Cricket News"}</h3>
                  <p className="mt-1 text-[10px] text-gray-500">{String((item as any).description || (item as any).summary || (item as any).content || "").slice(0, 120) || "Latest cricket updates."}</p>
                </Link>
  <div className="mt-2 flex items-center justify-end">
    <button type="button" data-rcb-news-share="1" onClick={() => {
      const u = window.location.origin + "/news";
      const t = item.title || "Royal Cricket News";
      const d = String((item as any).description || (item as any).summary || (item as any).content || "").slice(0, 120);
      const txt = t + (d ? " - " + d : "");
      if (typeof navigator.share === "function") { navigator.share({ title: t, text: txt, url: u }).catch(() => {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(txt + "\n" + u).then(() => alert("News link copy ho gaya!")).catch(() => {}); }
      else { window.open("https://wa.me/?text=" + encodeURIComponent(txt + "\n" + u), "_blank"); }
    }} className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#009270] hover:bg-emerald-100">
      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>
      Share
    </button>
  </div>
</div>
              ))}
            </section>

            <HomeLiveStream />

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
                          <LiteYT embed={embed} title={video.title || "Cricket video"} thumb={video.imageUrl} />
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
                    <p className="mt-1 text-[10px] text-gray-500">{match.matchDate || formatTournamentSchedule()} • {match.venue || "Bedauli"}</p>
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

function LiteYT({ embed, title, thumb }: { embed: string; title: string; thumb?: string }) {
  const [play, setPlay] = useState(false);
  const id = embed.split("/embed/")[1]?.split("?")[0] || "";
  const img = thumb || (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "");
  if (play) return <iframe width="640" height="360" src={`${embed}${embed.includes("?") ? "&" : "?"}autoplay=1`} title={title} className="aspect-video w-full rounded bg-black" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />;
  return (
    <button type="button" onClick={() => setPlay(true)} aria-label={`Play ${title}`} className="group relative block aspect-video w-full overflow-hidden rounded bg-slate-900">
      {img && <img src={img} alt={title} width="640" height="360" loading="lazy" decoding="async" className="h-full w-full object-cover transition group-hover:scale-105" />}
      <span className="absolute inset-0 flex items-center justify-center bg-black/25"><span className="flex h-12 w-16 items-center justify-center rounded-2xl bg-red-600 text-lg text-white shadow-lg">▶</span></span>
    </button>
  );
}
