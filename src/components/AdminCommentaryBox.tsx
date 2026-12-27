"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, updateDoc, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";

type CustomComm = { id: number; time: string; tag: string; text: string };
type BallRecord = {
  striker?: string;
  bowler?: string;
  runs?: number;
  extraRuns?: number;
  extraType?: string;
  extrasType?: string;
  wicket?: boolean;
  wicketType?: string;
  legal?: boolean;
};
type Match = {
  id: string;
  teamA: string;
  teamB: string;
  status?: string;
  liveScore?: { runs?: number; wickets?: number; balls?: number };
  scoreHistory?: BallRecord[];
  customCommentary?: CustomComm[];
  playerOfMatch?: string;
  playerOfMatchPhoto?: string;
};

const ONE_TAP_UPDATES = [
  { label: "Toss Update", tag: "Toss", text: "Toss is about to take place shortly." },
  { label: "Drinks Break", tag: "Drinks", text: "Players are taking a short drinks break." },
  { label: "Rain Stops Play", tag: "Rain", text: "Rain stops play! Covers are coming on the ground." },
  { label: "Play Resumes", tag: "Live", text: "Good news! Play is about to resume." },
  { label: "Innings Break", tag: "Break", text: "Innings break. Second innings will start shortly." },
  { label: "Match Delayed", tag: "Delay", text: "Match start is slightly delayed. Stay tuned." },
];

