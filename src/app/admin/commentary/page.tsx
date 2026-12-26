"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";

type CustomComm = {
  id: number;
  time: string;
  tag: string;
  text: string;
};

type Match = {
  id: string;
  teamA: string;
  teamB: string;
  status?: string;
  customCommentary?: CustomComm[];
};

export default function AdminCommentaryPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [tag, setTag] = useState("Live Update");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "publicMatches"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Match[];
      setMatches(list);
      if (!selectedId && list.length > 0) {
        const live = list.find((m) => m.status === "Live") || list[0];
        setSelectedId(live.id);
      }
    });
    return () => unsub();
  }, [selectedId]);

  const currentMatch = matches.find((m) => m.id === selectedId);

  async function postCommentary(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !text.trim()) return;
    setSaving(true);
    try {
      const now = new Date();
      const time = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      await updateDoc(doc(db, "publicMatches", selectedId), {
        customCommentary: arrayUnion({
          id: Date.now(),
          time,
          tag: tag.trim() || "Update",
          text: text.trim(),
        }),
      });
      setText("");
    } catch (err) {
      console.error(err);
      alert("Post karne mein error aaya.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCommentary(id: number) {
    if (!currentMatch) return;
    const updated = (currentMatch.customCommentary || []).filter((c) => c.id !== id);
    await updateDoc(doc(db, "publicMatches", currentMatch.id), {
      customCommentary: updated,
    });
  }

  return (
    <main className="min-h-screen bg-[#f2f4f3] p-4 text-[#222]">
      <div className="mx-auto max-w-xl rounded-xl bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <h1 className="text-lg font-black text-[#009270]">Live Commentary Admin</h1>
          <a href="/live-score" className="rounded bg-[#009270] px-3 py-1.5 text-xs font-bold text-white">
            View Live Score
          </a>
        </div>

        <label className="mb-1 block text-xs font-bold text-gray-600">Select Match</label>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="mb-4 w-full rounded-lg border border-gray-300 p-2.5 text-sm font-semibold"
        >
          {matches.map((m) => (
            <option key={m.id} value={m.id}>
              {m.teamA} vs {m.teamB} ({m.status || "Upcoming"})
            </option>
          ))}
        </select>

        <form onSubmit={postCommentary} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-600">Tag / Over (Optional)</label>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="e.g. Rain, Toss, 4.2 Over, Highlight"
              className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-600">Commentary Message</label>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Yahan live commentary likhein..."
              className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              required
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#009270] py-2.5 text-sm font-bold text-white hover:bg-[#007a5e] disabled:opacity-50"
          >
            {saving ? "Posting..." : "Post Live Commentary"}
          </button>
        </form>

        <div className="mt-6 border-t pt-4">
          <h2 className="mb-3 text-xs font-bold uppercase text-gray-500">Posted Commentary</h2>
          <div className="space-y-2.5">
            {[...(currentMatch?.customCommentary || [])].reverse().map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-2 rounded-lg border p-3 text-sm">
                <div>
                  <span className="font-bold text-[#111]">{c.time} Local Time ({c.tag}): </span>
                  <span>{c.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCommentary(c.id)}
                  className="shrink-0 rounded bg-red-50 px-2 py-1 text-xs font-bold text-red-600"
                >
                  Delete
                </button>
              </div>
            ))}
            {(!currentMatch?.customCommentary || currentMatch.customCommentary.length === 0) && (
              <p className="text-center text-xs text-gray-400">Abhi koi custom commentary post nahi hui hai.</p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
