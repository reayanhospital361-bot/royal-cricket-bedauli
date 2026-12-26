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
  presidentPhoto: string;
  presidentPhone: string;
  vicePresident: string;
  vicePresidentPhoto: string;
  vicePresidentPhone: string;
  manager: string;
  managerPhoto: string;
  managerPhone: string;
  phone: string;
  logo: string;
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
  phone: "", logo: "",
};

export default function ClubInfoSection() {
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
    <section className="mx-auto my-6 max-w-5xl px-3">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between bg-[#009270] px-4 py-2.5">
          <h2 className="text-xs font-black uppercase tracking-wider" style={{ color: "#ffffff" }}>
            🏏 CLUB INFORMATION
          </h2>
          <Link href="/club-info" className="text-xs font-bold underline" style={{ color: "#fef08a" }}>
            Full Details →
          </Link>
        </div>

        <div className="space-y-4 p-4">
          {/* Club Identity */}
          <div className="flex items-center gap-3">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-slate-900 text-2xl">
              {info.logo ? <img src={info.logo} alt={info.name} className="h-full w-full object-cover" /> : "🏏"}
            </div>
            <div>
              <h3 className="text-base font-black" style={{ color: "#0f172a" }}>{info.name}</h3>
              <p className="text-xs font-bold" style={{ color: "#007a5e" }}>📍 {info.location}</p>
              <p className="text-[11px] font-medium" style={{ color: "#475569" }}>
                🏟️ {info.ground || "Bedauli Cricket Ground"} {info.founded ? `· Est. ${info.founded}` : ""}
              </p>
            </div>
          </div>

          {/* President, Vice President, Manager */}
          {leaders.length > 0 && (
            <div className="grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-3">
              {leaders.map((l) => (
                <div key={l.role} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-white text-sm font-black" style={{ color: "#0b2a5b" }}>
                    {l.photo ? <img src={l.photo} alt={l.name || l.role} className="h-full w-full object-cover" /> : (l.name || l.role).slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: "#009270" }}>{l.role}</p>
                    <p className="truncate text-xs font-black" style={{ color: "#0f172a" }}>{l.name || "—"}</p>
                    {l.phone && (
                      <a href={`tel:${l.phone}`} className="text-[11px] font-bold" style={{ color: "#007a5e" }}>
                        📞 {l.phone}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
