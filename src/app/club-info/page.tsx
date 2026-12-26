"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type ClubInfo = {
  name: string; tagline: string; location: string; ground: string; founded: string;
  president: string; presidentPhoto: string; presidentPhone: string;
  vicePresident: string; vicePresidentPhoto: string; vicePresidentPhone: string;
  manager: string; managerPhoto: string; managerPhone: string;
  phone: string; whatsapp: string; email: string; about: string; logo: string;
  facebook: string; youtube: string; instagram: string;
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
  phone: "", whatsapp: "", email: "", about: "", logo: "",
  facebook: "", youtube: "", instagram: "",
};

export default function ClubInfoPublicPage() {
  const [info, setInfo] = useState<ClubInfo>(DEFAULT_CLUB);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "clubInfo"), (snap) => {
      if (snap.exists()) setInfo({ ...DEFAULT_CLUB, ...(snap.data() as Partial<ClubInfo>) });
    });
    return () => unsub();
  }, []);

  const leaders = [
    { role: "President", name: info.president, photo: info.presidentPhoto, phone: info.presidentPhone },
    { role: "Vice President", name: info.vicePresident, photo: info.vicePresidentPhoto, phone: info.vicePresidentPhone },
    { role: "Manager", name: info.manager, photo: info.managerPhoto, phone: info.managerPhone },
  ].filter((l) => l.name || l.photo || l.phone);

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-20">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            CLUB INFORMATION
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            🏏 {info.name}
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-full bg-white px-4 py-1.5 text-xs font-black shadow-sm"
          style={{ color: "#007a5e" }}
        >
          Home
        </Link>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-3 pt-4">
        {/* Clean White Hero Card */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-r from-[#009270] via-[#0b2a5b] to-[#eab308]" />
          <div className="p-6 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-[#009270] bg-slate-900 text-4xl shadow-md">
              {info.logo ? <img src={info.logo} alt={info.name} className="h-full w-full object-cover" /> : "🏏"}
            </div>
            <h2 className="mt-3 text-xl font-black tracking-wide" style={{ color: "#0f172a" }}>
              {info.name}
            </h2>
            <p className="mt-1 text-sm font-bold" style={{ color: "#007a5e" }}>
              📍 {info.location}
            </p>
            {info.tagline && (
              <p className="mt-1 text-xs font-medium" style={{ color: "#475569" }}>
                {info.tagline}
              </p>
            )}
            {info.founded && (
              <span
                className="mt-3 inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold border border-emerald-200"
                style={{ color: "#007a5e" }}
              >
                Est. {info.founded}
              </span>
            )}
          </div>
        </section>

        {/* Club Management */}
        {leaders.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="px-1 text-xs font-black uppercase tracking-wider" style={{ color: "#0b2a5b" }}>
              👥 Club Management
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {leaders.map((l) => (
                <div key={l.role} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-slate-100 text-xl font-black" style={{ color: "#0b2a5b" }}>
                    {l.photo ? <img src={l.photo} alt={l.name || l.role} className="h-full w-full object-cover" /> : (l.name || l.role).slice(0, 2).toUpperCase()}
                  </div>
                  <p className="mt-2 text-[11px] font-black uppercase tracking-wider" style={{ color: "#009270" }}>
                    {l.role}
                  </p>
                  <p className="mt-0.5 text-sm font-black" style={{ color: "#0f172a" }}>
                    {l.name || "—"}
                  </p>
                  {l.phone && (
                    <a
                      href={`tel:${l.phone}`}
                      className="mt-2 inline-block rounded-lg bg-[#009270] px-3 py-1.5 text-xs font-bold shadow-sm"
                      style={{ color: "#ffffff" }}
                    >
                      📞 {l.phone}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Ground & Contact */}
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Home Ground</p>
            <p className="mt-1 text-base font-black" style={{ color: "#0f172a" }}>
              🏟️ {info.ground || "Bedauli Cricket Ground"}
            </p>
          </div>
          {info.phone && (
            <a href={`tel:${info.phone}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[#009270]">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Club Contact</p>
              <p className="mt-1 text-base font-black" style={{ color: "#007a5e" }}>📞 {info.phone}</p>
            </a>
          )}
          {info.email && (
            <a href={`mailto:${info.email}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[#009270]">
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#64748b" }}>Email</p>
              <p className="mt-1 truncate text-sm font-black" style={{ color: "#0f172a" }}>✉️ {info.email}</p>
            </a>
          )}
        </section>

        {/* About Club */}
        {info.about && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-wider" style={{ color: "#007a5e" }}>About Club</h3>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed" style={{ color: "#334155" }}>
              {info.about}
            </p>
          </section>
        )}

        {/* Social Links */}
        {(info.youtube || info.facebook || info.instagram || info.whatsapp) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-wider" style={{ color: "#0b2a5b" }}>Connect With Us</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {info.youtube && <a href={info.youtube} target="_blank" rel="noreferrer" className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold" style={{ color: "#ffffff" }}>▶ YouTube</a>}
              {info.facebook && <a href={info.facebook} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold" style={{ color: "#ffffff" }}>📘 Facebook</a>}
              {info.instagram && <a href={info.instagram} target="_blank" rel="noreferrer" className="rounded-xl bg-pink-600 px-3.5 py-2 text-xs font-bold" style={{ color: "#ffffff" }}>📸 Instagram</a>}
              {info.whatsapp && (
                <a href={info.whatsapp.startsWith("http") ? info.whatsapp : `https://wa.me/${info.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="rounded-xl bg-[#009270] px-3.5 py-2 text-xs font-bold" style={{ color: "#ffffff" }}>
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
