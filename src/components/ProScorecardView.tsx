"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type BallRecord = {
  id?: number;
  innings?: number;
  over?: string;
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  runs?: number;
  batterRuns?: number;
  extraRuns?: number;
  extraType?: string;
  extrasType?: string;
  wicket?: boolean;
  bowlerWicket?: boolean;
  wicketType?: string;
  fielder?: string;
  outBatter?: string;
  legal?: boolean;
};

type MatchDoc = {
  id: string;
  tournamentName?: string;
  round?: string;
  venue?: string;
  date?: string;
  teamA: string;
  teamB: string;
  battingTeam?: string;
  bowlingTeam?: string;
  status?: string;
  result?: string;
  overs?: number;
  firstInnings?: { team?: string; runs?: number; wickets?: number; overs?: string };
  scoreHistory?: BallRecord[];
  createdAt?: number;
};

function fmtOvers(balls: number) {
  return `${Math.floor(balls / 6)}.${balls % 6}`;
}

function buildInningsStats(history: BallRecord[], inningsNum: number) {
  const balls = history.filter((b) => (b.innings || 1) === inningsNum);
  const batterOrder: string[] = [];
  const batters: Record<string, { name: string; r: number; b: number; fours: number; sixes: number; out: boolean; dismissal: string }> = {};
  const bowlerOrder: string[] = [];
  const bowlers: Record<string, { name: string; balls: number; r: number; w: number; maidens: number }> = {};
  const fow: { wkt: number; runs: number; batter: string; over: string }[] = [];

  let totalRuns = 0;
  let totalWkts = 0;
  let legalBalls = 0;
  let wd = 0, nb = 0, bye = 0, lb = 0;
  let curOverBowler = "";
  let curOverLegal = 0;
  let curOverRuns = 0;

  const ensureBatter = (name?: string) => {
    if (!name) return;
    if (!batters[name]) {
      batterOrder.push(name);
      batters[name] = { name, r: 0, b: 0, fours: 0, sixes: 0, out: false, dismissal: "not out" };
    }
  };

  for (const ball of balls) {
    ensureBatter(ball.striker);
    ensureBatter(ball.nonStriker);

    const ex = (ball.extraType || ball.extrasType || "").toLowerCase();
    const bRuns = Number(ball.batterRuns || 0);
    const eRuns = Number(ball.extraRuns || 0);
    const tRuns = typeof ball.runs === "number" ? ball.runs : bRuns + eRuns;

    totalRuns += tRuns;
    if (ball.legal !== false) legalBalls += 1;

    if (ex.includes("wide")) wd += eRuns || tRuns;
    else if (ex.includes("no")) nb += eRuns || 1;
    else if (ex.includes("leg")) lb += eRuns || tRuns;
    else if (ex.includes("bye")) bye += eRuns || tRuns;

    if (ball.striker && batters[ball.striker]) {
      batters[ball.striker].r += bRuns;
      if (!ex.includes("wide")) batters[ball.striker].b += 1;
      if (bRuns === 4) batters[ball.striker].fours += 1;
      if (bRuns === 6) batters[ball.striker].sixes += 1;
    }

    if (ball.bowler) {
      if (!bowlers[ball.bowler]) {
        bowlerOrder.push(ball.bowler);
        bowlers[ball.bowler] = { name: ball.bowler, balls: 0, r: 0, w: 0, maidens: 0 };
      }
      const conceded = ex.includes("bye") || ex.includes("leg") ? 0 : tRuns;
      bowlers[ball.bowler].r += conceded;
      if (ball.legal !== false) bowlers[ball.bowler].balls += 1;
      if (ball.bowlerWicket) bowlers[ball.bowler].w += 1;

      if (curOverBowler !== ball.bowler) {
        curOverBowler = ball.bowler;
        curOverLegal = 0;
        curOverRuns = 0;
      }
      curOverRuns += conceded;
      if (ball.legal !== false) {
        curOverLegal += 1;
        if (curOverLegal === 6) {
          if (curOverRuns === 0) bowlers[ball.bowler].maidens += 1;
          curOverLegal = 0;
          curOverRuns = 0;
        }
      }
    }

    if (ball.wicket) {
      totalWkts += 1;
      const outName = ball.outBatter || ball.striker || "Batter";
      ensureBatter(outName);
      const wt = (ball.wicketType || "Out").toLowerCase();
      const bwl = ball.bowler || "";
      const fld = ball.fielder || "";
      let desc = ball.wicketType || "out";
      if (wt.includes("caught")) desc = fld ? `c ${fld} b ${bwl}` : `c & b ${bwl}`;
      else if (wt.includes("bowled")) desc = `b ${bwl}`;
      else if (wt.includes("lbw")) desc = `lbw b ${bwl}`;
      else if (wt.includes("stump")) desc = fld ? `st ${fld} b ${bwl}` : `st b ${bwl}`;
      else if (wt.includes("run out")) desc = fld ? `run out (${fld})` : "run out";

      if (batters[outName]) {
        batters[outName].out = true;
        batters[outName].dismissal = desc;
      }
      fow.push({ wkt: totalWkts, runs: totalRuns, batter: outName, over: ball.over || fmtOvers(legalBalls) });
    }
  }

  return {
    totalRuns,
    totalWkts,
    legalBalls,
    rr: legalBalls > 0 ? ((totalRuns / legalBalls) * 6).toFixed(2) : "0.00",
    extras: { total: wd + nb + bye + lb, wd, nb, bye, lb },
    batters: batterOrder.map((n) => batters[n]),
    bowlers: bowlerOrder.map((n) => bowlers[n]),
    fow,
  };
}

