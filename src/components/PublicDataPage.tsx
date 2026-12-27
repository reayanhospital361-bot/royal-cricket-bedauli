"use client";

import { formatTournamentSchedule } from "@/lib/tournamentSchedule";
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicShell } from "@/components/PublicShell";

type Item = Record<string, any> & { id: string };

export default function PublicDataPage({
  title, subtitle, collectionName, kind = "general"
}: {
  title: string;
  subtitle: string;
  collectionName: string | null;
  kind?: "general" | "matches" | "scorecards" | "records";
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!collectionName) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    return onSnapshot(collection(db, collectionName), snapshot => {
      setItems(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Item)));
      setLoading(false);
    }, error => {
      console.error("Public page data error:", error);
      setLoading(false);
    });
  }, [collectionName]);

  const visible = kind === "matches"
    ? items.filter(m => m.status !== "Completed")
    : kind === "scorecards" || kind === "records"
      ? items.filter(m => m.status === "Completed")
      : items;

  const getOvers = (balls = 0) =>
    `${Math.floor(Number(balls) / 6)}.${Number(balls) % 6}`;

  const emptyText = kind === "matches"
    ? "Abhi koi upcoming ya live match nahi hai."
    : kind === "scorecards"
      ? "Abhi completed scorecards available nahi hain."
      : kind === "records"
        ? "Match records abhi available nahi hain."
        : "Admin dwara data add hote hi yahan automatically dikhai dega.";

  return (
    <PublicShell title={title} subtitle={subtitle}>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Total Entries</p>
          <p className="mt-1 text-2xl font-black text-[#007a5e]">{visible.length}</p>
        </div>
        <div className="rounded-xl border border-green-100 bg-white p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Royal Cricket</p>
          <p className="mt-1 text-lg font-black text-[#183b30]">Bedauli</p>
        </div>
        <div className="col-span-2 rounded-xl border border-green-100 bg-white p-4 shadow-sm sm:col-span-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Location</p>
          <p className="mt-1 text-sm font-black text-[#183b30]">Kapilvastu, Nepal</p>
        </div>
      </div>

      {loading ? (
        <div className="rounded-xl border border-gray-100 bg-white p-10 text-center">
          <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-4 border-green-100 border-t-[#009270]" />
          <p className="text-sm font-bold text-[#007a5e]">Loading data...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-green-100 bg-white p-10 text-center shadow-sm">
          <div className="mb-3 text-5xl">
            {kind === "matches" ? "🏏" : kind === "scorecards" ? "📋" : kind === "records" ? "🏆" : "👥"}
          </div>
          <h2 className="text-lg font-black text-[#183b30]">No Data Available</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">{emptyText}</p>
          <a href="/" className="mt-5 inline-block rounded-lg bg-[#009270] px-5 py-2.5 text-xs font-black text-white hover:bg-[#007a5e]">
            BACK TO HOME
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map(item => {
            const name = item.name || item.teamName || item.tournamentName || item.title || "Royal Cricket Bedauli";
            const isMatch = Boolean(item.teamA || item.teamB);
            const score = item.liveScore || {};
            const first = item.inningsScores?.["1"];
            const second = item.inningsScores?.["2"];
            const live = item.status === "Live";
            const completed = item.status === "Completed";

            return (
              <article key={item.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                {isMatch ? (
                  <>
                    <div className="flex items-center justify-between gap-2 border-b border-gray-100 bg-[#f7faf8] px-4 py-3">
                      <span className="truncate text-xs font-bold text-[#007a5e]">{item.tournament || "Friendly Match"}</span>
                      <span className={`shrink-0 rounded px-2.5 py-1 text-[9px] font-black ${live ? "bg-red-100 text-red-700" : completed ? "bg-gray-100 text-gray-700" : "bg-yellow-100 text-yellow-800"}`}>
                        {live ? "● LIVE" : completed ? "COMPLETED" : "UPCOMING"}
                      </span>
                    </div>
                    <div className="p-5">
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                        <div className="min-w-0">
                          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#e8f5ed] text-xl">🏏</div>
                          <p className="break-words text-sm font-black text-[#183b30]">{item.teamA || "Team A"}</p>
                        </div>
                        <span className="text-xs font-black text-gray-400">VS</span>
                        <div className="min-w-0">
                          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#fff5df] text-xl">🏏</div>
                          <p className="break-words text-sm font-black text-[#183b30]">{item.teamB || "Team B"}</p>
                        </div>
                      </div>

                      {live && (
                        <div className="mt-4 rounded-lg bg-[#edf7f0] p-4 text-center">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#007a5e]">Live Score</p>
                          <p className="mt-1 text-3xl font-black text-[#183b30]">{score.runs || 0}/{score.wickets || 0}</p>
                          <p className="mt-1 text-xs text-gray-600">Overs {getOvers(score.balls || 0)} / {item.overs || "-"}</p>
                        </div>
                      )}

                      {completed && (
                        <div className="mt-4 rounded-lg bg-[#edf7f0] p-4">
                          {first && <p className="text-xs font-bold text-gray-700">1st Innings: {first.runs || 0}/{first.wickets || 0} ({getOvers(first.balls || 0)} ov)</p>}
                          {second && <p className="mt-1 text-xs font-bold text-gray-700">2nd Innings: {second.runs || 0}/{second.wickets || 0} ({getOvers(second.balls || 0)} ov)</p>}
                          <p className="mt-3 text-sm font-black text-[#007a5e]">{item.result || item.winner || "Match completed"}</p>
                        </div>
                      )}

                      {!live && !completed && (
                        <div className="mt-4 rounded-lg bg-[#f7faf8] p-3 text-center text-xs text-gray-600">
                          {item.matchDate || formatTournamentSchedule()} • {item.overs || "-"} Overs
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-3 text-[10px] text-gray-500">
                        <span>📍 {item.venue || "Bedauli"}</span>
                        <span>{item.matchDate || ""}</span>
                      </div>
                      {kind === "records" && (
                        <p className="mt-3 rounded bg-gray-50 p-2 text-xs text-gray-600">
                          Score history: {Array.isArray(item.scoreHistory) ? item.scoreHistory.length : 0} entries
                        </p>
                      )}
                    </div>
                    <div className="border-t border-gray-100 bg-[#f8faf8] px-4 py-3">
                      <a href={live ? "/live-score" : completed ? "/scorecards" : "/matches"} className="text-xs font-black text-[#007a5e]">
                        {live ? "VIEW LIVE SCORE →" : completed ? "VIEW SCORECARD →" : "MATCH DETAILS →"}
                      </a>
                    </div>
                  </>
                ) : (
                  <div className="p-5">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#e8f5ed] text-2xl">
                      {collectionName === "teams" ? "👥" : collectionName === "tournaments" ? "🏆" : "🏏"}
                    </div>
                    <h2 className="text-lg font-black text-[#183b30]">{name}</h2>
                    {item.description && <p className="mt-2 text-sm leading-6 text-gray-600">{item.description}</p>}
                    {Array.isArray(item.players) && (
                      <div className="mt-4 rounded-lg bg-[#edf7f0] p-3">
                        <p className="text-xs font-black text-[#007a5e]">TEAM PLAYERS</p>
                        <p className="mt-1 text-lg font-black text-[#183b30]">{item.players.length} Players</p>
                        <div className="mt-2 space-y-1">
                          {item.players.slice(0, 11).map((player: any, index: number) => (
                            <p key={index} className="text-xs text-gray-600">
                              {index + 1}. {typeof player === "string" ? player : player?.name || player?.playerName || "Player"}
                            </p>
                          ))}
                        </div>
                      </div>
                    )}
                    {item.venue && <p className="mt-3 text-xs text-gray-600">📍 Venue: {item.venue}</p>}
                    {item.date && <p className="mt-1 text-xs text-gray-600">📅 Date: {item.date}</p>}
                    {item.matchDate && <p className="mt-1 text-xs text-gray-600">📅 {item.matchDate}</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </PublicShell>
  );
}