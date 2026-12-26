"use client";

import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

const CATEGORIES = ["Match Highlights", "Live Stream", "Sixes & Wickets", "Club Anthem", "Interviews", "Shorts"];

type VideoDoc = {
  id: string;
  title: string;
  videoUrl: string;
  youtubeId?: string;
  thumbnail?: string;
  category?: string;
  duration?: string;
  isFeatured?: boolean;
  published?: boolean;
  createdAt?: number;
};

function extractYouTubeId(url: string): string {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : "";
}

export default function AdminVideosPage() {
  const [videos, setVideos] = useState<VideoDoc[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("ALL");

  // Form states
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [category, setCategory] = useState("Match Highlights");
  const [duration, setDuration] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "videos"), (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as VideoDoc)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setVideos(list);
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    return videos.filter((v) => {
      const okCat = filterCat === "ALL" || v.category === filterCat;
      const q = search.trim().toLowerCase();
      const okQ = !q || v.title.toLowerCase().includes(q);
      return okCat && okQ;
    });
  }, [videos, filterCat, search]);

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !videoUrl.trim()) return;
    setSaving(true);
    try {
      const ytId = extractYouTubeId(videoUrl.trim());
      const thumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "";
      await addDoc(collection(db, "videos"), {
        title: title.trim(),
        videoUrl: videoUrl.trim(),
        youtubeId: ytId,
        thumbnail: thumb,
        category,
        duration: duration.trim(),
        isFeatured,
        published: true,
        createdAt: Date.now(),
      });
      setTitle(""); setVideoUrl(""); setDuration(""); setIsFeatured(false);
      setShowForm(false);
    } catch {
      alert("Video save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(v: VideoDoc) {
    await updateDoc(doc(db, "videos", v.id), { published: v.published === false });
  }

  async function toggleFeatured(v: VideoDoc) {
    await updateDoc(doc(db, "videos", v.id), { isFeatured: !v.isFeatured });
  }

  async function removeVideo(id: string) {
    if (!confirm("Is video ko delete karna hai?")) return;
    await deleteDoc(doc(db, "videos", id));
  }

  const previewYtId = extractYouTubeId(videoUrl.trim());

  return (
    <main className="min-h-screen bg-slate-950 pb-16 text-white">
      <header className="sticky top-0 z-30 border-b border-emerald-500/30 bg-gradient-to-r from-[#005a45] via-[#007a5e] to-[#0b2a5b] px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-300">ROYAL CRICKET BEDAULI</p>
            <h1 className="text-base font-black text-white">🎬 Videos Management</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-black text-slate-950 shadow hover:bg-yellow-300"
          >
            {showForm ? "Close ✕" : "+ Add Video"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-3 pt-4">
        {/* KPIs */}
        <section className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total</p>
            <p className="text-xl font-black text-white">{videos.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-400">Published</p>
            <p className="text-xl font-black text-emerald-300">{videos.filter((v) => v.published !== false).length}</p>
          </div>
          <div className="rounded-2xl border border-yellow-500/30 bg-slate-900 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-yellow-400">Featured</p>
            <p className="text-xl font-black text-yellow-300">{videos.filter((v) => v.isFeatured).length}</p>
          </div>
        </section>

        {/* Add Video Form */}
        {showForm && (
          <form onSubmit={handleAddVideo} className="space-y-3 rounded-2xl border border-yellow-400/40 bg-slate-900 p-4 shadow-xl">
            <h2 className="text-sm font-black text-yellow-300">➕ Add YouTube / Highlight Video</h2>

            {previewYtId && (
              <img
                src={`https://img.youtube.com/vi/${previewYtId}/hqdefault.jpg`}
                alt="Preview"
                className="h-40 w-full rounded-xl object-cover"
              />
            )}

            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="YouTube / Shorts / Video URL *"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Video Title (e.g. Final Match Highlights) *"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white"
            />

            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    category === c ? "bg-emerald-600 text-white" : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="Duration (e.g. 04:20)"
                className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
              />
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-yellow-300">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-yellow-400"
                />
                ⭐ Mark as Featured
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Video"}
            </button>
          </form>
        )}

        {/* Search & Filter */}
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search video..."
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          />
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Videos List */}
        <section className="space-y-3">
          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center text-xs text-slate-400">
              Abhi koi video add nahi hua hai.
            </p>
          ) : (
            filtered.map((v) => (
              <div key={v.id} className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow">
                <div className="flex gap-3 p-3">
                  <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-xl bg-slate-950">
                    {v.thumbnail ? (
                      <img src={v.thumbnail} alt={v.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-2xl">🎬</div>
                    )}
                    {v.duration && (
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {v.duration}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {v.isFeatured && <span className="rounded bg-yellow-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">FEATURED</span>}
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">{v.category || "Video"}</span>
                      <span className="text-[10px] text-slate-400">{v.published === false ? "Draft" : "Live"}</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-black text-white">{v.title}</h3>
                  </div>
                </div>
                <div className="flex items-center gap-2 border-t border-slate-800 bg-slate-950/60 px-3 py-2">
                  <button type="button" onClick={() => togglePublish(v)} className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                    {v.published === false ? "Publish" : "Draft"}
                  </button>
                  <button type="button" onClick={() => toggleFeatured(v)} className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-yellow-300">
                    {v.isFeatured ? "Unfeature" : "⭐ Feature"}
                  </button>
                  <button type="button" onClick={() => removeVideo(v.id)} className="ml-auto rounded-lg bg-red-950/70 px-2.5 py-1 text-[11px] font-bold text-red-400">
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
