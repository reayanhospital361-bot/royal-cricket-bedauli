"use client";

import MatchFormatOversSection from "@/components/MatchFormatOversSection";
import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const CATEGORIES = ["OPEN", "CORPORATE", "COMMUNITY", "SCHOOL", "OTHER", "SERIES", "COLLEGE", "UNIVERSITY"];
const BALL_TYPES = [
  { id: "Tennis", label: "Tennis", emoji: "🎾" },
  { id: "Leather", label: "Leather", emoji: "🏏" },
  { id: "Other", label: "Other", emoji: "🟡" },
];
const PITCH_TYPES = ["ROUGH", "CEMENT", "TURF", "ASTROTURF", "MATTING"];
const MATCH_TYPES = ["Limited Overs", "Box/Turf Cricket", "Pair Cricket", "Test Match", "The Hundred"];

function compressImage(file: File, maxW: number, maxH: number): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const r = Math.min(maxW / img.width, maxH / img.height, 1);
        c.width = Math.round(img.width * r);
        c.height = Math.round(img.height * r);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  });
}
export default function AddTournamentForm({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void; }) {
  const [banner, setBanner] = useState("");
  const [logo, setLogo] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("Kapilvastu");
  const [ground, setGround] = useState("");
  const [organiserName, setOrganiserName] = useState("");
  const [organiserNumber, setOrganiserNumber] = useState("");
  const [organiserEmail, setOrganiserEmail] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [category, setCategory] = useState("OPEN");
  const [ballType, setBallType] = useState("Tennis");
  const [pitchType, setPitchType] = useState("TURF");
  const [matchType, setMatchType] = useState("Limited Overs");
  const [overs, setOvers] = useState<number>(20);
  const [needMoreTeams, setNeedMoreTeams] = useState(false);
  const [needOfficials, setNeedOfficials] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tournaments, setTournaments] = useState<Array<Record<string, any>>>([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "tournaments"), (snap) => {
      setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    }, () => {});
    return () => unsub();
  }, []);

  const startEdit = (t: Record<string, any>) => {
    setEditingId(t.id);
    setBanner(t.banner || "");
    setLogo(t.logo || "");
    setName(t.name || "");
    setCity(t.city || "Kapilvastu");
    setGround(t.ground || "");
    setOrganiserName(t.organiserName || "");
    setOrganiserNumber(t.organiserNumber || "");
    setOrganiserEmail(t.organiserEmail || "");
    setStartDate(t.startDate || "");
    setEndDate(t.endDate || "");
    setCategory(t.category || "OPEN");
    setBallType(t.ballType || "Tennis");
    setPitchType(t.pitchType || "TURF");
    setMatchType(t.matchType || "Limited Overs");
    setOvers(Number(t.overs || 20));
    setNeedMoreTeams(Boolean(t.needMoreTeams));
    setNeedOfficials(Boolean(t.needOfficials));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setBanner(""); setLogo(""); setName(""); setCity("Kapilvastu"); setGround("");
    setOrganiserName(""); setOrganiserNumber(""); setOrganiserEmail("");
    setStartDate(""); setEndDate("");
  };

  const handleDeleteTournament = async (id: string, tName: string) => {
    if (!window.confirm(`Delete "${tName || "Tournament"}"?`)) return;
    try {
      await deleteDoc(doc(db, "tournaments", id));
      if (editingId === id) cancelEdit();
    } catch {
      alert("Delete nahi ho saka. Dobara try karein.");
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setBanner(await compressImage(e.target.files[0], 720, 320));
  };
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setLogo(await compressImage(e.target.files[0], 220, 220));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !city.trim() || !ground.trim() || !organiserName.trim() || !organiserNumber.trim()) {
      alert("Please fill all required (*) fields.");
      return;
    }
    setSaving(true);
    try {
      const ref = await (async (payload: Record<string, any>) => {
        if (editingId) {
          await updateDoc(doc(db, "tournaments", editingId), { ...payload, updatedAt: new Date().toISOString() });
          const updatedId = editingId;
          cancelEdit();
          alert("Tournament updated!");
          return { id: updatedId };
        }
        return await addDoc(collection(db, "tournaments"), payload);
      })( {
        name: name.trim(), banner, logo, city: city.trim(),
        venue: ground.trim(), ground: ground.trim(),
        organiserName: organiserName.trim(), organiserNumber: organiserNumber.trim(),
        organiserEmail: organiserEmail.trim(), startDate, endDate,
        category, ballType, pitchType, matchType, format: matchType,
        overs: matchType === "Limited Overs" ? 12 : 10,
        needMoreTeams, needOfficials, status: "Live", teams: [], createdAt: Date.now(),
      });
      onCreated(ref.id);
    } catch {
      alert("Tournament save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#121212] text-white">
      <div className="flex items-center justify-between bg-[#c62828] px-4 py-3.5 shadow">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} className="text-xl font-bold text-white">←</button>
          <h2 className="text-base font-bold tracking-wide">Add a tournament / series</h2>
        </div>
        <span className="text-xs font-semibold text-white/80">RCB Admin</span>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pb-24">
        <div className="relative flex h-44 w-full items-center justify-center bg-[#181818]">
          {banner ? <img src={banner} alt="Banner" className="h-full w-full object-cover" /> : null}
          <label className="absolute flex cursor-pointer flex-col items-center gap-1.5">
            <div className="relative flex h-14 w-16 items-center justify-center rounded-lg bg-zinc-700/80 text-2xl">
              🖼️
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#c62828] text-[11px]">📷</span>
            </div>
            <span className="rounded bg-black/50 px-2 py-0.5 text-xs font-semibold text-zinc-200">
              {banner ? "Change banner" : "Add banner"}
            </span>
            <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
          </label>
        </div>

        <div className="mx-auto max-w-2xl space-y-6 px-4 pt-3">
          <div className="-mt-12 flex flex-col items-start">
            <label className="relative flex cursor-pointer flex-col items-center">
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#121212] bg-white text-3xl text-zinc-400 shadow-lg">
                {logo ? <img src={logo} alt="Logo" className="h-full w-full object-cover" /> : "🛡️"}
              </div>
              <span className="absolute bottom-5 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-[#c62828] text-[11px] text-white">📷</span>
              <span className="mt-1.5 text-xs font-medium text-zinc-300">Add logo</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs text-zinc-400">Tournament / series name <span className="text-red-500">*</span></label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">City <span className="text-red-500">*</span></label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Ground <span className="text-red-500">*</span></label>
              <input type="text" value={ground} onChange={(e) => setGround(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Organiser name <span className="text-red-500">*</span></label>
              <input type="text" value={organiserName} onChange={(e) => setOrganiserName(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Organiser number <span className="text-red-500">*</span></label>
              <input type="tel" value={organiserNumber} onChange={(e) => setOrganiserNumber(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400">Organiser email</label>
              <input type="email" value={organiserEmail} onChange={(e) => setOrganiserEmail(e.target.value)} className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-bold text-white">Tournament dates</p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-400">Start date <span className="text-red-500">*</span></label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
              </div>
              <div>
                <label className="block text-xs text-zinc-400">End date <span className="text-red-500">*</span></label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required className="w-full border-b border-zinc-700 bg-transparent py-2 text-sm text-white outline-none focus:border-[#26a69a]" />
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-bold text-white">Tournament category <span className="text-red-500">*</span></p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button key={cat} type="button" onClick={() => setCategory(cat)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${category === cat ? "bg-[#26a69a] text-white" : "bg-zinc-800 text-zinc-300"}`}>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-bold text-white">Select ball type <span className="text-red-500">*</span></p>
            <div className="flex items-center gap-6">
              {BALL_TYPES.map((b) => {
                const active = ballType === b.id;
                return (
                  <button key={b.id} type="button" onClick={() => setBallType(b.id)} className="flex flex-col items-center gap-1.5">
                    <div className={`relative flex h-12 w-12 items-center justify-center rounded-full border-2 text-xl ${active ? "border-[#26a69a] bg-[#26a69a]/25" : "border-zinc-700 bg-zinc-800"}`}>
                      <span>{b.emoji}</span>
                      {active && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[#26a69a]/75 text-base font-black text-white">✓</span>}
                    </div>
                    <span className="text-xs font-medium text-zinc-200">{b.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-bold text-white">Pitch type</p>
            <div className="flex flex-wrap gap-2">
              {PITCH_TYPES.map((pt) => (
                <button key={pt} type="button" onClick={() => setPitchType(pt)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${pitchType === pt ? "bg-[#26a69a] text-white" : "bg-zinc-800 text-zinc-300"}`}>
                  {pt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-sm font-bold text-white">Match type <span className="text-red-500">*</span></p>
            <div className="flex flex-wrap gap-2">
              {MATCH_TYPES.map((mt) => (
                <button key={mt} type="button" onClick={() => setMatchType(mt)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${matchType === mt ? "bg-[#26a69a] text-white" : "bg-zinc-800 text-zinc-300"}`}>
                  {mt}
                </button>
              ))}
            </div>
      <MatchFormatOversSection matchType={matchType || "T20"} overs={Number(overs || 20)} onChangeMatchType={(v) => { if (typeof setMatchType === "function") setMatchType(v); }} onChangeOvers={(n) => { if (typeof setOvers === "function") setOvers(n); }} />
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-200">
              <input type="checkbox" checked={needMoreTeams} onChange={(e) => setNeedMoreTeams(e.target.checked)} className="h-4 w-4 accent-[#26a69a]" />
              <span>Do you need more teams for your tournament?</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-200">
              <input type="checkbox" checked={needOfficials} onChange={(e) => setNeedOfficials(e.target.checked)} className="h-4 w-4 accent-[#26a69a]" />
              <span>Do you need officials? (e.g. Umpire, Scorer)</span>
            </label>
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#121212]">
          <button type="submit" disabled={saving} className="w-full bg-[#26a69a] py-4 text-sm font-black tracking-wide text-white hover:bg-[#2bbbad] disabled:opacity-50">
            {saving ? "Saving..." : "Next"}
          </button>
        </div>
      </form>
    
      {/* Saved Tournaments: Edit / Update / Delete */}
      <div className="mx-auto mt-6 max-w-2xl px-4 pb-28">
        {editingId && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-200">
            <span>Editing mode active — form update karke <strong>Next / Save</strong> dabayein.</span>
            <button type="button" onClick={cancelEdit} className="ml-2 rounded-lg bg-amber-500 px-3 py-1 font-bold text-black">
              Cancel
            </button>
          </div>
        )}
        <h3 className="mb-3 text-sm font-bold text-white">Saved Tournaments ({tournaments.length})</h3>
        {tournaments.length === 0 ? (
          <p className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 text-xs text-zinc-400">
            Abhi koi tournament save nahi hai.
          </p>
        ) : (
          <div className="space-y-2.5">
            {tournaments.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 text-xs text-white">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{t.name || "Untitled Tournament"}</div>
                  <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                    {t.city || "Kapilvastu"}{t.ground ? ` · ${t.ground}` : ""}{t.overs ? ` · ${t.overs} Ov` : ""}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white
"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTournament(t.id, t.name)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
</div>
  );
}
