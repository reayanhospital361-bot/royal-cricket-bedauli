"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import MatchOversGraphs from "@/components/MatchOversGraphs";
import { useParams } from "next/navigation";
import { collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTournamentSchedule } from "@/lib/tournamentSchedule";

type TabKey = "info" | "live" | "scorecard" | "squads" | "overs" | "graphs";

type BallRecord = {
  innings?: number;
  over?: number;
  ball?: number;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  runs?: number;
  extraRuns?: number;
  extraType?: string;
  isWicket?: boolean;
  bowlerWicket?: boolean;
  wicketType?: string;
  isLegal?: boolean;
  commentary?: string;
};

type MatchDoc = {
  id?: string;
  title?: string;
  tournamentName?: string;
  teamA?: string;
  teamB?: string;
  teamASquad?: string[];
  teamBSquad?: string[];
  venue?: string;
  status?: string;
  statusText?: string;
  matchDate?: string;
  startDate?: string;
  currentBattingTeam?: string;
  innings?: number;
  runs?: number;
  wickets?: number;
  balls?: number;
  overs?: number;
  firstInnings?: { team?: string; runs?: number; wickets?: number; balls?: number };
  striker?: string;
  bowler?: string;
  scoreHistory?: BallRecord[];
  result?: string;
};

function parseMatchTimestamp(m: Record<string, any> | null): number | null {
  if (!m) return null;
  const dateVal = m.date || m.matchDate || m.startDate;
  const timeVal = String(m.time || m.matchTime || m.startTime || "").trim();
  if (typeof dateVal === "string" && dateVal.trim() && timeVal) {
    const dStr = dateVal.trim();
    const ymd = dStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const hm = timeVal.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (ymd && hm) {
      let hh = Number(hm[1]);
      const mm = Number(hm[2]);
      const ap = (hm[3] || "").toUpperCase();
      if (ap === "PM" && hh < 12) hh += 12;
      if (ap === "AM" && hh === 12) hh = 0;
      const localTs = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), hh, mm, 0).getTime();
      if (!Number.isNaN(localTs)) return localTs;
    }
    const combined = Date.parse(`${dStr}T${timeVal}`) || Date.parse(`${dStr} ${timeVal}`);
    if (!Number.isNaN(combined)) return combined;
  }
  const raw = m.date || m.matchDate || m.scheduledAt || m.startDateTime || m.dateTime || m.startDate;
  if (!raw) return null;
  if (typeof raw === "object" && typeof raw.toDate === "function") return raw.toDate().getTime();
  if (typeof raw === "object" && typeof raw.seconds === "number") return raw.seconds * 1000;
  const dateStr = String(raw).trim();
  if (timeVal && !dateStr.includes("T") && !dateStr.includes(":")) {
    const combined = Date.parse(`${dateStr}T${timeVal}`) || Date.parse(`${dateStr} ${timeVal}`);
    if (!Number.isNaN(combined)) return combined;
  }
  const ymdOnly = dateStr.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymdOnly) {
    return new Date(Number(ymdOnly[1]), Number(ymdOnly[2]) - 1, Number(ymdOnly[3]), 0, 0, 0).getTime();
  }
  const ts = Date.parse(dateStr);
  return Number.isNaN(ts) ? null : ts;
}

function formatCountdown(ts: number | null, nowMs = Date.now()): string | null {
  if (!ts || ts <= nowMs) return null;
  const diff = Math.floor((ts - nowMs) / 1000);
  const h = String(Math.floor(diff / 3600)).padStart(2, "0");
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  const sec = String(diff % 60).padStart(2, "0");
  return `${h}h : ${m}m : ${sec}s`;
}

function formatStartLabel(ts: number | null, fallback: string): string {
  if (!ts) return fallback;
  return new Date(ts).toLocaleString("en-US", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: true
  });
}

function ballsToOvers(balls = 0): string {
  const b = Math.max(0, Number(balls) || 0);
  return `${Math.floor(b / 6)}.${b % 6}`;
}

function calcRR(runs = 0, balls = 0): string {
  return balls ? ((runs * 6) / balls).toFixed(2) : "0.00";
}

type CreaseBatter = { name: string; runs: number; balls: number; fours: number; sixes: number; sr: string; outText?: string };
function getLiveCreaseBatters(batters: CreaseBatter[], liveScore: any): CreaseBatter[] {
  const list = Array.isArray(batters) ? batters : [];
  const byName = new Map(list.map((b) => [String(b.name || "").trim().toLowerCase(), b]));
  const outNames = new Set(
    list
      .filter((b) => b.outText && b.outText !== "batting")
      .map((b) => String(b.name || "").trim().toLowerCase())
  );
  const notOut = list.filter((b) => !b.outText || b.outText === "batting");
  const result: CreaseBatter[] = [];
  const added = new Set<string>();
  const addName = (raw: any) => {
    const nm = String(raw || "").trim();
    if (!nm) return;
    const low = nm.toLowerCase();
    if (added.has(low) || outNames.has(low)) return;
    const found = byName.get(low);
    if (found) {
      result.push(found);
    } else {
      result.push({ name: nm, runs: 0, balls: 0, fours: 0, sixes: 0, sr: "0.00", outText: "batting" });
    }
    added.add(low);
  };
  addName(liveScore?.striker);
  addName(liveScore?.nonStriker);
  for (const b of notOut) {
    const low = String(b.name || "").trim().toLowerCase();
    if (!added.has(low) && !outNames.has(low) && result.length < 2) {
      result.push(b);
      added.add(low);
    }
  }
  return result;
}

