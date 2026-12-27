"use client";

import Link from "next/link";
import CricbuzzMenu from "@/components/CricbuzzMenu";

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#e5e7eb] pb-20 text-slate-900">
      <header className="sticky top-0 z-40 bg-[#009270] px-3 py-2.5 text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <CricbuzzMenu />
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png?v=3" alt="Royal Cricket Bedauli" className="h-7 w-7 rounded-full border border-yellow-300 bg-white object-cover" />
            <span className="text-base font-black text-white">Royal Cricket Bedauli</span>
          </Link>
          <Link href="/live-score" className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#009270]">LIVE</Link>
        </div>
      </header>

      <article className="mx-auto max-w-2xl space-y-5 bg-white px-4 py-6 text-[15px] leading-[1.7] text-slate-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Terms of Service</h1>
          <p className="mt-1 text-xs text-slate-500">Last Updated: 27 December 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold uppercase text-slate-900">1. GENERAL TERMS</h2>
          <p>These Terms of Service govern your use of the official website, live scoring platform, and tournament services offered by <strong className="text-slate-900">Royal Cricket Bedauli</strong>, Bedauli, Ward No. 5, Yashodhara Rural Municipality, Kapilvastu, Nepal.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold uppercase text-slate-900">2. TOURNAMENTS &amp; FAIR PLAY</h2>
          <p>All participating teams, players, and officials must follow official match rules, sportsmanship standards, and committee decisions. Management reserves the right to update fixtures, points tables, or records if any scoring correction is needed.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold uppercase text-slate-900">3. USER ACCOUNTS</h2>
          <p>Users are responsible for keeping their login details secure and providing accurate information. Misuse of the platform or fake registrations may result in account suspension.</p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-extrabold uppercase text-slate-900">4. CONTACT &amp; SUPPORT</h2>
          <p>For any queries, please contact our committee through <Link href="/club-info" className="font-semibold text-blue-600 underline">Club Info</Link> or <Link href="/support" className="font-semibold text-blue-600 underline">Support</Link>.</p>
        </section>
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
