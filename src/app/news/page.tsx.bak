"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type NewsDoc = {
  id: string;
  title: string;
  summary?: string;
  content: string;
  category?: string;
  image?: string;
  author?: string;
  isBreaking?: boolean;
  published?: boolean;
  createdAt?: number;
};

export default function PublicNewsPage() {
  const [articles, setArticles] = useState<NewsDoc[]>([]);
  const [cat, setCat] = useState("ALL");
  const [active, setActive] = useState<NewsDoc | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "news"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as NewsDoc)
        .filter((a) => a.published !== false)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setArticles(list);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(
    () => (cat === "ALL" ? articles : articles.filter((a) => a.category === cat)),
    [articles, cat]
  );

  return (
    <main className="min-h-screen bg-[#0b1117] pb-16 text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-yellow-200">ROYAL CRICKET BEDAULI</p>
          <h1 className="text-base font-black text-white">📰 Cricket News & Updates</h1>
        </div>
        <Link href="/live-score" className="rounded-full bg-white px-3.5 py-1.5 text-xs font-black text-[#009270]">
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {["ALL", "Breaking", "Match Report", "Tournament", "Announcement", "Player Spotlight"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                cat === c ? "bg-[#009270] text-white" : "bg-slate-900 text-slate-300"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-xs text-slate-400">
            Abhi koi news available nahi hai.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((a) => (
              <article
                key={a.id}
                onClick={() => setActive(a)}
                className="cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow transition hover:border-emerald-500/50"
              >
                {a.image && <img src={a.image} alt={a.title} className="h-44 w-full object-cover" />}
                <div className="p-3.5">
                  <div className="flex items-center gap-2">
                    {a.isBreaking && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black text-white">BREAKING</span>}
                    <span className="text-[10px] font-bold uppercase text-emerald-400">{a.category || "Cricket"}</span>
                  </div>
                  <h2 className="mt-1 text-base font-black leading-snug text-white">{a.title}</h2>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{a.summary || a.content}</p>
                  <p className="mt-2 text-[10px] font-semibold text-yellow-300">Read Full Story →</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Full Article Modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
            {active.image && <img src={active.image} alt={active.title} className="h-56 w-full object-cover" />}
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-black uppercase text-emerald-300">
                  {active.category || "News"}
                </span>
                <button type="button" onClick={() => setActive(null)} className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-black text-white">
                  Close ✕
                </button>
              </div>
              <h2 className="text-xl font-black text-white">{active.title}</h2>
              <p className="text-[11px] text-slate-400">
                By {active.author || "Royal Cricket Desk"} {active.createdAt ? `· ${new Date(active.createdAt).toLocaleDateString()}` : ""}
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{active.content}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