function buildInningsData(
  allBalls: BallRecord[],
  innNo: number,
  squad: string[],
  fallback?: { runs?: number; wickets?: number; balls?: number }
) {
  const arr = allBalls.filter((b) => (b.innings || 1) === innNo);
  const batMap: Record<string, { name: string; runs: number; balls: number; fours: number; sixes: number; outText: string }> = {};
  const bowlMap: Record<string, { name: string; balls: number; maidens: number; runs: number; wickets: number }> = {};
  const fow: { batter: string; score: string; over: string }[] = [];
  const commFeed: { overLabel: string; badge: string; badgeType: "four" | "six" | "wicket" | "normal"; text: string }[] = [];
  const extras = { total: 0, b: 0, lb: 0, w: 0, nb: 0 };

  let totalRuns = 0;
  let totalWkts = 0;
  let legalBalls = 0;
  let overRuns = 0;
  let overBalls = 0;

  const partnerships: { p1: string; p1R: number; p1B: number; p2: string; p2R: number; p2B: number; runs: number; balls: number }[] = [];
  let curP = { p1: "", p1R: 0, p1B: 0, p2: "", p2R: 0, p2B: 0, runs: 0, balls: 0 };

  for (const ball of arr) {
    const bName = ball.striker || "Batter";
    const nsName = ball.nonStriker || "";
    const bwName = ball.bowler || "Bowler";
    const r = Number(ball.runs || 0);
    const ex = Number(ball.extraRuns || 0);
    const exType = (ball.extraType || "").toUpperCase();
    const legal = ball.isLegal !== false && exType !== "WD" && exType !== "NB";

    totalRuns += r + ex;
    if (legal) { legalBalls += 1; overBalls += 1; }
    overRuns += r + ex;

    if (ex > 0 || exType) {
      extras.total += ex;
      if (exType === "WD") extras.w += ex || 1;
      else if (exType === "NB") extras.nb += ex || 1;
      else if (exType === "B") extras.b += ex;
      else if (exType === "LB") extras.lb += ex;
    }

    if (!batMap[bName]) batMap[bName] = { name: bName, runs: 0, balls: 0, fours: 0, sixes: 0, outText: "batting" };
    if (exType !== "WD") {
      batMap[bName].runs += r;
      if (legal || exType === "NB") batMap[bName].balls += 1;
      if (r === 4) batMap[bName].fours += 1;
      if (r === 6) batMap[bName].sixes += 1;
    }

    if (!bowlMap[bwName]) bowlMap[bwName] = { name: bwName, balls: 0, maidens: 0, runs: 0, wickets: 0 };
    if (legal) bowlMap[bwName].balls += 1;
    bowlMap[bwName].runs += r + ex;
    if (overBalls === 6) {
      if (overRuns === 0) bowlMap[bwName].maidens += 1;
      overBalls = 0; overRuns = 0;
    }

    if (!curP.p1) curP.p1 = bName;
    else if (!curP.p2 && nsName && nsName !== curP.p1) curP.p2 = nsName;
    else if (!curP.p2 && bName !== curP.p1) curP.p2 = bName;
    curP.runs += r + ex;
    if (legal) curP.balls += 1;
    if (bName === curP.p1) { curP.p1R += r; if (legal) curP.p1B += 1; }
    else if (bName === curP.p2) { curP.p2R += r; if (legal) curP.p2B += 1; }

    const isWkt = Boolean(ball.isWicket || ball.bowlerWicket);
    const ovStr = typeof ball.over === "number" && typeof ball.ball === "number" ? `${ball.over}.${ball.ball}` : (legal && legalBalls > 0 && legalBalls % 6 === 0 ? `${Math.floor(legalBalls / 6) - 1}.6` : ballsToOvers(legalBalls));
    const badge = isWkt ? "W" : exType ? `${exType}${r + ex > 1 ? `+${r + ex}` : ""}` : String(r);
    const badgeType = isWkt ? "wicket" : r === 6 ? "six" : r === 4 ? "four" : "normal";
    const autoText = isWkt
      ? `${bwName} to ${bName}, OUT! ${ball.wicketType || "Wicket"} — score ${totalRuns}-${totalWkts + 1}.`
      : r === 6
      ? `${bwName} to ${bName}, SIX! Bada shot boundary ke bahar.`
      : r === 4
      ? `${bwName} to ${bName}, FOUR! Clean boundary.`
      : exType
      ? `${bwName} to ${bName}, ${exType} (${r + ex} run${r + ex === 1 ? "" : "s"}).`
      : r === 0
      ? `${bwName} to ${bName}, no run.`
      : `${bwName} to ${bName}, ${r} run${r === 1 ? "" : "s"}.`;

    commFeed.push({ overLabel: ovStr, badge, badgeType, text: ball.commentary || autoText });

    if (isWkt) {
      totalWkts += 1;
      batMap[bName].outText = ball.wicketType ? `${ball.wicketType} b ${bwName}` : `b ${bwName}`;
      bowlMap[bwName].wickets += 1;
      fow.push({ batter: bName, score: `${totalRuns}-${totalWkts}`, over: ballsToOvers(legalBalls) });
      partnerships.push({ ...curP });
      curP = { p1: nsName || "", p1R: 0, p1B: 0, p2: "", p2R: 0, p2B: 0, runs: 0, balls: 0 };
    }
  }
  if (curP.runs > 0 || curP.balls > 0) partnerships.push(curP);

  const runs = totalRuns || Number(fallback?.runs || 0);
  const wickets = totalWkts || Number(fallback?.wickets || 0);
  const balls = legalBalls || Number(fallback?.balls || 0);
  const battedNames = new Set(Object.keys(batMap));
  const yetToBat = squad.filter((p) => !battedNames.has(p));

  return {
    runs, wickets, balls, overs: ballsToOvers(balls), crr: calcRR(runs, balls),
    hasData: arr.length > 0 || runs > 0 || balls > 0,
    extras, fow, partnerships, yetToBat,
    currentPartnership: partnerships.length ? partnerships[partnerships.length - 1] : null,
    commentary: commFeed.reverse(),
    batters: Object.values(batMap).map((b) => ({ ...b, sr: b.balls ? ((b.runs * 100) / b.balls).toFixed(2) : "0.00" })),
    bowlers: Object.values(bowlMap).map((bw) => ({ ...bw, overs: ballsToOvers(bw.balls), eco: calcRR(bw.runs, bw.balls) })),
  };
}

