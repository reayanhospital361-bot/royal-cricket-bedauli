"use client";

import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const CATEGORIES = ["Breaking", "Match Report", "Tournament", "Announcement", "Player Spotlight"];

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

function compressCover(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        const r = Math.min(720 / img.width, 405 / img.height, 1);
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

export default function AdminNewsPage() {
  const [articles, setArticles] = useState<NewsDoc[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("ALL");

  // Form states
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Match Report");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [author, setAuthor] = useState("Royal Cricket Desk");
  const [image, setImage] = useState("");
  const [isBreaking, setIsBreaking] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "news"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as NewsDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setArticles(list);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    return articles.filter((a) => {
      const okCat = filterCat === "ALL" || a.category === filterCat;
      const q = search.trim().toLowerCase();
      const okQ = !q || a.title.toLowerCase().includes(q) || (a.summary || "").toLowerCase().includes(q);
      return okCat && okQ;
    });
  }, [articles, filterCat, search]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "news"), {
        title: title.trim(),
        summary: summary.trim() || content.trim().slice(0, 120),
        content: content.trim(),
        category,
        author: author.trim() || "Royal Cricket Desk",
        image,
        isBreaking,
        description: summary.trim() || content.trim().slice(0, 120),
        imageUrl: image,
        published: true,
        createdAt: Date.now(),
      });
      setTitle(""); setSummary(""); setContent(""); setImage(""); setIsBreaking(false);
      setShowForm(false);
    } catch {
      alert("News save nahi ho saki.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(a: NewsDoc) {
    await updateDoc(doc(db, "news", a.id), { published: a.published === false });
  }

  async function toggleBreaking(a: NewsDoc) {
    await updateDoc(doc(db, "news", a.id), { isBreaking: !a.isBreaking });
  }

  async function removeArticle(id: string) {
    if (!confirm("Is news ko delete karna hai?")) return;
    await deleteDoc(doc(db, "news", id));
  }

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">📰 News Management</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            {showForm ? "Close ✕" : "+ Post News"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* KPIs */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total</p>
            <p className="text-xl font-black text-white">{articles.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-400">Published</p>
            <p className="text-xl font-black text-emerald-300">{articles.filter((a) => a.published !== false).length}</p>
          </div>
          <div className="rounded-2xl border border-red-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-red-400">Breaking</p>
            <p className="text-xl font-black text-red-400">{articles.filter((a) => a.isBreaking).length}</p>
          </div>
        </section>

        {/* Post News Form */}
        {showForm && (
          <form onSubmit={handlePublish} className="space-y-3 rounded-2xl border border-yellow-400/40 bg-slate-900 p-4 shadow-xl">
            <h2 className="text-sm font-black text-yellow-300">✍️ Publish New Cricket Story</h2>

            <label className="flex h-36 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-emerald-500/50 bg-slate-950 text-xs font-bold text-emerald-300">
              {image ? <img src={image} alt="Cover" className="h-full w-full object-cover" /> : "📷 Tap to upload cover photo (16:9)"}
              <input type="file" accept="image/*" onChange={async (e) => e.target.files?.[0] && setImage(await compressCover(e.target.files[0]))} className="hidden" />
            </label>

            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Headline / News Title *" required className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white" />

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} className={`rounded-full px-3 py-1 text-[11px] font-bold ${category === c ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"}`}>
                  {c}
                </button>
              ))}
            </div>

            <input type="text" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Short Summary (1-2 lines)" className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
            <textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Full News Story *" required className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200" />
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-red-300">
                <input type="checkbox" checked={isBreaking} onChange={(e) => setIsBreaking(e.target.checked)} className="h-4 w-4 accent-red-500" />
                🔴 Mark as Breaking News
              </label>
            </div>

            <button type="submit" disabled={saving} className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50">
              {saving ? "Publishing..." : "Publish News"}
            </button>
          </form>
        )}

        {/* Search & Filter */}
        <div className="grid grid-cols-2 gap-2">
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search news..." className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white" />
          <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white">
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Articles List */}
        <section className="space-y-3">
          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-xs text-slate-400">
              Abhi koi news post nahi hui hai.
            </p>
          ) : (
            filtered.map((a) => (
              <div key={a.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow">
                <div className="flex gap-3 p-3">
                  {a.image && (
                    <img src={a.image} alt={a.title} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {a.isBreaking && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">BREAKING</span>}
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">{a.category || "News"}</span>
                      <span className="text-[10px] text-slate-400">{a.published === false ? "Draft" : "Live"}</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-black text-white">{a.title}</h3>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{a.summary || a.content}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t border-slate-800 bg-slate-950/60 px-3 py-2">
                  <button type="button" onClick={() => togglePublish(a)} className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    {a.published === false ? "Publish" : "Move to Draft"}
                  </button>
                  <button type="button" onClick={() => toggleBreaking(a)} className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-yellow-300">
                    {a.isBreaking ? "Unmark Breaking" : "🔴 Breaking"}
                  </button>
                  <button type="button" onClick={() => removeArticle(a.id)} className="ml-auto rounded-lg bg-red-950/70 px-2.5 py-1 text-[11px] font-bold text-red-400">
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
