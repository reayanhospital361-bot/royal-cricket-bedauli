"use client";

import { useMemo, useState } from "react";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";

type ParsedPlayer = {
  id: string;
  name: string;
  jerseyNo: string;
  role: string;
  selected: boolean;
};

type Props = {
  defaultTeamName: string;
  onDone?: () => void;
};

export default function PlayerBulkScanner({ defaultTeamName, onDone }: Props) {
  const [rawText, setRawText] = useState("");
  const [teamName, setTeamName] = useState(defaultTeamName || "Royal cricket bedauli");
  const [items, setItems] = useState<ParsedPlayer[]>([]);
  const [saving, setSaving] = useState(false);

  function scanPlayers() {
    const tokens = rawText
      .split(/\r?\n|,|;/)
      .map((t) => t.trim())
      .filter(Boolean);

    const parsed: ParsedPlayer[] = tokens.map((line, idx) => {
      const parts = line.split(/[|\-]/).map((p) => p.trim());
      const name = parts[0] || "";
      const jerseyNo = parts[1]?.replace(/\D/g, "") || "";
      const role = parts[2] || "Batsman";
      return { id: `${Date.now()}-${idx}`, name, jerseyNo, role, selected: true };
    });

    setItems(parsed);
  }

  const allSelected = useMemo(
    () => items.length > 0 && items.every((i) => i.selected),
    [items]
  );

  function toggleAll() {
    const next = !allSelected;
    setItems((prev) => prev.map((i) => ({ ...i, selected: next })));
  }

  function toggleOne(id: string) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, selected: !i.selected } : i)));
  }

  async function saveSelected() {
    const chosen = items.filter((i) => i.selected && i.name);
    if (!chosen.length) {
      alert("Kam se kam 1 player select karein.");
      return;
    }
    setSaving(true);
    try {
      for (const p of chosen) {
        await addDoc(collection(db, "players"), {
          name: p.name,
          teamName: teamName || defaultTeamName || "Unassigned",
          role: p.role || "Batsman",
          battingStyle: "Right-Hand Bat",
          bowlingStyle: "None",
          jerseyNo: p.jerseyNo || "",
          photo: "",
          createdAt: Date.now(),
        });
      }
      alert(`${chosen.length} players save ho gaye!`);
      setItems([]);
      setRawText("");
      onDone?.();
    } catch (err: unknown) {
      const eObj = err as { code?: string; message?: string };
      alert("Bulk save fail: " + (eObj?.code || "") + " " + (eObj?.message || String(err)));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-4 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-black text-emerald-300">⚡ Bulk Player Scanner / Select All</h2>
        <span className="text-[11px] text-slate-400">Format: Name | Jersey | Role</span>
      </div>

      <input
        value={teamName}
        onChange={(e) => setTeamName(e.target.value)}
        placeholder="Team Name"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
      />

      <textarea
        rows={3}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        placeholder={"Khalik | 10 | All-rounder\nAbdul Haq | 7 | Batsman\nBilal, Hamza, Tariq"}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-white"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={scanPlayers}
          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white"
        >
          Scan List
        </button>

        {items.length > 0 && (
          <>
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-xl border border-amber-400/60 bg-amber-400/15 px-3.5 py-2 text-xs font-extrabold text-amber-200"
            >
              {allSelected ? "Unselect All" : "Select All Players"} ({items.length})
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={saveSelected}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black text-slate-950"
            >
              {saving ? "Saving..." : `Save Selected (${items.filter((i) => i.selected).length})`}
            </button>
          </>
        )}
      </div>

      {items.length > 0 && (
        <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-2.5">
          {items.map((p) => (
            <label key={p.id} className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 font-bold">
                <input
                  type="checkbox"
                  checked={p.selected}
                  onChange={() => toggleOne(p.id)}
                  className="h-4 w-4 accent-emerald-500"
                />
                {p.name}
              </span>
              <span className="text-slate-400">
                {p.jerseyNo ? `#${p.jerseyNo} · ` : ""}{p.role}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