export default function MatchDetailPage() {
  const params = useParams<{ id: string }>();
  const matchId = params?.id ?? "";
  const [tab, setTab] = useState<TabKey>("live");
  const [scoreInn, setScoreInn] = useState<number>(1);
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const [teamsDocs, setTeamsDocs] = useState<Array<{ name?: string; captain?: string; players?: Array<string | { name?: string; role?: string }> }>>([]);
  const [playerDocs, setPlayerDocs] = useState<Array<{ name?: string; teamName?: string; role?: string; isCaptain?: boolean }>>([]);
  const [tournamentDocs, setTournamentDocs] = useState<Array<Record<string, any>>>([]);

  useEffect(() => {
    const u1 = onSnapshot(collection(db, "teams"), (snap) => {
      setTeamsDocs(snap.docs.map((d) => d.data() as { name?: string; captain?: string; players?: Array<string | { name?: string; role?: string }> }));
    }, () => {});
    const u2 = onSnapshot(collection(db, "players"), (snap) => {
      setPlayerDocs(snap.docs.map((d) => d.data() as { name?: string; teamName?: string; role?: string; isCaptain?: boolean }));
    }, () => {});
    const u3 = onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournamentDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, () => {});
    return () => { u1(); u2(); u3(); };
  }, []);

  useEffect(() => {
    if (!matchId) return;
    return onSnapshot(doc(db, "publicMatches", matchId), (snap) => {
      if (snap.exists()) setMatch({ id: snap.id, ...(snap.data() as MatchDoc) });
    }, () => {});
  }, [matchId]);

  const teamA = match?.teamA || "Royal Cricket Bedauli";
  const teamB = match?.teamB || "Team B";
  const shortA = teamA.slice(0, 3).toUpperCase();
  const shortB = teamB.slice(0, 3).toUpperCase();
  const tournament = match?.tournamentName || "Royal Cricket Bedauli";
  const scheduleLabel = formatTournamentSchedule(match ?? {});
  const curInn = Number(match?.innings || 1);
  const allHistory = useMemo(() => match?.scoreHistory || [], [match?.scoreHistory]);

  const mMeta = match as Record<string, any> | null;
  const tALow = String(teamA || "").trim().toLowerCase();
  const tBLow = String(teamB || "").trim().toLowerCase();
  const expBat = String(mMeta?.battingTeam || mMeta?.liveScore?.battingTeam || "").trim().toLowerCase();
  const twLow = String(mMeta?.tossWinner || "").trim().toLowerCase();
  const tdLow = String(mMeta?.tossDecision || "").trim().toLowerCase();
  let isTeamBBatNow = match?.currentBattingTeam === "B";
  if (expBat && expBat === tBLow) isTeamBBatNow = true;
  else if (expBat && expBat === tALow) isTeamBBatNow = false;
  else if (curInn === 1 && twLow && tdLow) {
    if (tdLow.includes("bowl")) {
      if (twLow === tALow) isTeamBBatNow = true;
      else if (twLow === tBLow) isTeamBBatNow = false;
    } else if (tdLow.includes("bat")) {
      if (twLow === tALow) isTeamBBatNow = false;
      else if (twLow === tBLow) isTeamBBatNow = true;
    }
  }
  const inn1Team = match?.firstInnings?.team || (curInn === 2 ? (isTeamBBatNow ? teamA : teamB) : (isTeamBBatNow ? teamB : teamA));
  const inn2Team = inn1Team === teamA ? teamB : teamA;
  const { resolvedSquadA, resolvedSquadB, playerRoles } = useMemo(() => {
    const roles: Record<string, string> = {};
    const getTeamPlayers = (tName: string, fallback?: string[]) => {
      const norm = (v?: string) => (v || "").trim().toLowerCase();
      const key = norm(tName);
      const prefix = key.slice(0, 3);
      const isMatch = (candidate?: string) => {
        const c = norm(candidate);
        if (!c || !key) return false;
        return c === key || c.includes(key) || key.includes(c) || (prefix.length === 3 && c.startsWith(prefix));
      };
      const list: string[] = [];
      const add = (name?: string, role?: string) => {
        const n = (name || "").trim();
        if (!n) return;
        if (role) roles[n] = role;
        if (!list.some((x) => x.toLowerCase() === n.toLowerCase())) list.push(n);
      };
      (fallback || []).forEach((n) => add(n));
      teamsDocs
        .filter((t) => isMatch(t.name))
        .forEach((t) => {
          (Array.isArray(t.players) ? t.players : []).forEach((p) => {
            if (typeof p === "string") add(p);
            else add(p?.name, p?.role);
          });
        });
      playerDocs
        .filter((p) => isMatch(p.teamName))
        .forEach((p) => add(p.name, p.role));
      return list;
    };
    return {
      resolvedSquadA: getTeamPlayers(teamA, match?.teamASquad),
      resolvedSquadB: getTeamPlayers(teamB, match?.teamBSquad),
      playerRoles: roles,
    };
  }, [teamA, teamB, match?.teamASquad, match?.teamBSquad, teamsDocs, playerDocs]);

  const inn1Squad = inn1Team === teamA ? resolvedSquadA : resolvedSquadB;
  const inn2Squad = inn2Team === teamA ? resolvedSquadA : resolvedSquadB;

  const inn1 = useMemo(() => {
    const ls = (match as Record<string, any> | null)?.liveScore;
    const fb = match?.firstInnings || (curInn === 1 ? (ls ? { runs: Number(ls.runs ?? 0), wickets: Number(ls.wickets ?? 0), balls: Number(ls.balls ?? 0) } : match ?? undefined) : undefined);
    return buildInningsData(allHistory, 1, inn1Squad, fb);
  }, [allHistory, inn1Squad, match, curInn]);
  const inn2 = useMemo(() => {
    const ls = (match as Record<string, any> | null)?.liveScore;
    const fb = curInn === 2 ? (ls ? { runs: Number(ls.runs ?? 0), wickets: Number(ls.wickets ?? 0), balls: Number(ls.balls ?? 0) } : match ?? undefined) : undefined;
    return buildInningsData(allHistory, 2, inn2Squad, fb);
  }, [allHistory, inn2Squad, match, curInn]);

  const viewInn = scoreInn === 2 ? inn2 : inn1;
  const viewTeam = scoreInn === 2 ? inn2Team : inn1Team;
  const liveInn = inn2.hasData || curInn === 2 ? inn2 : inn1;
  const liveTeam = inn2.hasData || curInn === 2 ? inn2Team : inn1Team;
  const matchStartTs = useMemo(() => {
    const direct = parseMatchTimestamp(match as Record<string, any> | null);
    if (direct) return direct;
    const mAny = match as Record<string, any> | null;
    const t =
      tournamentDocs.find((x) => mAny?.tournamentId && x.id === mAny.tournamentId) ||
      tournamentDocs.find((x) => mAny?.tournamentName && String(x.name || "").trim().toLowerCase() === String(mAny.tournamentName).trim().toLowerCase()) ||
      tournamentDocs.find((x) => x.startDate || x.scheduledAt) ||
      tournamentDocs[0] ||
      null;
    return parseMatchTimestamp(t);
  }, [match, tournamentDocs]);
  const countdownText = useMemo(() => formatCountdown(matchStartTs, nowMs), [matchStartTs, nowMs]);
  const startLabelText = useMemo(() => formatStartLabel(matchStartTs, scheduleLabel), [matchStartTs, scheduleLabel]);
  const isTimeUp = Boolean(matchStartTs && nowMs >= matchStartTs);
  const statusLower = (match?.status || "upcoming").toLowerCase();
  const isLiveStatus = ["live", "in_progress", "ongoing", "innings_break"].includes(statusLower);
  const mLiveAny = (match as Record<string, any> | null)?.liveScore || {};
  const hasLiveScore = Number(mLiveAny.runs || 0) > 0 || Number(mLiveAny.wickets || 0) > 0 || Number(mLiveAny.balls || 0) > 0 || Number(mLiveAny.overs || 0) > 0;
  const isUpcoming = !isTimeUp && !isLiveStatus && !hasLiveScore && !inn1.hasData && !inn2.hasData && !match?.result && statusLower !== "completed";
  const statusLine = match?.result || match?.statusText || `${(isLiveStatus || hasLiveScore ? "LIVE" : match?.status || "UPCOMING").toUpperCase()} · ${match?.venue || "Bedauli"}`;

  const tabs: { key: TabKey; label: string }[] = [
    { key: "info", label: "Info" }, { key: "live", label: "Live" }, { key: "scorecard", label: "Scorecard" },
    { key: "squads", label: "Squads" }, { key: "overs", label: "Overs" }, { key: "graphs", label: "Graphs" },
  ];

  return (
    <div style={{ position: "fixed", inset: 0, width: "100vw", maxWidth: "100vw", margin: 0, padding: "0 0 84px 0", zIndex: 9999 }} className="overflow-y-auto overflow-x-hidden bg-[#f3f4f6] text-[#111827]">
      <header className="sticky top-0 z-20 w-full bg-[#009270] !text-white shadow-sm">
        <div className="flex w-full items-center justify-between px-4 py-3">
          <Link href="/" className="text-lg font-bold leading-none !text-white !no-underline">←</Link>
          <Link href="/" className="text-base font-extrabold tracking-tight !text-white !no-underline">Royal Cricket</Link>
          <span className="w-8" />
        </div>
        <div className="flex w-full items-start justify-between gap-2 px-4 pb-2">
          <h1 className="!m-0 text-[13px] font-medium leading-snug !text-white">
            {teamA} vs {teamB}, {match?.title || "Match"}, {tournament} - {tab === "scorecard" ? "Scorecard" : "Commentary"}
          </h1>
          <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold !text-white">● Live</span>
        </div>
        <nav className="flex w-full gap-5 overflow-x-auto px-4 text-sm font-semibold">
          {tabs.map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)} className={`shrink-0 !bg-transparent border-b-[3px] px-0 pb-2.5 pt-1 ${tab === t.key ? "border-white !text-white" : "border-transparent !text-white/80"}`}>{t.label}</button>
          ))}
        </nav>
      </header>

      {tab === "live" && isUpcoming && (
        <div className="w-full bg-white">
          <section className="border-b border-gray-200 px-4 py-7 text-center">
            <div className="text-2xl font-extrabold tracking-wide text-gray-900">
              {countdownText || (isTimeUp ? "Match starting soon" : "UPCOMING")}
            </div>
            <p className="mt-3 text-sm font-medium text-[#c27803]">
              Match starts at {startLabelText}
            </p>
          </section>

          <section className="flex w-full gap-2.5 overflow-x-auto border-b-4 border-gray-100 bg-white px-4 py-3 text-xs font-semibold text-gray-700">
            <Link href="/records" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">↗ Series Stats</Link>
            <Link href="/points-table" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">⊞ Table</Link>
            <Link href="/matches" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">▦ Schedule</Link>
            <button type="button" onClick={() => setTab("scorecard")} className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800">▤ Scorecard</button>
          </section>

          <section className="w-full bg-white px-4 py-4">
            <h2 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-900">Squads:</h2>
            <div className="mt-3 space-y-4 text-[13px] leading-relaxed text-gray-700">
              <p>
                <strong className="text-gray-900">{teamA} Squad:</strong>{" "}
                {(() => {
  const norm = (v: string) => v.toLowerCase().replace(/\bclub\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const nT = norm(teamA || "");
  const teamCap = teamsDocs.find((t) => {
    const n = norm(t.name || "");
    return n === nT || (n && nT && (n.includes(nT) || nT.includes(n)));
  })?.captain?.trim() || "";
  const isPlayerCap = (pName: string) =>
    (teamCap && pName.trim().toLowerCase() === teamCap.toLowerCase()) ||
    playerDocs.some((pd) => pd.isCaptain && (pd.name || "").trim().toLowerCase() === pName.trim().toLowerCase());
  const list = [...resolvedSquadA];
  if (teamCap && !list.some((p) => p.trim().toLowerCase() === teamCap.toLowerCase())) list.unshift(teamCap);
  return list.length ? list.map((p) => (isPlayerCap(p) ? `${p} (C)` : p)).join(", ") : "Squad list will be updated before toss.";
})()}
              </p>
              <p>
                <strong className="text-gray-900">{teamB} Squad:</strong>{" "}
                {(() => {
  const norm = (v: string) => v.toLowerCase().replace(/\bclub\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const nT = norm(teamB || "");
  const teamCap = teamsDocs.find((t) => {
    const n = norm(t.name || "");
    return n === nT || (n && nT && (n.includes(nT) || nT.includes(n)));
  })?.captain?.trim() || "";
  const isPlayerCap = (pName: string) =>
    (teamCap && pName.trim().toLowerCase() === teamCap.toLowerCase()) ||
    playerDocs.some((pd) => pd.isCaptain && (pd.name || "").trim().toLowerCase() === pName.trim().toLowerCase());
  const list = [...resolvedSquadB];
  if (teamCap && !list.some((p) => p.trim().toLowerCase() === teamCap.toLowerCase())) list.unshift(teamCap);
  return list.length ? list.map((p) => (isPlayerCap(p) ? `${p} (C)` : p)).join(", ") : "Squad list will be updated before toss.";
})()}
              </p>
            </div>
          </section>
        </div>
      )}

      {tab === "live" && !isUpcoming && (
        <div className="w-full">
          <section className="w-full bg-white px-4 pb-3 pt-4">
            <p className="!m-0 text-[13px] font-medium text-[#b91c1c]">{statusLine}</p>
            <div className="mt-2.5">
              <div className="text-sm font-bold text-gray-900">{liveTeam}</div>
              <div className="mt-0.5 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight text-gray-900">{liveInn.runs}-{liveInn.wickets}</span>
                <span className="text-base font-medium text-gray-500">({liveInn.overs})</span>
              </div>
              <div className="mt-1.5 flex items-center gap-4 text-xs text-gray-600">
                <span>CRR <strong className="text-gray-900">{liveInn.crr}</strong></span>
                {inn2.hasData && <span>1st Inn: <strong className="text-gray-900">{inn1Team} {inn1.runs}-{inn1.wickets} ({inn1.overs})</strong></span>}
              </div>
            </div>
          </section>

          <section className="flex w-full items-center justify-between gap-2 border-y border-gray-200 bg-white px-4 py-2.5 text-[11px]">
            <span className="shrink-0 text-gray-600">
              P&apos;SHIP <strong className="text-gray-900">{liveInn.currentPartnership ? `${liveInn.currentPartnership.runs}(${liveInn.currentPartnership.balls})` : "0(0)"}</strong>
            </span>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
              <span className="shrink-0 font-bold text-gray-700">{shortA} 50%</span>
              <div className="flex h-1.5 w-20 overflow-hidden rounded-full bg-gray-200">
                <div className="w-1/2 bg-[#eab308]" /><div className="w-1/2 bg-[#111827]" />
              </div>
              <span className="shrink-0 font-bold text-gray-700">50% {shortB}</span>
            </div>
            <button type="button" onClick={() => setTab("scorecard")} className="shrink-0 !bg-transparent p-0 font-bold !text-[#1d4ed8]">More</button>
          </section>

          <section className="w-full bg-white px-4 py-3 text-xs">
            <div className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] border-b border-gray-100 pb-2 text-gray-500">
              <span>Batter</span><span className="text-right">R</span><span className="text-right">B</span><span className="text-right">4s</span><span className="text-right">6s</span><span className="text-right">SR</span>
            </div>
            <div className="divide-y divide-gray-100">
              {liveInn.batters.length ? getLiveCreaseBatters(liveInn.batters, (match as Record<string, any> | null)?.liveScore).map((b, i) => (
                <div key={i} className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] items-center py-2.5">
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{b.name}{((match as Record<string, any> | null)?.liveScore?.striker || match?.striker) === b.name ? " *" : ""}</span>
                  <span className="text-right font-bold text-gray-900">{b.runs}</span>
                  <span className="text-right text-gray-700">{b.balls}</span>
                  <span className="text-right text-gray-700">{b.fours}</span>
                  <span className="text-right text-gray-700">{b.sixes}</span>
                  <span className="text-right text-gray-700">{b.sr}</span>
                </div>
              )) : <p className="py-2.5 text-gray-500">Waiting for live batting data...</p>}
            </div>

            <div className="mt-4 grid grid-cols-[1fr_32px_28px_32px_28px_46px] border-b border-gray-100 pb-2 text-gray-500">
              <span>Bowler</span><span className="text-right">O</span><span className="text-right">M</span><span className="text-right">R</span><span className="text-right">W</span><span className="text-right">ECO</span>
            </div>
            <div className="divide-y divide-gray-100">
              {liveInn.bowlers.length ? liveInn.bowlers.slice(-1).map((bw, i) => (
                <div key={i} className="grid grid-cols-[1fr_32px_28px_32px_28px_46px] items-center py-2.5">
                  <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{bw.name} *</span>
                  <span className="text-right text-gray-700">{bw.overs}</span>
                  <span className="text-right text-gray-700">{bw.maidens}</span>
                  <span className="text-right text-gray-700">{bw.runs}</span>
                  <span className="text-right font-bold text-gray-900">{bw.wickets}</span>
                  <span className="text-right text-gray-700">{bw.eco}</span>
                </div>
              )) : <p className="py-2.5 text-gray-500">Waiting for live bowling data...</p>}
            </div>
          </section>

          <section className="mt-1.5 flex w-full gap-2.5 overflow-x-auto bg-white px-4 py-3 text-xs font-semibold text-gray-700">
            <button type="button" onClick={() => setTab("graphs")} className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800">◔ Graphs</button>
            <Link href="/records" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">↗ Series Stats</Link>
            <Link href="/matches" className="shrink-0 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 !text-gray-800 !no-underline">▦ Schedule</Link>
          </section>

          {/* Real Ball-by-Ball Commentary */}
          <section className="mt-2 w-full bg-white px-4 py-3">
            <h2 className="border-b border-gray-100 pb-2 text-xs font-bold uppercase tracking-wide text-gray-500">Live Commentary</h2>
            <div className="divide-y divide-gray-100">
              {liveInn.commentary.length ? liveInn.commentary.slice(0, 30).map((c, idx) => (
                <div key={idx} className="flex items-start gap-3 py-3 text-xs">
                  <div className="flex w-10 shrink-0 flex-col items-center gap-1">
                    <span className="font-bold text-gray-700">{c.overLabel}</span>
                    <span className={`flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                      c.badgeType === "wicket" ? "bg-[#dc2626] text-white" :
                      c.badgeType === "six" ? "bg-[#7c3aed] text-white" :
                      c.badgeType === "four" ? "bg-[#009270] text-white" :
                      "bg-gray-100 text-gray-800"
                    }`}>{c.badge}</span>
                  </div>
                  <p className="!m-0 flex-1 leading-relaxed text-gray-800">{c.text}</p>
                </div>
              )) : <p className="py-4 text-xs text-gray-500">Ball-by-ball commentary match shuru hone par yahan live aayegi.</p>}
            </div>
          </section>
        </div>
      )}

      {tab === "scorecard" && (
        <div className="w-full bg-white text-xs">
          <div className="px-4 pb-3 pt-3">
            <p className="!m-0 text-[13px] font-medium text-[#b91c1c]">{statusLine}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setScoreInn(1)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${scoreInn === 1 ? "bg-[#009270] !text-white" : "bg-[#e5ece9] !text-[#1f2937]"}`}>{inn1Team} (1st Inn)</button>
              <button type="button" onClick={() => setScoreInn(2)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${scoreInn === 2 ? "bg-[#009270] !text-white" : "bg-[#e5ece9] !text-[#1f2937]"}`}>{inn2Team} (2nd Inn)</button>
            </div>
          </div>
          <div className="flex items-center justify-between bg-[#007a5e] px-4 py-2.5 text-sm font-bold text-white">
            <span>{viewTeam} {scoreInn === 1 ? "1st" : "2nd"} Innings</span>
            <span>{viewInn.runs}-{viewInn.wickets} ({viewInn.overs} Ov)</span>
          </div>
          <div className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] bg-[#eceff1] px-4 py-2 font-semibold text-gray-700">
            <span>Batter</span><span className="text-right">R</span><span className="text-right">B</span><span className="text-right">4s</span><span className="text-right">6s</span><span className="text-right">SR</span>
          </div>
          <div className="divide-y divide-gray-100">
            {viewInn.batters.length ? viewInn.batters.map((b, i) => (
              <div key={i} className="grid grid-cols-[1fr_32px_32px_28px_28px_46px] items-center px-4 py-2.5">
                <div className="pr-2"><div className="font-semibold text-[#1d4ed8]">{b.name}</div><div className="text-[11px] text-gray-500">{b.outText}</div></div>
                <span className="text-right font-bold text-gray-900">{b.runs}</span><span className="text-right">{b.balls}</span><span className="text-right">{b.fours}</span><span className="text-right">{b.sixes}</span><span className="text-right">{b.sr}</span>
              </div>
            )) : <p className="px-4 py-3 text-gray-500">Yet to bat</p>}
          </div>
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-2.5">
            <span className="font-bold text-gray-900">Extras</span>
            <span><strong>{viewInn.extras.total}</strong> (b {viewInn.extras.b}, lb {viewInn.extras.lb}, w {viewInn.extras.w}, nb {viewInn.extras.nb}, p 0)</span>
          </div>
          <div className="flex items-center justify-between bg-[#e6f4ee] px-4 py-2.5 font-bold text-gray-900">
            <span>Total</span><span>{viewInn.runs}-{viewInn.wickets} ({viewInn.overs} Overs, RR: {viewInn.crr})</span>
          </div>
          <div className="border-b border-gray-200 bg-white px-4 py-3">
            <div className="font-bold text-gray-900">Yet to Bat</div>
            <p className="mt-1.5 leading-relaxed text-[#1d4ed8]">
              {viewInn.yetToBat.length ? viewInn.yetToBat.join(", ") : "Squad list pending"}
            </p>
          </div>
          <div className="grid grid-cols-[1fr_32px_28px_32px_28px_46px] bg-[#eceff1] px-4 py-2 font-semibold text-gray-700">
            <span>Bowler</span><span className="text-right">O</span><span className="text-right">M</span><span className="text-right">R</span><span className="text-right">W</span><span className="text-right">ECO</span>
          </div>
          <div className="divide-y divide-gray-100">
            {viewInn.bowlers.map((bw, i) => (
              <div key={i} className="grid grid-cols-[1fr_32px_28px_32px_28px_46px] items-center px-4 py-2.5">
                <span className="truncate pr-2 font-semibold text-[#1d4ed8]">{bw.name}</span><span className="text-right">{bw.overs}</span><span className="text-right">{bw.maidens}</span><span className="text-right">{bw.runs}</span><span className="text-right font-bold">{bw.wickets}</span><span className="text-right">{bw.eco}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[1fr_70px_60px] bg-[#eceff1] px-4 py-2 font-semibold text-gray-700">
            <span>Fall of Wickets</span><span className="text-right">Score</span><span className="text-right">Over</span>
          </div>
          <div className="divide-y divide-gray-100">
            {viewInn.fow.length ? viewInn.fow.map((f, i) => (
              <div key={i} className="grid grid-cols-[1fr_70px_60px] px-4 py-2.5">
                <span className="font-semibold text-[#1d4ed8]">{f.batter}</span><span className="text-right">{f.score}</span><span className="text-right">{f.over}</span>
              </div>
            )) : <p className="px-4 py-2.5 text-gray-500">No wickets yet</p>}
          </div>
          <div className="bg-[#eceff1] px-4 py-2 font-semibold text-gray-700">Partnerships</div>
          <div className="divide-y divide-gray-100">
            {viewInn.partnerships.length ? viewInn.partnerships.map((p, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5">
                <span className="truncate"><span className="font-semibold text-[#1d4ed8]">{p.p1 || "-"}</span> {p.p1R}({p.p1B})</span>
                <span className="font-bold text-gray-900">{p.runs}({p.balls})</span>
                <span className="truncate text-right">{p.p2R}({p.p2B}) <span className="font-semibold text-[#1d4ed8]">{p.p2 || "-"}</span></span>
              </div>
            )) : <p className="px-4 py-2.5 text-gray-500">No partnership data yet</p>}
          </div>
        </div>
      )}

      {tab === "squads" && (() => {
        let sqA = [...resolvedSquadA];
        let sqB = [...resolvedSquadB];
            const findCap = (target: string) => {
              const norm = (v: string) => v.toLowerCase().replace(/\bclub\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
              const nTarget = norm(target || "");
              if (!nTarget) return "";
              const hit = teamsDocs.find((t) => {
                const nName = norm(t.name || "");
                return nName === nTarget || (nName && (nName.includes(nTarget) || nTarget.includes(nName)));
              });
              return hit?.captain?.trim() || "";
            };
            const capA = findCap(teamA);
            const capB = findCap(teamB);
            const isCap = (p: string, cap: string) => Boolean((cap && p.trim().toLowerCase() === cap.toLowerCase()) || playerDocs.some((pd) => pd.isCaptain && (pd.name || "").trim().toLowerCase() === p.trim().toLowerCase()));
            if (capA && !sqA.some((p) => isCap(p, capA))) sqA = [capA, ...sqA];
            if (capB && !sqB.some((p) => isCap(p, capB))) sqB = [capB, ...sqB];
        const maxRows = Math.max(sqA.length, sqB.length);
        const getInitials = (name: string) =>
          name.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "P";
        const getRole = (name: string) => playerRoles[name] ||
          /\(wk\)/i.test(name) ? "WK-Batter" : /\(c\)/i.test(name) ? "Captain" : "Player";

        return (
          <section className="w-full bg-white text-xs">
            <div className="flex items-center justify-between bg-[#e3f2ed] px-4 py-3 text-sm font-extrabold text-gray-900">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-8 items-center justify-center rounded bg-[#009270] text-[10px] font-bold text-white">{shortA}</span>
                <span>{teamA}</span>
              </div>
              <div className="flex items-center gap-2">
                <span>{teamB}</span>
                <span className="flex h-6 w-8 items-center justify-center rounded bg-[#111827] text-[10px] font-bold text-white">{shortB}</span>
              </div>
            </div>

            <div className="bg-[#f1f3f4] py-2 text-center text-sm font-bold text-gray-700">
              Playing XI
            </div>

            {maxRows === 0 ? (
              <p className="px-4 py-6 text-center text-gray-500">Playing XI toss ke baad update hogi.</p>
            ) : (
              <div className="divide-y divide-gray-200">
                {Array.from({ length: maxRows }).map((_, idx) => {
                  const pA = sqA[idx];
                  const pB = sqB[idx];
                  return (
                    <div key={idx} className="grid grid-cols-2 divide-x divide-gray-200">
                      <div className="flex items-center gap-2.5 px-3 py-3">
                        {pA ? (
                          <>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e6f4ee] text-xs font-extrabold text-[#007a5e]">
                              {getInitials(pA)}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold text-gray-900">{pA}{isCap(pA, capA) ? " (C)" : ""}</div>
                              <div className="text-[11px] text-gray-500">{getRole(pA)}</div>
                            </div>
                          </>
                        ) : <div className="h-10" />}
                      </div>

                      <div className="flex items-center justify-end gap-2.5 px-3 py-3 text-right">
                        {pB ? (
                          <>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold text-gray-900">{pB}{isCap(pB, capB) ? " (C)" : ""}</div>
                              <div className="text-[11px] text-gray-500">{getRole(pB)}</div>
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5e7eb] text-xs font-extrabold text-gray-800">
                              {getInitials(pB)}
                            </div>
                          </>
                        ) : <div className="h-10" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })()}

      {tab === "info" && (
        <section className="w-full divide-y divide-gray-100 bg-white px-4 py-2 text-sm">
          <div className="flex justify-between py-3"><span className="text-gray-500">Match</span><span className="font-medium">{teamA} vs {teamB}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Series</span><span className="font-medium">{tournament}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Schedule</span><span className="font-medium">{scheduleLabel}</span></div>
          <div className="flex justify-between py-3"><span className="text-gray-500">Venue</span><span className="font-medium">{match?.venue || "Bedauli"}</span></div>
        </section>
      )}

      {(tab === "overs" || tab === "graphs") && (
        <MatchOversGraphs
          tab={tab}
          allHistory={allHistory}
          inn1Team={inn1Team}
          inn2Team={inn2Team}
          inn1={inn1}
          inn2={inn2}
          scoreInn={scoreInn}
          setScoreInn={setScoreInn}
        />
      )}

      <footer className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around border-t border-gray-200 bg-white py-2 text-[11px] font-medium text-gray-600">
        <Link href="/" className="flex flex-col items-center !text-gray-600 !no-underline"><span>🏠</span><span>Home</span></Link>
        <Link href="/matches" className="flex flex-col items-center font-bold !text-[#009270] !no-underline"><span>🏏</span><span>Matches</span></Link>
        <Link href="/tournament-center" className="flex flex-col items-center !text-gray-600 !no-underline"><span>🏆</span><span>Series</span></Link>
        <Link href="/videos" className="flex flex-col items-center !text-gray-600 !no-underline"><span>▶</span><span>Videos</span></Link>
        <Link href="/news" className="flex flex-col items-center !text-gray-600 !no-underline"><span>📰</span><span>News</span></Link>
      </footer>
    </div>
  );
}
