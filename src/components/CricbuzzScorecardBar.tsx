"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type AnyObj = Record<string, any>;

function pickActiveMatch(arr: AnyObj[]): AnyObj | null {
  if (typeof window !== "undefined") {
    const mid = new URLSearchParams(window.location.search).get("matchId");
    if (mid) {
      const found = arr.find((m) => m.id === mid);
      if (found) return found;
    }
  }
  const live = arr.filter((m) => String(m.status || "").toLowerCase() === "live");
  if (live.length > 0) return live[0];
  const done = arr.filter((m) => {
    const st = String(m.status || "").toLowerCase();
    return st === "completed" || st === "finished" || Boolean(m.result);
  });
  return (done.length > 0 ? done : arr)[0] || null;
}

function oversToBalls(ovStr: string): number {
  const clean = ovStr.replace(/[^\d.]/g, "");
  if (!clean) return 0;
  const [o, b] = clean.split(".");
  return (parseInt(o || "0", 10) || 0) * 6 + (parseInt(b || "0", 10) || 0);
}

function ballsToOvers(totalBalls: number): string {
  const o = Math.floor(totalBalls / 6);
  const b = totalBalls % 6;
  return `${o}.${b}`;
}

export default function CricbuzzScorecardBar({overrideTeam}:{overrideTeam?:string}={}) {
  const barRef = useRef<HTMLDivElement>(null);
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [activeInn, setActiveInn] = useState<1 | 2>(1);
  const [calcScore, setCalcScore] = useState<{ runs: number; wkts: number; overs: string }>({
    runs: 0,
    wkts: 0,
    overs: "0.0",
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const match = useMemo(() => pickActiveMatch(matches), [matches]);

  useEffect(() => {
    const syncUI = () => {
      const root = barRef.current?.closest("[data-rcb-live]") || document.body;

      // 1. Detect active innings tab
      const btns = Array.from(root.querySelectorAll("button"));
      for (const b of btns) {
        const txt = (b.textContent || "").toLowerCase();
        const cls = b.className || "";
        const isActive =
          cls.includes("bg-[#00") ||
          cls.includes("bg-emerald") ||
          cls.includes("bg-teal") ||
          cls.includes("bg-green");
        if (isActive && txt.includes("2nd")) setActiveInn(2);
        else if (isActive && txt.includes("1st")) setActiveInn(1);
      }

      // 2. Read Batting & Bowling tables for exact Runs, Wickets, Overs + SR column
      const tables = Array.from(root.querySelectorAll("table"));
      const batTable = tables.find((t) =>
        (t.querySelector("thead")?.textContent || "").toLowerCase().includes("batter")
      );
      const bowlTable = tables.find((t) =>
        (t.querySelector("thead")?.textContent || "").toLowerCase().includes("bowler")
      );

      let batRuns = 0;
      let outCount = 0;

      if (batTable) {
        const headRow = batTable.querySelector("thead tr");
        if (headRow && !(headRow.textContent || "").toUpperCase().includes("SR")) {
          const th = document.createElement("th");
          th.textContent = "SR";
          th.style.textAlign = "right";
          th.style.padding = "8px 10px";
          headRow.appendChild(th);
        }

        const rows = Array.from(batTable.querySelectorAll("tbody tr"));
        rows.forEach((tr) => {
          const tds = Array.from(tr.querySelectorAll("td"));
          if (tds.length < 3) return;
          const rawCell = (tds[0].innerText || tds[0].textContent || "").trim().toLowerCase();
          if (!rawCell || rawCell.includes("no ") || rawCell.includes("abhi")) return;

          const r = parseInt((tds[1].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
          const b = parseInt((tds[2].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
          batRuns += r;

          const isNotOut = rawCell.includes("not out") || rawCell.includes("batting") || rawCell.includes("*");
          if (!isNotOut) outCount += 1;

          // Auto-fill SR cell
          if (tds.length === 5) {
            const sr = b > 0 ? ((r / b) * 100).toFixed(2) : "0.00";
            const td = document.createElement("td");
            td.textContent = sr;
            td.setAttribute("data-sr-cell", "1");
            td.style.textAlign = "right";
            td.style.padding = "10px";
            td.style.color = "#334155";
            tr.appendChild(td);
          } else if (tds.length === 6 && tds[5].getAttribute("data-sr-cell") === "1") {
            tds[5].textContent = b > 0 ? ((r / b) * 100).toFixed(2) : "0.00";
          }
        });
      }

      let bowlRuns = 0;
      let bowlWkts = 0;
      let totalBalls = 0;

      if (bowlTable) {
        const rows = Array.from(bowlTable.querySelectorAll("tbody tr"));
        rows.forEach((tr) => {
          const tds = Array.from(tr.querySelectorAll("td"));
          if (tds.length < 5) return;
          const name = (tds[0].textContent || "").trim().toLowerCase();
          if (!name || name.includes("no ") || name.includes("abhi")) return;

          totalBalls += oversToBalls(tds[1].textContent || "0");
          bowlRuns += parseInt((tds[3].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
          bowlWkts += parseInt((tds[4].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
        });
      }

      setCalcScore({
        runs: Math.max(batRuns, bowlRuns),
        wkts: Math.max(outCount, bowlWkts),
        overs: ballsToOvers(totalBalls),
      });
    };

    syncUI();
    const timer = setInterval(syncUI, 800);
    return () => clearInterval(timer);
  }, []);

  if (!match) return null;

  const teamName = overrideTeam ||
    (activeInn === 2 ? match.teamB || match.team2 : match.teamA || match.team1) ||
    (activeInn === 2 ? "Team B" : "Team A");

  return (
    <div
      ref={barRef}
      className="mt-2 flex items-center justify-between px-4 py-2.5"
      style={{ backgroundColor: "#009270", color: "#ffffff" }}
    >
      <span className="text-sm font-bold tracking-wide" style={{ color: "#ffffff" }}>
        {overrideTeam || `${teamName} ${activeInn === 1 ? "1st Innings" : "2nd Innings"}`}
      </span>
      <span className="text-sm font-black" style={{ color: "#ffffff" }}>
        {calcScore.runs}-{calcScore.wkts} ({calcScore.overs} Ov)
      </span>
    </div>
  );
}
