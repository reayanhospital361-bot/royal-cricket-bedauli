"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type AnyObj = Record<string, any>;

export default function AdminTossPanel() {
  const ref = useRef<HTMLDivElement>(null);
  const [matches, setMatches] = useState<AnyObj[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [dropdownTeams, setDropdownTeams] = useState<[string, string] | null>(null);
  const [winner, setWinner] = useState<string>("");
  const [decision, setDecision] = useState<"bat" | "bowl">("bat");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AnyObj);
      setMatches(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((m) => String(m.status || "").toLowerCase() === "live");
        setSelectedId((live || list[0]).id);
      }
    });
    return () => unsub();
  }, [selectedId]);

  // Sync automatically with the match dropdown on live scoring page
  useEffect(() => {
    const applySelect = (el: HTMLSelectElement | null) => {
      if (!el) return;
      const rawTxt = el.options?.[el.selectedIndex]?.text || "";
      if (!/\s+vs\s+/i.test(rawTxt)) return;
      const label = rawTxt.replace(/\s*\([^)]*\)\s*$/, "").trim();
      const parts = label.split(/\s+vs\s+/i).map((x) => x.trim()).filter(Boolean);
      if (parts.length >= 2) {
        setDropdownTeams([parts[0], parts[1]]);
      }
      if (el.value && matches.some((m) => m.id === el.value)) {
        setSelectedId(el.value);
      } else if (parts.length >= 2) {
        const found = matches.find((m) => {
          const a = String(m.teamA || m.team1 || "").toLowerCase();
          const b = String(m.teamB || m.team2 || "").toLowerCase();
          return a === parts[0].toLowerCase() && b === parts[1].toLowerCase();
        });
        if (found) setSelectedId(found.id);
      }
    };

    const syncNearest = () => {
      const selects = Array.from(document.querySelectorAll("select")).filter((el) =>
        /\s+vs\s+/i.test(el.options?.[el.selectedIndex]?.text || "")
      );
      if (!selects.length) return;
      const panelTop = ref.current ? ref.current.getBoundingClientRect().top : Infinity;
      const above = selects.filter((el) => el.getBoundingClientRect().top <= panelTop);
      const target = above.length ? above[above.length - 1] : selects[0];
      applySelect(target);
    };

    const onChange = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (el && el.tagName === "SELECT") {
        applySelect(el as HTMLSelectElement);
      }
    };

    syncNearest();
    document.addEventListener("change", onChange);
    const timer = setInterval(syncNearest, 1000);
    return () => {
      document.removeEventListener("change", onChange);
      clearInterval(timer);
    };
  }, [matches]);

  const match = useMemo(() => {
    const base = matches.find((m) => m.id === selectedId) || matches[0] || null;
    if (!base && !dropdownTeams) return null;
    if (dropdownTeams) {
      return { ...(base || { id: selectedId }), teamA: dropdownTeams[0], teamB: dropdownTeams[1] };
    }
    return base;
  }, [matches, selectedId, dropdownTeams]);

  const teamA = match?.teamA || match?.team1 || "Team A";
  const teamB = match?.teamB || match?.team2 || "Team B";

  useEffect(() => {
    if (!match) return;
    setWinner(match.tossWinner || teamA);
    setDecision(String(match.tossDecision || "bat").toLowerCase().includes("bowl") ? "bowl" : "bat");
  }, [match?.id, match?.tossWinner, match?.tossDecision, teamA]);

  if (!match) return null;

  const handleSaveToss = async () => {
    if (!match?.id || !winner) return;
    setSaving(true);
    setMsg("");
    try {
      const otherTeam = winner === teamA ? teamB : teamA;
      const battingFirst = decision === "bat" ? winner : otherTeam;
      const bowlingFirst = decision === "bat" ? otherTeam : winner;
      const tossText = `${winner} won the toss and elected to ${decision} first`;

      await updateDoc(doc(db, "publicMatches", match.id), {
        tossWinner: winner,
        tossDecision: decision,
        tossText,
        toss: tossText,
        battingTeam: battingFirst,
        bowlingTeam: bowlingFirst,
        currentBattingTeam: battingFirst === teamB ? "B" : "A",
      });
      setMsg(`Saved: ${tossText}`);
    } catch (e) {
      console.error(e);
      setMsg("Toss save karne mein error aaya.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={ref}
      className="my-3 rounded-2xl border border-slate-700/80 p-4"
      style={{ backgroundColor: "#0f172a", color: "#ffffff" }}
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#facc15" }}>
          🪙 TOSS & DECISION
        </span>
        {match.tossText && (
          <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold" style={{ backgroundColor: "#065f46", color: "#ffffff" }}>
            SAVED
          </span>
        )}
      </div>

      {/* 1. Toss Winner */}
      <p className="mb-1.5 text-[11px] font-bold uppercase" style={{ color: "#94a3b8" }}>
        Toss Kaun Jeeta?
      </p>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {[teamA, teamB].map((t) => {
          const active = winner === t;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setWinner(t)}
              className="rounded-xl px-3 py-2.5 text-xs font-extrabold transition"
              style={{
                backgroundColor: active ? "#009270" : "#1e293b",
                color: "#ffffff",
                border: active ? "2px solid #34d399" : "1px solid #334155",
              }}
            >
              {t}
            </button>
          );
        })}
      </div>

      {/* 2. Batting or Bowling */}
      <p className="mb-1.5 text-[11px] font-bold uppercase" style={{ color: "#94a3b8" }}>
        Kya Choose Kiya?
      </p>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {(["bat", "bowl"] as const).map((opt) => {
          const active = decision === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setDecision(opt)}
              className="rounded-xl px-3 py-2.5 text-xs font-extrabold uppercase transition"
              style={{
                backgroundColor: active ? "#eab308" : "#1e293b",
                color: active ? "#0f172a" : "#ffffff",
                border: active ? "2px solid #fde047" : "1px solid #334155",
              }}
            >
              {opt === "bat" ? "🏏 Batting" : "⚾ Bowling"}
            </button>
          );
        })}
      </div>

      {/* 3. Save Button */}
      <button
        type="button"
        disabled={saving}
        onClick={handleSaveToss}
        className="w-full rounded-xl py-2.5 text-xs font-black uppercase tracking-wide transition"
        style={{ backgroundColor: "#009270", color: "#ffffff" }}
      >
        {saving ? "Saving..." : "Save Toss & Update Batting"}
      </button>

      {(msg || match.tossText) && (
        <p className="mt-2.5 rounded-lg px-3 py-2 text-xs font-bold" style={{ backgroundColor: "#1e293b", color: "#34d399" }}>
          {msg || match.tossText}
        </p>
      )}
    </div>
  );
}
