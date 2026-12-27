"use client";

import { useEffect, useRef, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type PartnershipItem = {
  label: string;
  batters: string;
  runs: number;
  balls: number;
};

type AnyObj = Record<string, any>;

export default function ScorecardExtras() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [partnerships, setPartnerships] = useState<PartnershipItem[]>([]);
  const [yetToBat, setYetToBat] = useState<string[]>([]);
  const [teams, setTeams] = useState<AnyObj[]>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "teams"), (snap) => {
      setTeams(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const computeFromScorecard = () => {
      const root = boxRef.current?.closest("[data-rcb-live]") || document.body;
      const tables = Array.from(root.querySelectorAll("table"));
      const battingTable = tables.find((t) =>
        (t.querySelector("thead")?.textContent || "").toLowerCase().includes("batter")
      );

      if (!battingTable) return;

      const rows = Array.from(battingTable.querySelectorAll("tbody tr"));
      const batters: { name: string; runs: number; balls: number; notOut: boolean }[] = [];

      rows.forEach((tr) => {
        const tds = Array.from(tr.querySelectorAll("td"));
        if (tds.length < 3) return;
        const rawCell = (tds[0].innerText || tds[0].textContent || "").trim();
        const lines = rawCell.split("\n").map((l) => l.trim()).filter(Boolean);
        const name = (lines[0] || "").replace(/\*$/, "").trim();
        const statusText = (lines.slice(1).join(" ") || "").toLowerCase();
        const runs = parseInt((tds[1].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
        const balls = parseInt((tds[2].textContent || "0").replace(/[^\d]/g, ""), 10) || 0;
        if (name && !name.toLowerCase().includes("no ") && !name.toLowerCase().includes("abhi")) {
          batters.push({
            name,
            runs,
            balls,
            notOut: statusText.includes("not out") || statusText.includes("batting") || rawCell.includes("*"),
          });
        }
      });

      // Build Partnerships
      const list: PartnershipItem[] = [];
      if (batters.length > 0) {
        const notOutBatters = batters.filter((b) => b.notOut);
        const outBatters = batters.filter((b) => !b.notOut);

        if (outBatters.length === 0) {
          const totalR = batters.reduce((s, b) => s + b.runs, 0);
          const totalB = batters.reduce((s, b) => s + b.balls, 0);
          list.push({
            label: "1st Wicket (Unbroken)",
            batters: batters.slice(0, 2).map((b) => b.name).join(" & "),
            runs: totalR,
            balls: totalB,
          });
        } else {
          outBatters.forEach((b, idx) => {
            const partner = batters[idx + 1]?.name || notOutBatters[0]?.name || "";
            list.push({
              label: `${idx + 1}${idx === 0 ? "st" : idx === 1 ? "nd" : idx === 2 ? "rd" : "th"} Wicket`,
              batters: partner ? `${b.name} & ${partner}` : b.name,
              runs: b.runs,
              balls: b.balls,
            });
          });
          if (notOutBatters.length > 0) {
            const uR = notOutBatters.reduce((s, b) => s + b.runs, 0);
            const uB = notOutBatters.reduce((s, b) => s + b.balls, 0);
            list.push({
              label: `Unbroken Partnership`,
              batters: notOutBatters.slice(0, 2).map((b) => b.name).join(" & "),
              runs: uR,
              balls: uB,
            });
          }
        }
      }
      setPartnerships(list);

      // Build Yet to Bat from teams collection
      const battedSet = new Set(batters.map((b) => b.name.toLowerCase()));
      const allPlayers: string[] = [];
      teams.forEach((t) => {
        const sq = t.players || t.squad || [];
        if (Array.isArray(sq)) {
          sq.forEach((p: any) => {
            const n = typeof p === "string" ? p : p?.name || p?.playerName || "";
            if (n && !battedSet.has(String(n).trim().toLowerCase())) {
              allPlayers.push(String(n).trim());
            }
          });
        }
      });
      setYetToBat(Array.from(new Set(allPlayers)).slice(0, 11));
    };

    computeFromScorecard();
    const timer = setInterval(computeFromScorecard, 1200);
    return () => clearInterval(timer);
  }, [teams]);

  return (
    <div ref={boxRef} className="my-3 space-y-3">
      {/* YET TO BAT */}
      <div className="border-y border-slate-200 bg-white px-4 py-3">
        <p className="text-xs font-bold" style={{ color: "#0f172a" }}>
          Yet to Bat
        </p>
        {yetToBat.length > 0 ? (
          <p className="mt-1.5 text-xs font-medium leading-relaxed" style={{ color: "#1d4ed8" }}>
            {yetToBat.join(", ")}
          </p>
        ) : (
          <p className="mt-1 text-xs" style={{ color: "#64748b" }}>
            Squad players Admin → Teams mein add karne par yahan show honge.
          </p>
        )}
      </div>

      {/* PARTNERSHIPS */}
      <div className="overflow-hidden border-y border-slate-200 bg-white">
        <div
          className="flex items-center justify-between px-4 py-2 text-xs font-bold"
          style={{ backgroundColor: "#eceff1", color: "#334155" }}
        >
          <span>Partnerships</span>
          <span>Runs (Balls)</span>
        </div>

        <div className="divide-y divide-slate-100">
          {partnerships.length === 0 ? (
            <p className="px-4 py-3 text-xs" style={{ color: "#64748b" }}>
              Is innings mein abhi koi partnership record nahi hui hai.
            </p>
          ) : (
            partnerships.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between px-4 py-2.5">
                <div className="min-w-0 pr-3">
                  <p className="text-[11px] font-bold uppercase" style={{ color: "#007a5e" }}>
                    {p.label}
                  </p>
                  <p className="truncate text-xs font-semibold" style={{ color: "#1d4ed8" }}>
                    {p.batters}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-black" style={{ color: "#0f172a" }}>
                  {p.runs}
                  {p.balls > 0 ? ` (${p.balls})` : ""}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
