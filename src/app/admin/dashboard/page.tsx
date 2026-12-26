"use client";

import { useEffect, useState } from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

type ClubInfo = {
  name: string;
  tagline: string;
  location: string;
  ground: string;
  founded: string;
  president: string;
  phone: string;
  whatsapp: string;
  email: string;
  about: string;
  logo: string;
  facebook: string;
  youtube: string;
  instagram: string;
};

const DEFAULT_CLUB: ClubInfo = {
  name: "ROYAL CRICKET BEDAULI",
  tagline: "Pride of Bedauli · Kapilvastu Cricket",
  location: "Bedauli, Kapilvastu, Nepal",
  ground: "Bedauli Cricket Ground",
  founded: "2020",
  president: "",
  phone: "",
  whatsapp: "",
  email: "",
  about: "Royal Cricket Bedauli is the official cricket club and live tournament platform of Bedauli, Kapilvastu, Nepal.",
  logo: "",
  facebook: "",
  youtube: "",
  instagram: "",
};

function compressLogo(file: File, size = 220): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = size;
        c.height = size;
        const m = Math.min(img.width, img.height);
        c.getContext("2d")?.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
        resolve(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function ClubInformationAdminPage() {
  const [info, setInfo] = useState<ClubInfo>(DEFAULT_CLUB);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "clubInfo"), (snap) => {
      if (snap.exists()) {
        setInfo({ ...DEFAULT_CLUB, ...(snap.data() as Partial<ClubInfo>) });
      }
    });
    return () => unsub();
  }, []);

  function updateField<K extends keyof ClubInfo>(key: K, value: ClubInfo[K]) {
    setInfo((prev) => ({ ...prev, [key]: value }));
    if (savedMsg) setSavedMsg("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      await setDoc(doc(db, "settings", "clubInfo"), { ...info, updatedAt: Date.now() }, { merge: true });
      setSavedMsg("Club Information successfully save ho gayi!");
    } catch {
      alert("Save nahi ho saka. Dobara try karein.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">CLUB INFORMATION</p>
            <h1 className="text-base font-black text-white">🏏 {info.name || "ROYAL CRICKET BEDAULI"}</h1>
          </div>
          <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-black text-slate-950">Admin</span>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Live Preview Card */}
        <section className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 via-[#0a2320] to-[#0b1f42] p-5 text-center shadow-xl">
          <label className="mx-auto flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400 bg-slate-950 text-3xl shadow-lg">
            {info.logo ? <img src={info.logo} alt="Club Logo" className="h-full w-full object-cover" /> : "🏏"}
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => e.target.files?.[0] && updateField("logo", await compressLogo(e.target.files[0]))}
              className="hidden"
            />
          </label>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-emerald-300">Tap logo to change</p>
          <h2 className="mt-1 text-xl font-black tracking-wide text-white">{info.name || "ROYAL CRICKET BEDAULI"}</h2>
          <p className="text-xs font-bold text-yellow-300">📍 {info.location || "Bedauli, Kapilvastu, Nepal"}</p>
          {info.tagline && <p className="mt-1 text-[11px] text-slate-300">{info.tagline}</p>}
        </section>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-xl">
          <h3 className="text-sm font-black text-emerald-400">🏛️ Club Identity</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input type="text" value={info.name} onChange={(e) => updateField("name", e.target.value)} placeholder="Club Name *" required className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white" />
            <input type="text" value={info.tagline} onChange={(e) => updateField("tagline", e.target.value)} placeholder="Club Tagline" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="text" value={info.location} onChange={(e) => updateField("location", e.target.value)} placeholder="Location (Bedauli, Kapilvastu, Nepal)" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="text" value={info.ground} onChange={(e) => updateField("ground", e.target.value)} placeholder="Home Ground Name" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="text" value={info.founded} onChange={(e) => updateField("founded", e.target.value)} placeholder="Founded Year (e.g. 2020)" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="text" value={info.president} onChange={(e) => updateField("president", e.target.value)} placeholder="Club President / Manager" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
          </div>

          <h3 className="pt-2 text-sm font-black text-yellow-300">📞 Contact & Social Links</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input type="tel" value={info.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="Phone Number" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="tel" value={info.whatsapp} onChange={(e) => updateField("whatsapp", e.target.value)} placeholder="WhatsApp Number / Group Link" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="email" value={info.email} onChange={(e) => updateField("email", e.target.value)} placeholder="Official Email" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="url" value={info.youtube} onChange={(e) => updateField("youtube", e.target.value)} placeholder="YouTube Channel URL" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="url" value={info.facebook} onChange={(e) => updateField("facebook", e.target.value)} placeholder="Facebook Page URL" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
            <input type="url" value={info.instagram} onChange={(e) => updateField("instagram", e.target.value)} placeholder="Instagram URL" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />
          </div>

          <h3 className="pt-2 text-sm font-black text-emerald-400">📝 About Club</h3>
          <textarea rows={3} value={info.about} onChange={(e) => updateField("about", e.target.value)} placeholder="Write about Royal Cricket Bedauli..." className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white" />

          {savedMsg && (
            <p className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-xs font-black text-emerald-300">
              ✅ {savedMsg}
            </p>
          )}

          <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-50">
            {saving ? "Saving..." : "Save Club Information"}
          </button>
        </form>
      </div>
    </main>
  );
}
