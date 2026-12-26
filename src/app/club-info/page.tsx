"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, onSnapshot } from "firebase/firestore";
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

export default function ClubInfoPublicPage() {
  const [info, setInfo] = useState<ClubInfo>(DEFAULT_CLUB);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "clubInfo"), (snap) => {
      if (snap.exists()) {
        setInfo({ ...DEFAULT_CLUB, ...(snap.data() as Partial<ClubInfo>) });
      }
    });
    return () => unsub();
  }, []);

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-200">CLUB INFORMATION</p>
          <h1 className="text-base font-black text-white">🏏 {info.name}</h1>
        </div>
        <Link href="/" className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-[#009270]">
          Home
        </Link>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-3 pt-4">
        <section className="rounded-2xl border border-emerald-500/40 bg-gradient-to-br from-slate-900 via-[#0a2320] to-[#0b1f42] p-6 text-center shadow-xl">
          <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-400 bg-slate-950 text-4xl shadow-lg">
            {info.logo ? <img src={info.logo} alt={info.name} className="h-full w-full object-cover" /> : "🏏"}
          </div>
          <h2 className="mt-3 text-xl font-black tracking-wide text-white">{info.name}</h2>
          <p className="mt-1 text-xs font-bold text-yellow-300">📍 {info.location}</p>
          {info.tagline && <p className="mt-1 text-xs text-slate-300">{info.tagline}</p>}
          {info.founded && (
            <span className="mt-3 inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-black text-emerald-300">
              Est. {info.founded}
            </span>
          )}
        </section>

        <section className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <p className="text-[10px] font-bold uppercase text-slate-400">Home Ground</p>
            <p className="mt-1 text-sm font-black text-white">🏟️ {info.ground || "Bedauli Cricket Ground"}</p>
          </div>
          {info.president && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-[10px] font-bold uppercase text-slate-400">President / Manager</p>
              <p className="mt-1 text-sm font-black text-yellow-300">👤 {info.president}</p>
            </div>
          )}
          {info.phone && (
            <a href={`tel:${info.phone}`} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 hover:border-emerald-500/50">
              <p className="text-[10px] font-bold uppercase text-slate-400">Phone</p>
              <p className="mt-1 text-sm font-black text-emerald-400">📞 {info.phone}</p>
            </a>
          )}
          {info.email && (
            <a href={`mailto:${info.email}`} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 hover:border-emerald-500/50">
              <p className="text-[10px] font-bold uppercase text-slate-400">Email</p>
              <p className="mt-1 truncate text-sm font-black text-white">✉️ {info.email}</p>
            </a>
          )}
        </section>

        {info.about && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-emerald-400">About Club</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">{info.about}</p>
          </section>
        )}

        {(info.youtube || info.facebook || info.instagram || info.whatsapp) && (
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-yellow-300">Connect With Us</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {info.youtube && <a href={info.youtube} target="_blank" rel="noreferrer" className="rounded-xl bg-red-600/20 px-3.5 py-2 text-xs font-bold text-red-400">▶ YouTube</a>}
              {info.facebook && <a href={info.facebook} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-600/20 px-3.5 py-2 text-xs font-bold text-blue-400">📘 Facebook</a>}
              {info.instagram && <a href={info.instagram} target="_blank" rel="noreferrer" className="rounded-xl bg-pink-600/20 px-3.5 py-2 text-xs font-bold text-pink-400">📸 Instagram</a>}
              {info.whatsapp && (
                <a href={info.whatsapp.startsWith("http") ? info.whatsapp : `https://wa.me/${info.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="rounded-xl bg-emerald-600/20 px-3.5 py-2 text-xs font-bold text-emerald-400">
                  💬 WhatsApp
                </a>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
