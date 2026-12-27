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
  presidentPhoto: string;
  presidentPhone: string;
  vicePresident: string;
  vicePresidentPhoto: string;
  vicePresidentPhone: string;
  manager: string;
  managerPhoto: string;
  managerPhone: string;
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
  president: "", presidentPhoto: "", presidentPhone: "",
  vicePresident: "", vicePresidentPhoto: "", vicePresidentPhone: "",
  manager: "", managerPhoto: "", managerPhone: "",
  phone: "", whatsapp: "", email: "",
  about: "Royal Cricket Bedauli is the official cricket club and live tournament platform of Bedauli, Kapilvastu, Nepal.",
  logo: "/logo.png?v=3", facebook: "", youtube: "", instagram: "",
};

function compressImg(file: File, size = 200): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = size; c.height = size;
        const m = Math.min(img.width, img.height);
        c.getContext("2d")?.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, size, size);
        resolve(c.toDataURL("image/jpeg", 0.78));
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
      if (snap.exists()) setInfo({ ...DEFAULT_CLUB, ...(snap.data() as Partial<ClubInfo>) });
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
      const cleanInfo = Object.fromEntries(Object.entries(info).filter(([, v]) => v !== undefined));
      await setDoc(doc(db, "settings", "clubInfo"), { ...cleanInfo, updatedAt: Date.now() }, { merge: true });
      setSavedMsg("Club Information & Leadership details save ho gayi!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("ClubInfo Save Error:", err);
      alert("Save nahi ho saka: " + msg);
    } finally {
      setSaving(false);
    }
  }

  const leaders: {
    label: string;
    nameKey: keyof ClubInfo;
    photoKey: keyof ClubInfo;
    phoneKey: keyof ClubInfo;
  }[] = [
    { label: "👑 President", nameKey: "president", photoKey: "presidentPhoto", phoneKey: "presidentPhone" },
    { label: "🥈 Vice President", nameKey: "vicePresident", photoKey: "vicePresidentPhoto", phoneKey: "vicePresidentPhone" },
    { label: "📋 Manager", nameKey: "manager", photoKey: "managerPhoto", phoneKey: "managerPhone" },
  ];

  return (
    <main className="min-h-screen bg-white pb-16 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">CLUB INFORMATION</p>
            <h1 className="text-base font-black text-slate-900">🏏 {info.name || "ROYAL CRICKET BEDAULI"}</h1>
          </div>
          <span className="rounded-full bg-yellow-400 px-3 py-1 text-xs font-black text-slate-950">Admin</span>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        <section className="rounded-2xl border border-emerald-500/40 via-[#0a2320] to-[#0b1f42] p-5 text-center shadow-xl">
          <label className="mx-auto flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400 bg-white text-3xl shadow-lg">
            {true ? <img src={info.logo || "/logo.png?v=3"} alt="Club Logo" className="h-full w-full object-cover" /> : "🏏"}
            <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && updateField("logo", await compressImg(e.target.files[0]))} className="hidden" />
          </label>
          <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#009270]">Tap logo to change</p>
          <h2 className="mt-1 text-xl font-black text-slate-900">{info.name || "ROYAL CRICKET BEDAULI"}</h2>
          <p className="text-xs font-bold text-yellow-300">📍 {info.location || "Bedauli, Kapilvastu, Nepal"}</p>
        </section>

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <h3 className="text-sm font-black text-yellow-300">👥 Club Leadership (President, Vice President & Manager)</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {leaders.map((l) => (
              <div key={l.label} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-center">
                <p className="text-xs font-black text-emerald-400">{l.label}</p>
                <label className="mx-auto flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-yellow-400/60 bg-white text-xs font-bold text-yellow-300">
                  {info[l.photoKey] ? <img src={info[l.photoKey]} alt={l.label} className="h-full w-full object-cover" /> : "📷 Photo"}
                  <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && updateField(l.photoKey, await compressImg(e.target.files[0]))} className="hidden" />
                </label>
                <input type="text" value={info[l.nameKey]} onChange={(e) => updateField(l.nameKey, e.target.value)} placeholder="Full Name" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-900" />
                <input type="tel" value={info[l.phoneKey]} onChange={(e) => updateField(l.phoneKey, e.target.value)} placeholder="Phone Number" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900" />
              </div>
            ))}
          </div>

          <h3 className="pt-2 text-sm font-black text-emerald-400">🏛️ Club Identity</h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input type="text" value={info.name} onChange={(e) => updateField("name", e.target.value)} placeholder="Club Name *" required className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-900" />
            <input type="text" value={info.tagline} onChange={(e) => updateField("tagline", e.target.value)} placeholder="Club Tagline" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="text" value={info.location} onChange={(e) => updateField("location", e.target.value)} placeholder="Location" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="text" value={info.ground} onChange={(e) => updateField("ground", e.target.value)} placeholder="Home Ground Name" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="text" value={info.founded} onChange={(e) => updateField("founded", e.target.value)} placeholder="Founded Year" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="tel" value={info.phone} onChange={(e) => updateField("phone", e.target.value)} placeholder="Club Office Phone" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="tel" value={info.whatsapp} onChange={(e) => updateField("whatsapp", e.target.value)} placeholder="WhatsApp Number / Group Link" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="email" value={info.email} onChange={(e) => updateField("email", e.target.value)} placeholder="Official Email" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="url" value={info.youtube} onChange={(e) => updateField("youtube", e.target.value)} placeholder="YouTube URL" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
            <input type="url" value={info.facebook} onChange={(e) => updateField("facebook", e.target.value)} placeholder="Facebook URL" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </div>

          <textarea rows={3} value={info.about} onChange={(e) => updateField("about", e.target.value)} placeholder="About Royal Cricket Bedauli..." className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900" />

          {savedMsg && <p className="rounded-xl bg-emerald-500/20 px-3 py-2 text-center text-xs font-black text-emerald-300">✅ {savedMsg}</p>}

          <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-50">
            {saving ? "Saving..." : "Save Club Information"}
          </button>
        </form>
      </div>
    </main>
  );
}
