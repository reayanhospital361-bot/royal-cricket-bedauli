"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, deleteDoc, doc, getDocs, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type TItem = {
  id: string; name: string; matchType?: string; overs?: number;
  status?: string; venue?: string; startDate?: string; endDate?: string;
  startTime?: string; endTime?: string;
};

export default function TournamentUpdateCard() {
  const router = useRouter();
  const [list, setList] = useState<TItem[]>([]);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [matchType, setMatchType] = useState("T10");
  const [overs, setOvers] = useState(10);
  const [status, setStatus] = useState("Upcoming");
  const [venue, setVenue] = useState("Bedauli");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [busy, setBusy] = useState(false);

  function apply(t: TItem) {
    setId(t.id); setName(t.name); setMatchType(t.matchType || "T20");
    setOvers(Number(t.overs || 20)); setStatus(t.status || "Upcoming");
    setVenue(t.venue || ""); setStartDate(t.startDate || ""); setEndDate(t.endDate || "");
    setStartTime(t.startTime || ""); setEndTime(t.endTime || "");
  }

  async function load() {
    const snap = await getDocs(collection(db, "tournaments"));
    const items: TItem[] = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id, name: String(x.name || "Tournament"), matchType: String(x.matchType || "T20"),
        overs: Number(x.overs || 20), status: String(x.status || "Upcoming"),
        venue: String(x.venue || ""), startDate: String(x.startDate || ""), endDate: String(x.endDate || ""),
        startTime: String(x.startTime || ""), endTime: String(x.endTime || ""),
      };
    });
    setList(items);
    if (!items.length) { setId(""); setName(""); setVenue(""); setStartDate(""); setEndDate(""); setStartTime(""); setEndTime(""); return; }
    apply(items.find((x) => x.id === id) || items[0]);
  }

  useEffect(() => { load().catch(() => {}); }, []);

  async function onUpdate(e: React.FormEvent) {
    e.preventDefault(); if (!id || !name.trim()) return; setBusy(true);
    try {
      await updateDoc(doc(db, "tournaments", id), {
        name: name.trim(), matchType, overs: Number(overs) || 20, status,
        venue: venue.trim(), startDate, endDate, startTime, endTime, updatedAt: Date.now(),
      });
      await load(); alert("Tournament, dates aur timing update ho gaye!");
    } catch (err: unknown) {
      alert("Update fail: " + ((err as { message?: string })?.message || String(err)));
    } finally { setBusy(false); }
  }

  async function onDelete() {
    if (!id || !confirm("Tournament delete karna hai?")) return; setBusy(true);
    try { await deleteDoc(doc(db, "tournaments", id)); await load(); alert("Tournament delete ho gaya!"); }
    catch (err: unknown) { alert("Delete fail: " + ((err as { message?: string })?.message || String(err))); }
    finally { setBusy(false); }
  }

  if (!list.length) return null;

  return (
    <form onSubmit={async (e) => {
      await onUpdate(e);
      try {
        const snap = await getDocs(collection(db, "matches"));
        const sched = startDate && startTime ? `${startDate}T${startTime}` : startDate;
        await Promise.all(
          snap.docs.map((d) => {
            const m = d.data() as Record<string, any>;
            const st = String(m.status || "upcoming").toLowerCase();
            if (m.tournamentId === id || st === "upcoming") {
              return updateDoc(doc(db, "matches", d.id), {
                startDate,
                matchDate: startDate,
                startTime,
                matchTime: startTime,
                scheduledAt: sched,
                venue,
                overs: Number(overs) || 10,
              });
            }
            return Promise.resolve();
          })
        );
      } catch {}
      const snap2 = await getDocs(collection(db, "matches"));
      const target =
        snap2.docs.find((d) => {
          const m = d.data() as Record<string, any>;
          const txt = `${m.teamA || ""} ${m.teamB || ""} ${m.title || ""}`.toLowerCase();
          return txt.includes("bhaskunda") || txt.includes("bedauli");
        }) ||
        snap2.docs.find((d) => (d.data() as Record<string, any>).tournamentId === id) ||
        snap2.docs.find((d) => String((d.data() as Record<string, any>).status || "upcoming").toLowerCase() === "upcoming");
      router.push(target ? `/matches/${target.id}` : "/matches");
    }} className="my-3 space-y-3 rounded-2xl border border-emerald-500/30 bg-slate-900/90 p-4 text-white">
      <div className="flex items-center justify-between"><h3 className="text-sm font-black text-emerald-300">Manage Tournament</h3><span className="text-[11px] text-slate-400">{list.length} Saved</span></div>
      <select value={id} onChange={(e) => { const f = list.find((x) => x.id === e.target.value); if (f) apply(f); }} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white">
        {list.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.status} · {t.overs || 20} Ov)</option>)}
      </select>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tournament Name" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
        <input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px] text-slate-300"><span>Start Date</span><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" /></label>
        <label className="space-y-1 text-[11px] text-slate-300"><span>End Date</span><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" /></label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-[11px] text-slate-300"><span>Start Time</span><input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" /></label>
        <label className="space-y-1 text-[11px] text-slate-300"><span>End Time</span><input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" /></label>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <select value={matchType} onChange={(e) => { const v = e.target.value; setMatchType(v); if (v === "T10") setOvers(10); if (v === "T12") setOvers(12); if (v === "T20") setOvers(20); }} className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-xs font-bold text-white"><option value="T10">T10</option><option value="T12">T12</option><option value="T20">T20</option><option value="Limited Overs">Limited Overs</option></select>
        <input type="number" min={1} max={100} value={overs} onChange={(e) => setOvers(Math.max(1, Number(e.target.value) || 1))} className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-xs font-bold text-white" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-2 py-2 text-xs font-bold text-white"><option value="Upcoming">Upcoming</option><option value="Live">Live</option><option value="Completed">Completed</option></select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="submit" disabled={busy} className="rounded-xl bg-amber-400 py-2.5 text-xs font-black text-slate-950">{busy ? "Saving..." : "Save"}</button>
        <button type="button" disabled={busy} onClick={onDelete} className="rounded-xl bg-rose-600 py-2.5 text-xs font-black text-white">Delete Tournament</button>
      </div>
    </form>
  );
}
