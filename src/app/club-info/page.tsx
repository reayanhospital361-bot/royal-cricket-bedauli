"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import CricbuzzMenu from "@/components/CricbuzzMenu";

type ClubInfo = {
  name?: string;
  phone?: string;
  email?: string;
  established?: string;
  logo?: string;
  president?: string;
  presidentPhoto?: string;
  presidentPhone?: string;
  vicePresident?: string;
  vicePresidentPhoto?: string;
  vicePresidentPhone?: string;
  manager?: string;
  managerPhoto?: string;
  managerPhone?: string;
};

export default function ClubInfoPage() {
  const [info, setInfo] = useState<ClubInfo>({});

  useEffect(() => {
    getDoc(doc(db, "settings", "clubInfo"))
      .then((snap) => {
        if (snap.exists()) setInfo(snap.data() as ClubInfo);
      })
      .catch(() => {});
  }, []);

  const clubName = info.name || "Royal Cricket Bedauli";
  const leaders = [
    { role: "President", name: info.president, photo: info.presidentPhoto, phone: info.presidentPhone },
    { role: "Vice President", name: info.vicePresident, photo: info.vicePresidentPhoto, phone: info.vicePresidentPhone },
    { role: "Manager", name: info.manager, photo: info.managerPhoto, phone: info.managerPhone },
  ];

  return (
    <main className="min-h-screen bg-[#e5e7eb] pb-20 text-slate-900">
      <header className="sticky top-0 z-40 bg-[#009270] px-3 py-2.5 text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <CricbuzzMenu />
          <Link href="/" className="flex items-center gap-2">
            <img src={info.logo || "/logo.png?v=3"} alt={clubName} className="h-7 w-7 rounded-full border border-yellow-300 bg-white object-cover" />
            <span className="text-base font-black tracking-tight text-white">{clubName}</span>
          </Link>
          <Link href="/live-score" className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#009270]">LIVE</Link>
        </div>
      </header>

      <article className="mx-auto max-w-2xl bg-white px-4 py-6 shadow-sm space-y-5 text-[15px] leading-[1.7] text-slate-700">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          About Us — Royal Cricket Bedauli
        </h1>

        <section>
          <h2 className="mb-1.5 text-base font-extrabold text-[#009270]">Who We Are</h2>
          <p>
            Royal Cricket Bedauli is the official cricket club and digital hub dedicated to promoting local cricket in Bedauli, Ward No. 5, Yashodhara Rural Municipality, Kapilvastu, Nepal. Built by passionate cricket lovers, our club brings players, fans, and the local community together through competitive matches and well-organized tournaments.
          </p>
        </section>

        <section>
          <h2 className="mb-1.5 text-base font-extrabold text-[#009270]">Our Mission</h2>
          <p>
            Our goal is to give local talent a professional platform to shine. We aim to raise the standard of grassroots cricket in Yashodhara and Kapilvastu by organizing fair tournaments, encouraging sportsmanship, and inspiring the next generation of cricketers.
          </p>
        </section>

        <section>
          <h2 className="mb-1.5 text-base font-extrabold text-[#009270]">What We Offer</h2>
          <p className="mb-2">To give local cricket a stadium-level experience, our official platform provides:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong className="text-slate-900">Live Scoring &amp; Commentary:</strong> Real-time ball-by-ball updates, live scorecards, and match commentary.</li>
            <li><strong className="text-slate-900">Tournaments &amp; Points Tables:</strong> Complete match schedules, results, and auto-updated tournament standings.</li>
            <li><strong className="text-slate-900">Player &amp; Squad Profiles:</strong> Dedicated profiles and career stats to highlight our local stars.</li>
            <li><strong className="text-slate-900">News &amp; Highlights:</strong> Latest club announcements, match updates, and video highlights.</li>
          </ul>
        </section>

        <section className="border-t border-slate-200 pt-5">
          <h2 className="mb-1.5 text-base font-extrabold text-[#009270]">Club Leadership</h2>
          <p className="mb-4">
            Royal Cricket Bedauli is managed by a dedicated committee working behind the scenes to keep the game growing:
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {leaders.map((l) => (
              <div key={l.role} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#009270] bg-white">
                  {l.photo ? <img src={l.photo} alt={l.name || l.role} className="h-full w-full object-cover" /> : <span className="text-lg">👤</span>}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-[#009270]">{l.role}</p>
                  <p className="truncate text-sm font-bold text-slate-900">{l.name || "Updating soon"}</p>
                  {l.phone && <a href={`tel:${l.phone}`} className="text-xs font-semibold text-slate-600">{l.phone}</a>}
                </div>
              </div>
            ))}
          </div>
        </section>

        {(info.phone || info.email || info.established) && (
          <div className="flex flex-wrap gap-4 border-t border-slate-200 pt-4 text-xs text-slate-600">
            {info.phone && <span>📞 {info.phone}</span>}
            {info.email && <span>✉️ {info.email}</span>}
            {info.established && <span>🏏 Est. {info.established}</span>}
          </div>
        )}
      </article>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-5 py-1.5 text-center text-[11px] font-medium text-slate-600">
          <Link href="/" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏠</span><span>Home</span></Link>
          <Link href="/matches" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏏</span><span>Matches</span></Link>
          <Link href="/tournaments" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏆</span><span>Series</span></Link>
          <Link href="/videos" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">▶️</span><span>Videos</span></Link>
          <Link href="/news" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">📰</span><span>News</span></Link>
        </div>
      </nav>
    </main>
  );
}
