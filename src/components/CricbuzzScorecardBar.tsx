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

export default function CricbuzzScorecardBar() {
  const barRef = useRef<HTMLDivElement>(null);
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [activeInn, setActiveInn] = useState<1 | 2>(1);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "matches"), (snap) => {
      setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const match = useMemo(() => pickActiveMatch(matches), [matches]);

  // Detect active innings tab + auto-add SR column to Batting table
  useEffect(() => {
    const syncUI = () => {
      const root = barRef.current?.closest("[data-rcb-live]") || document.body;

      // 1. Check which innings button is active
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

      // 2. Add SR column to Batting table if missing
      const tables = Array.from(root.querySelectorAll("table"));
      const batTable = tables.find((t) =>
        (t.querySelector("thead")?.textContent || "").toLowerCase().includes("batter")
      );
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
          if (tds.length === 5) {
            const r = parseInt((tds[1].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
            const b = parseInt((tds[2].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
            const sr = b > 0 ? ((r / b) * 100).toFixed(2) : "0.00";
            const td = document.createElement("td");
            td.textContent = sr;
            td.setAttribute("data-sr-cell", "1");
            td.style.textAlign = "right";
            td.style.padding = "10px";
            td.style.color = "#334155";
            tr.appendChild(td);
          } else if (tds.length === 6 && tds[5].getAttribute("data-sr-cell") === "1") {
            const r = parseInt((tds[1].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
            const b = parseInt((tds[2].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
            tds[5].textContent = b > 0 ? ((r / b) * 100).toFixed(2) : "0.00";
          }
        });
      }
    };

    syncUI();
    const timer = setInterval(syncUI, 800);
    return () => clearInterval(timer);
  }, []);

  if (!match) return null;

  const innData: AnyObj =
    (activeInn === 2 ? match.innings2 : match.innings1) ||
    (Array.isArray(match.innings) ? match.innings[activeInn - 1] : null) ||
    {};

  const teamName =
    innData?.battingTeam ||
    (activeInn === 2 ? match.teamB || match.team2 : match.teamA || match.team1) ||
    (activeInn === 2 ? "Team B" : "Team A");

  const runs = innData?.runs ?? innData?.score ?? (activeInn === 1 ? match.scoreA : match.scoreB);
  const wkts = innData?.wickets ?? innData?.wkts;
  const overs = innData?.overs ?? innData?.oversText;

  let scoreDisplay = "";
  if (typeof runs === "string" && runs.includes("/")) {
    scoreDisplay = runs.replace("/", "-");
  } else if (runs !== undefined && runs !== null) {
    scoreDisplay = `${runs}-${wkts ?? 0}`;
  } else {
    scoreDisplay = activeInn === 1 ? match.scoreA || "0-0" : match.scoreB || "0-0";
  }

  return (
    <div
      ref={barRef}
      className="mt-2 flex items-center justify-between px-4 py-2.5"
      style={{ backgroundColor: "#009270", color: "#ffffff" }}
    >
      <span className="text-sm font-bold tracking-wide" style={{ color: "#ffffff" }}>
        {teamName} {activeInn === 1 ? "1st Innings" : "2nd Innings"}
      </span>
      <span className="text-sm font-black" style={{ color: "#ffffff" }}>
        {scoreDisplay}
        {overs ? ` (${overs} Ov)` : ""}
      </span>
    </div>
  );
}