export default function AdminCommentaryBox() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [tag, setTag] = useState("Live Update");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [potmInput, setPotmInput] = useState("");
  const [potmPhotoInput, setPotmPhotoInput] = useState("");
  const [potmSaving, setPotmSaving] = useState(false);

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

  async function saveEntry(entryTag: string, entryText: string) {
    if (!selectedId || !entryText.trim()) return;
    setSaving(true);
    try {
      const time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      await updateDoc(doc(db, "publicMatches", selectedId), {
        customCommentary: arrayUnion({
          id: Date.now(),
          time,
          tag: entryTag.trim() || "Update",
          text: entryText.trim(),
        }),
      });
    } catch (err) {
      console.error(err);
      alert("Commentary post nahi ho saki.");
    } finally {
      setSaving(false);
    }
  }

  async function generateAndPostAI() {
    if (!currentMatch) return;
    setAiLoading(true);
    try {
      const history = currentMatch.scoreHistory || [];
      const lastBall = history[history.length - 1] || {};
      const balls = currentMatch.liveScore?.balls || 0;
      const overText = `${Math.floor(balls / 6)}.${balls % 6}`;
      const scoreText = `${currentMatch.liveScore?.runs || 0}/${currentMatch.liveScore?.wickets || 0} (${overText})`;

      const res = await fetch("/api/ai-commentary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bowler: lastBall.bowler || "Bowler",
          batter: lastBall.striker || "Batter",
          runs: Number(lastBall.runs || 0) + Number(lastBall.extraRuns || 0),
          wicket: Boolean(lastBall.wicket),
          wicketType: lastBall.wicketType || "",
          extraType: lastBall.extraType || lastBall.extrasType || "",
          over: overText,
          score: scoreText,
        }),
      });
      const data = await res.json();
      if (data.text) {
        await saveEntry(`AI · ${overText} ov`, data.text);
      }
    } catch (err) {
      console.error(err);
      alert("AI commentary generate nahi ho saki.");
    } finally {
      setAiLoading(false);
    }
  }

  function handlePhotoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 180;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const autoUrl = canvas.toDataURL("image/jpeg", 0.75);
        setPotmPhotoInput(autoUrl);
      };
      img.src = String(ev.target?.result || "");
    };
    reader.readAsDataURL(file);
  }

  async function savePotm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setPotmSaving(true);
    try {
      await updateDoc(doc(db, "publicMatches", selectedId), {
        playerOfMatch: potmInput.trim(),
        playerOfMatchPhoto: potmPhotoInput.trim(),
      });
      alert(potmInput.trim() ? "Player of the Match update ho gaya!" : "Player of the Match hata diya gaya.");
    } catch (err) {
      console.error(err);
      alert("Update nahi ho saka.");
    } finally {
      setPotmSaving(false);
    }
  }

  async function postCommentary(e: React.FormEvent) {
    e.preventDefault();
    await saveEntry(tag, text);
    setText("");
  }

  async function deleteCommentary(id: number) {
    if (!currentMatch) return;
    const updated = (currentMatch.customCommentary || []).filter((c) => c.id !== id);
    await updateDoc(doc(db, "publicMatches", currentMatch.id), { customCommentary: updated });
  }

  return (
    <section className="mx-auto mt-6 max-w-4xl rounded-2xl border border-green-200 bg-white p-4 text-[#222] shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-green-100 pb-2">
        <h2 className="text-base font-black text-[#009270]">🎙️ Live Commentary Box</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={aiLoading || saving || !selectedId}
            onClick={generateAndPostAI}
            className="rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-90 disabled:opacity-50"
          >
            {aiLoading ? "Generating..." : "✨ AI Ball Commentary"}
          </button>
          <a href="/live-score" target="_blank" className="rounded-lg bg-[#009270] px-3 py-1.5 text-xs font-bold text-white">
            View Live
          </a>
        </div>
      </div>

      <form onSubmit={savePotm} className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 sm:flex-row sm:items-center">
        <span className="shrink-0 text-xs font-extrabold text-amber-800">🏆 Player of the Match:</span>
        <input
          type="text"
          value={potmInput}
          onChange={(e) => setPotmInput(e.target.value)}
          placeholder={currentMatch?.playerOfMatch || "Player ka naam likhein..."}
          className="flex-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-sm"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100">
          {potmPhotoInput ? (
            <img src={potmPhotoInput} alt="Preview" className="h-6 w-6 rounded-full object-cover" />
          ) : (
            <span>📸</span>
          )}
          <span>{potmPhotoInput ? "Photo Ready (Change)" : "Upload Photo"}</span>
          <input type="file" accept="image/*" onChange={handlePhotoFile} className="hidden" />
        </label>
        <button
          type="submit"
          disabled={potmSaving || !selectedId}
          className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          {potmSaving ? "Saving..." : "Save POTM"}
        </button>
      </form>

      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-gray-500">
        One-Tap Instant Post
      </p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {ONE_TAP_UPDATES.map((item) => (
          <button data-instant="1"
            key={item.label}
            type="button"
            disabled={saving || !selectedId}
            onClick={() => saveEntry(item.tag, item.text)}
            className="rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-bold text-[#009270] hover:bg-[#009270] hover:text-white disabled:opacity-50"
          >
            ⚡ {item.label}
          </button>
        ))}
      </div>

      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}
          className="w-full rounded-lg border border-gray-300 bg-white p-2 text-sm font-semibold">
          {matches.map((m) => (
            <option key={m.id} value={m.id}>{m.teamA} vs {m.teamB} ({m.status || "Upcoming"})</option>
          ))}
        </select>
        <input type="text" value={tag} onChange={(e) => setTag(e.target.value)}
          placeholder="Tag (e.g. Rain, Toss, 4.2 Over)" className="w-full rounded-lg border border-gray-300 p-2 text-sm" />
      </div>

      <form onSubmit={postCommentary} className="flex flex-col gap-2 sm:flex-row">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Ya apna custom message likhein..." className="flex-1 rounded-lg border border-gray-300 p-2.5 text-sm" required />
        <button data-instant="1" type="submit" disabled={saving}
          className="rounded-lg bg-[#009270] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#007a5e] disabled:opacity-50">
          {saving ? "Posting..." : "Post"}
        </button>
      </form>

      {currentMatch?.customCommentary && currentMatch.customCommentary.length > 0 && (
        <div className="mt-4 max-h-48 space-y-2 overflow-y-auto border-t pt-3">
          {[...currentMatch.customCommentary].reverse().map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-2 rounded-lg bg-gray-50 p-2.5 text-xs">
              <div><span className="font-bold text-gray-900">{c.time} ({c.tag}): </span><span className="text-gray-700">{c.text}</span></div>
              <button data-instant="1" type="button" onClick={() => deleteCommentary(c.id)} className="shrink-0 font-bold text-red-600 hover:underline">Delete</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