export default function ProScorecardView({ isAdmin = false }: { isAdmin?: boolean }) {
  const [matches, setMatches] = useState<MatchDoc[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [inningsTab, setInningsTab] = useState<1 | 2>(1);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as MatchDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setMatches(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((m) => m.status === "Live") || list[0];
        setSelectedId(live.id);
      }
    });
    return () => unsub();
  }, [selectedId]);

  const match = useMemo(() => matches.find((m) => m.id === selectedId) || null, [matches, selectedId]);
  const history = match?.scoreHistory || [];
  const inn1 = useMemo(() => buildInningsStats(history, 1), [history]);
  const inn2 = useMemo(() => buildInningsStats(history, 2), [history]);
  const active = inningsTab === 1 ? inn1 : inn2;

  const inn1Team = match?.firstInnings?.team || match?.teamA || "Innings 1";
  const inn2Team = inn1Team === match?.teamA ? match?.teamB || "Innings 2" : match?.teamA || "Innings 2";

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg print:hidden">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">📋 Professional Scorecard</h1>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link href="/admin/live-scoring" className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-slate-950">
                ⚡ Live Score
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:bg-yellow-300"
            >
              🖨️ Print / PDF
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Match Selector */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3 print:hidden">
          <select
            value={selectedId}
            onChange={(e) => { setSelectedId(e.target.value); setInningsTab(1); }}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white"
          >
            {matches.length === 0 && <option value="">Koi match available nahi hai</option>}
            {matches.map((m) => (
              <option key={m.id} value={m.id}>
                {m.teamA} vs {m.teamB} ({m.status || "Upcoming"})
              </option>
            ))}
          </select>
        </section>

        {match && (
          <>
            {/* Match Summary Header */}
            <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-slate-900 to-emerald-950/40 p-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-yellow-300">
                  {match.tournamentName || "Royal Cricket Bedauli"} · {match.round || "Match"}
                </p>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                  match.status === "Live" ? "bg-red-600 text-white" : "bg-emerald-600/30 text-emerald-300"
                }`}>
                  {match.status || "Upcoming"}
                </span>
              </div>

              <h2 className="mt-1 text-xl font-black text-white">
                {match.teamA} <span className="text-slate-500">vs</span> {match.teamB}
              </h2>
              <p className="text-xs text-slate-400">
                📍 {match.venue || "Bedauli Cricket Ground"} {match.date ? `· 📅 ${match.date}` : ""}
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3">
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <p className="text-[11px] font-bold text-slate-400">{inn1Team}</p>
                  <p className="text-lg font-black text-white">
                    {inn1.totalRuns}/{inn1.totalWkts}{" "}
                    <span className="text-xs font-semibold text-slate-400">({fmtOvers(inn1.legalBalls)} ov)</span>
                  </p>
                </div>
                <div className="rounded-xl bg-slate-950/70 p-2.5">
                  <p className="text-[11px] font-bold text-slate-400">{inn2Team}</p>
                  <p className="text-lg font-black text-white">
                    {inn2.legalBalls > 0 || inn2.totalRuns > 0
                      ? <>{inn2.totalRuns}/{inn2.totalWkts} <span className="text-xs font-semibold text-slate-400">({fmtOvers(inn2.legalBalls)} ov)</span></>
                      : <span className="text-xs text-slate-500">Yet to bat</span>}
                  </p>
                </div>
              </div>

              {match.result && (
                <p className="mt-3 rounded-xl bg-yellow-400/15 px-3 py-2 text-center text-xs font-black text-yellow-300">
                  🏆 {match.result}
                </p>
              )}
            </section>

            {/* Innings Tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-800 bg-slate-900 p-1.5 print:hidden">
              <button
                type="button"
                onClick={() => setInningsTab(1)}
                className={`rounded-xl py-2.5 text-xs font-black ${inningsTab === 1 ? "bg-[#009270] text-white" : "text-slate-400"}`}
              >
                1st Innings · {inn1Team}
              </button>
              <button
                type="button"
                onClick={() => setInningsTab(2)}
                className={`rounded-xl py-2.5 text-xs font-black ${inningsTab === 2 ? "bg-[#009270] text-white" : "text-slate-400"}`}
              >
                2nd Innings · {inn2Team}
              </button>
            </div>

            {/* BATTING SCORECARD */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow">
              <div className="flex items-center justify-between bg-[#007a5e] px-4 py-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  🏏 Batting — {inningsTab === 1 ? inn1Team : inn2Team}
                </h3>
                <span className="text-xs font-black text-yellow-300">
                  {active.totalRuns}/{active.totalWkts} ({fmtOvers(active.legalBalls)} ov)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">Batter</th>
                      <th className="px-2 py-2.5 text-right">R</th>
                      <th className="px-2 py-2.5 text-right">B</th>
                      <th className="px-2 py-2.5 text-right">4s</th>
                      <th className="px-2 py-2.5 text-right">6s</th>
                      <th className="px-3 py-2.5 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {active.batters.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">Is innings mein abhi koi ball record nahi hui hai.</td></tr>
                    ) : (
                      active.batters.map((b) => (
                        <tr key={b.name} className="hover:bg-slate-800/40">
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-white">{b.name}{!b.out ? " *" : ""}</p>
                            <p className="text-[10px] text-slate-400">{b.dismissal}</p>
                          </td>
                          <td className="px-2 py-2.5 text-right font-black text-yellow-300">{b.r}</td>
                          <td className="px-2 py-2.5 text-right text-slate-300">{b.b}</td>
                          <td className="px-2 py-2.5 text-right text-blue-300">{b.fours}</td>
                          <td className="px-2 py-2.5 text-right text-emerald-300">{b.sixes}</td>
                          <td className="px-3 py-2.5 text-right text-slate-300">
                            {b.b > 0 ? ((b.r / b.b) * 100).toFixed(1) : "0.0"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/70 px-4 py-2.5 text-xs">
                <span className="text-slate-400">
                  Extras: <strong className="text-white">{active.extras.total}</strong>{" "}
                  (wd {active.extras.wd}, nb {active.extras.nb}, b {active.extras.bye}, lb {active.extras.lb})
                </span>
                <span className="font-black text-emerald-400">
                  Total: {active.totalRuns}/{active.totalWkts} ({fmtOvers(active.legalBalls)} Ov · RR {active.rr})
                </span>
              </div>
            </section>

            {/* FALL OF WICKETS */}
            {active.fow.length > 0 && (
              <section className="rounded-2xl border border-slate-800 bg-slate-900 p-3.5">
                <h3 className="mb-2 text-xs font-black uppercase tracking-wider text-red-400">Fall of Wickets</h3>
                <div className="flex flex-wrap gap-2">
                  {active.fow.map((f) => (
                    <span key={f.wkt} className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300">
                      <strong className="text-white">{f.wkt}-{f.runs}</strong> ({f.batter}, {f.over} ov)
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* BOWLING SCORECARD */}
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow">
              <div className="bg-[#0b2a5b] px-4 py-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-white">⚾ Bowling</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">Bowler</th>
                      <th className="px-2 py-2.5 text-right">O</th>
                      <th className="px-2 py-2.5 text-right">M</th>
                      <th className="px-2 py-2.5 text-right">R</th>
                      <th className="px-2 py-2.5 text-right">W</th>
                      <th className="px-3 py-2.5 text-right">ECO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {active.bowlers.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-500">Abhi koi bowling figures available nahi hain.</td></tr>
                    ) : (
                      active.bowlers.map((bw) => (
                        <tr key={bw.name} className="hover:bg-slate-800/40">
                          <td className="px-3 py-2.5 font-bold text-white">{bw.name}</td>
                          <td className="px-2 py-2.5 text-right text-slate-300">{fmtOvers(bw.balls)}</td>
                          <td className="px-2 py-2.5 text-right text-slate-400">{bw.maidens}</td>
                          <td className="px-2 py-2.5 text-right text-slate-200">{bw.r}</td>
                          <td className="px-2 py-2.5 text-right font-black text-emerald-400">{bw.w}</td>
                          <td className="px-3 py-2.5 text-right text-yellow-300">
                            {bw.balls > 0 ? ((bw.r / bw.balls) * 6).toFixed(2) : "0.00"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
