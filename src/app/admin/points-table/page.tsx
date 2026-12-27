"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { collection, doc, getDocs, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import ProPointsTableView from "@/components/ProPointsTableView";

class PointsErrorBoundary extends React.Component<
  { children: React.ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; onError?: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

type TeamRow = {
  id: string;
  name: string;
  shortName: string;
  played: number;
  won: number;
  lost: number;
  points: number;
  nrr: string;
};

export default function AdminPointsTablePage() {
  const [fallbackMode, setFallbackMode] = useState(false);
  const [rows, setRows] = useState<TeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    if (!fallbackMode) return;
    (async () => {
      try {
        const snap = await getDocs(collection(db, "teams"));
        const list: TeamRow[] = snap.docs.map((d) => {
          const x = d.data();
          return {
            id: d.id,
            name: x.name || "Team",
            shortName: x.shortName || (x.name || "TM").slice(0, 3).toUpperCase(),
            played: Number(x.played || 0),
            won: Number(x.won || 0),
            lost: Number(x.lost || 0),
            points: Number(x.points || 0),
            nrr: String(x.nrr ?? "0.000"),
          };
        });
        setRows(list.sort((a, b) => b.points - a.points));
      } finally {
        setLoading(false);
      }
    })();
  }, [fallbackMode]);

  async function saveRow(row: TeamRow) {
    setSavingId(row.id);
    try {
      await setDoc(
        doc(db, "teams", row.id),
        {
          played: Number(row.played),
          won: Number(row.won),
          lost: Number(row.lost),
          points: Number(row.points),
          nrr: String(row.nrr),
        },
        { merge: true }
      );
      alert(`${row.name} ka points table update ho gaya!`);
    } finally {
      setSavingId(null);
    }
  }

  if (!fallbackMode) {
    return (
      <PointsErrorBoundary onError={() => setFallbackMode(true)}>
        <ProPointsTableView isAdmin />
      </PointsErrorBoundary>
    );
  }

  return (
    <main className="min-h-screen bg-[#070d1f] p-4 text-white">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-900 p-4">
          <h1 className="text-lg font-extrabold">Admin Points Table</h1>
          <Link href="/points-table" className="rounded bg-[#009270] px-3 py-1.5 text-xs font-bold text-white">
            Public View →
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-slate-300">Loading teams...</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-900">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-800 text-xs uppercase text-slate-300">
                <tr>
                  <th className="p-3">Team</th>
                  <th className="p-3">P</th>
                  <th className="p-3">W</th>
                  <th className="p-3">L</th>
                  <th className="p-3">Pts</th>
                  <th className="p-3">NRR</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} className="border-t border-slate-800">
                    <td className="p-3 font-bold">{r.name}</td>
                    <td className="p-2"><input type="number" value={r.played} onChange={(e) => { const v = Number(e.target.value); setRows((prev) => prev.map((item, idx) => idx === i ? { ...item, played: v } : item)); }} className="w-16 rounded bg-slate-800 px-2 py-1" /></td>
                    <td className="p-2"><input type="number" value={r.won} onChange={(e) => { const v = Number(e.target.value); setRows((prev) => prev.map((item, idx) => idx === i ? { ...item, won: v } : item)); }} className="w-16 rounded bg-slate-800 px-2 py-1" /></td>
                    <td className="p-2"><input type="number" value={r.lost} onChange={(e) => { const v = Number(e.target.value); setRows((prev) => prev.map((item, idx) => idx === i ? { ...item, lost: v } : item)); }} className="w-16 rounded bg-slate-800 px-2 py-1" /></td>
                    <td className="p-2"><input type="number" value={r.points} onChange={(e) => { const v = Number(e.target.value); setRows((prev) => prev.map((item, idx) => idx === i ? { ...item, points: v } : item)); }} className="w-16 rounded bg-slate-800 px-2 py-1" /></td>
                    <td className="p-2"><input value={r.nrr} onChange={(e) => { const v = e.target.value; setRows((prev) => prev.map((item, idx) => idx === i ? { ...item, nrr: v } : item)); }} className="w-20 rounded bg-slate-800 px-2 py-1" /></td>
                    <td className="p-2">
                      <button type="button" disabled={savingId === r.id} onClick={() => saveRow(r)} className="rounded bg-[#009270] px-3 py-1 text-xs font-bold text-white">
                        {savingId === r.id ? "..." : "Save"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
