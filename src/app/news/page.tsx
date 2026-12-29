"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

type NewsDoc = {
  id: string;
  title?: string;
  headline?: string;
  category?: string;
  summary?: string;
  content?: string;
  description?: string;
  body?: string;
  image?: string;
  photo?: string;
  author?: string;
  date?: string;
  createdAt?: number | { seconds?: number };
};

const CATEGORIES = ["ALL", "Breaking", "Match Report", "Tournament", "Club Update"];

function formatDate(n: NewsDoc): string {
  if (n.date) return n.date;
  if (typeof n.createdAt === "number") {
    return new Date(n.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }
  if (n.createdAt && typeof n.createdAt === "object" && n.createdAt.seconds) {
    return new Date(n.createdAt.seconds * 1000).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }
  return "Latest";
}

function getTime(n: NewsDoc): number {
  if (typeof n.createdAt === "number") return n.createdAt;
  if (n.createdAt && typeof n.createdAt === "object" && n.createdAt.seconds) return n.createdAt.seconds * 1000;
  return 0;
}

export default function PublicNewsPage() {
  const [news, setNews] = useState<NewsDoc[]>([]);
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activeStory, setActiveStory] = useState<NewsDoc | null>(null);

  useEffect(() => {
    const unsub = onSnapshot(query(collection(db, "news"), where("published", "==", true)), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as NewsDoc)
        .sort((a, b) => getTime(b) - getTime(a));
      setNews(list);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return news.filter((item) => {
      const cat = (item.category || "Cricket").toLowerCase();
      const okCat = category === "ALL" || cat === category.toLowerCase();
      const title = (item.title || item.headline || "").toLowerCase();
      const text = (item.summary || item.content || item.description || item.body || "").toLowerCase();
      const okQ = !q || title.includes(q) || text.includes(q);
      return okCat && okQ;
    });
  }, [news, category, search]);

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-24">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            📰 Cricket News & Updates
          </h1>
        </div>
        <Link
          href="/live-score"
          className="rounded-full bg-white px-4 py-1.5 text-xs font-black shadow-sm"
          style={{ color: "#007a5e" }}
        >
          Live Score
        </Link>
      </header>

      <div className="mx-auto max-w-4xl space-y-4 px-3 pt-4">
        {/* Category Filter Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const isAct = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="shrink-0 rounded-xl px-3.5 py-2 text-xs font-black shadow-sm transition"
                style={{
                  backgroundColor: isAct ? "#009270" : "#ffffff",
                  color: isAct ? "#ffffff" : "#0f172a",
                  border: isAct ? "1px solid #007a5e" : "1px solid #cbd5e1",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search cricket news..."
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold shadow-sm outline-none focus:border-[#009270]"
          style={{ color: "#0f172a" }}
        />

        {/* News List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-bold" style={{ color: "#64748b" }}>
            Abhi is category mein koi news nahi hai.
          </div>
        ) : (
          <section className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => {
              const title = item.title || item.headline || "Cricket Update";
              const body = item.summary || item.content || item.description || item.body || "";
              const img = item.image || item.photo || "";
              return (
                <article
                  key={item.id}
                  onClick={() => setActiveStory(item)}
                  className="cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-[#009270]"
                >
                  {img && (
                    <div className="h-44 w-full overflow-hidden bg-slate-100">
                      <img src={img} alt={title} className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider"
                        style={{ backgroundColor: "#ecfdf5", color: "#007a5e" }}
                      >
                        {item.category || "CRICKET"}
                      </span>
                      <span className="text-[11px] font-semibold" style={{ color: "#64748b" }}>
                        {formatDate(item)}
                      </span>
                    </div>

                    <h2 className="text-base font-black leading-snug" style={{ color: "#0f172a" }}>
                      {title}
                    </h2>

                    {body && (
                      <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: "#475569" }}>
                        {body}
                      </p>
                    )}

                    <div className="pt-1">
                      <span className="text-xs font-black" style={{ color: "#007a5e" }}>
                        Read Full Story →
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Full Story Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs"
          onClick={() => setActiveStory(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between bg-[#009270] px-4 py-3">
              <span className="text-xs font-black uppercase tracking-wider" style={{ color: "#fef08a" }}>
                {activeStory.category || "CRICKET NEWS"}
              </span>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                className="rounded-lg bg-white px-3 py-1 text-xs font-black"
                style={{ color: "#007a5e" }}
              >
                Close ✕
              </button>
            </div>

            {(activeStory.image || activeStory.photo) && (
              <img
                src={activeStory.image || activeStory.photo}
                alt={activeStory.title || "News"}
                className="max-h-64 w-full object-cover"
              />
            )}

            <div className="space-y-3 p-4">
              <p className="text-[11px] font-bold" style={{ color: "#64748b" }}>
                📅 {formatDate(activeStory)} {activeStory.author ? `· ✍️ ${activeStory.author}` : ""}
              </p>
              <h2 className="text-lg font-black leading-snug" style={{ color: "#0f172a" }}>
                {activeStory.title || activeStory.headline}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed" style={{ color: "#334155" }}>
                {activeStory.content || activeStory.body || activeStory.description || activeStory.summary || "Full story coming soon."}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
