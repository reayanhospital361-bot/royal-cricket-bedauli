"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function AdminLiveStreamPage() {
  const [title, setTitle] = useState("Royal Cricket Bedauli — Live Match");
  const [subtitle, setSubtitle] = useState("Bedauli Cricket Ground, Kapilvastu");
  const [streamUrl, setStreamUrl] = useState("");
  const [isLive, setIsLive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    getDoc(doc(db, "settings", "liveStream")).then((snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.title) setTitle(d.title);
        if (d.subtitle) setSubtitle(d.subtitle);
        if (d.streamUrl) setStreamUrl(d.streamUrl);
        if (typeof d.isLive === "boolean") setIsLive(d.isLive);
      }
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      await setDoc(
        doc(db, "settings", "liveStream"),
        { title, subtitle, streamUrl: streamUrl.trim(), isLive, updatedAt: Date.now() },
        { merge: true }
      );
      setMsg("Live Stream settings save ho gayi!");
    } catch (err: unknown) {
      alert("Save nahi ho saka: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f1f5f9] p-4 text-slate-900">
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-[#009270]">📺 Live Stream Manager</h1>
          <Link href="/live-stream" className="rounded bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            View Public Page →
          </Link>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Match Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="e.g. Bedauli XI vs Kapilvastu Stars — Final" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Ground / Tournament Info</label>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="Bedauli Cricket Ground, Kapilvastu" />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">YouTube ya Facebook Live URL</label>
            <input value={streamUrl} onChange={(e) => setStreamUrl(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" placeholder="YouTube ya Facebook Live link paste karein..." />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded border border-slate-200 bg-slate-50 p-3 text-sm font-bold">
            <input type="checkbox" checked={isLive} onChange={(e) => setIsLive(e.target.checked)} className="h-4 w-4 accent-[#009270]" />
            <span>Stream is LIVE now (Public par dikhayein)</span>
          </label>

          {msg && <p className="rounded bg-emerald-50 p-2.5 text-center text-xs font-bold text-emerald-700">{msg}</p>}

          <button type="submit" disabled={saving} className="w-full rounded bg-[#009270] py-2.5 text-sm font-bold text-white hover:bg-[#007a5e]">
            {saving ? "Saving..." : "Save Live Stream"}
          </button>
        </form>
      </div>
    </main>
  );
}
