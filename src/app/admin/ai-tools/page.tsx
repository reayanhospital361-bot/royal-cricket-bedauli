"use client";
import React, { useState } from "react";
import Link from "next/link";

const TOOLS = [
  ["image", "🖼️ AI Image Gen", "Tournament & match AI poster"],
  ["news", "📰 Match News", "Scorecard se turant report"],
  ["social", "📱 WhatsApp / FB", "Match promo & share post"],
  ["poster", "🎨 Poster Prompt", "Taglines & prompt maker"],
  ["hype", "🎙️ Match Hype", "Commentary & mic intro"],
] as const;
const LANGS = ["Hinglish", "Hindi", "English"] as const;
const STYLES = ["Realistic 3D Sports Poster", "Cinematic Stadium Art", "Vector Championship Design", "Vintage Trophy Poster", "Neon Match Day Graphic"];
const CSS = "html body #rcb-ai [data-ac] :is(h1,h2,h3,p,span,div,label){color:#102448!important;-webkit-text-fill-color:#102448!important}" +
  "html body #rcb-admin-shell #rcb-ai :is(input,textarea,select),html body #rcb-ai :is(input,textarea,select){background:#fff!important;background-color:#fff!important;border:1.5px solid #cbd5e1!important;color:#0f172a!important;-webkit-text-fill-color:#0f172a!important;caret-color:#0f172a!important}" +
  "html body #rcb-ai [data-ad],html body #rcb-ai [data-ad] *{color:#fff!important;-webkit-text-fill-color:#fff!important}";

export default function AdminAiToolsPage() {
  const [tool, setTool] = useState("image");
  const [lang, setLang] = useState("Hinglish");
  const [style, setStyle] = useState(STYLES[0]);
  const [event, setEvent] = useState("Royal Premier League 2026");
  const [teamA, setTeamA] = useState("Royal Cricket Bedauli");
  const [teamB, setTeamB] = useState("Bhaihs Kunda King");
  const [detail, setDetail] = useState("Bedauli Ground, Yashodhara • 2:00 PM • Winner Rs. 51,000");
  const [out, setOut] = useState("");
  const [imgUrl, setImgUrl] = useState("");
  const [mode, setMode] = useState("");
  const [busy, setBusy] = useState(false);
  const [cp, setCp] = useState(false);

  const gen = async () => {
    setBusy(true); setCp(false); setOut(""); setImgUrl("");
    try {
      const r = await fetch("/api/ai-tools", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, lang, event, teamA, teamB, detail, style }),
      });
      const d = (await r.json()) as { text?: string; url?: string; mode?: string };
      if (tool === "image" && d.url) {
        setImgUrl(d.url); setMode("ai-image");
      } else {
        setOut(d.text || ""); setMode(d.mode || "instant");
      }
    } catch { setOut("Error aa gaya, dubara try karein."); } finally { setBusy(false); }
  };
  const dlImg = async () => {
    if (!imgUrl) return;
    try {
      const r = await fetch(imgUrl); const b = await r.blob();
      const a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = `${teamA}-vs-${teamB}-ai-poster.png`; a.click();
    } catch { window.open(imgUrl, "_blank"); }
  };
  const wa = () => {
    if (imgUrl) window.open(`https://wa.me/?text=${encodeURIComponent("Check out our AI Match Poster: " + imgUrl)}`, "_blank");
    else if (out) window.open(`https://wa.me/?text=${encodeURIComponent(out)}`, "_blank");
  };
  const copy = async () => {
    if (!out) return;
    try { await navigator.clipboard.writeText(out); setCp(true); setTimeout(() => setCp(false), 2000); } catch {}
  };

  return (
    <div id="rcb-ai" className="mx-auto max-w-4xl space-y-4 p-4 pb-24">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div data-ad="1" className="rounded-2xl bg-gradient-to-r from-[#0b1f44] via-[#123c7a] to-[#0f766e] p-6 text-center shadow">
        <h1 className="text-2xl font-black">🤖 Royal Cricket AI Tools</h1>
        <p className="mt-1 text-xs opacity-90">AI Tournament Poster Generator, Match News, WhatsApp Posts &amp; Hype Maker</p>
      </div>
      <div data-ac="1" className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {TOOLS.map(([id, lb, ds]) => (
            <button key={id} type="button" onClick={() => setTool(id)} data-ad={tool === id ? "1" : undefined}
              className={"rounded-xl border p-2.5 text-left " + (tool === id ? "bg-[#0f766e] shadow" : "bg-slate-50")}>
              <div className="text-xs font-black">{lb}</div>
              <div className="mt-0.5 text-[10px] opacity-80">{ds}</div>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tool === "image" ? (
            <>
              <span className="text-xs font-black">Poster Style:</span>
              <select value={style} onChange={(e) => setStyle(e.target.value)} className="rounded-xl border bg-white px-3 py-1 text-xs font-bold text-slate-800">
                {STYLES.map((s) => (<option key={s} value={s}>{s}</option>))}
              </select>
            </>
          ) : (
            <>
              <span className="text-xs font-black">Language:</span>
              {LANGS.map((l) => (
                <button key={l} type="button" onClick={() => setLang(l)} data-ad={lang === l ? "1" : undefined}
                  className={"rounded-full px-3.5 py-1 text-xs font-black " + (lang === l ? "bg-[#102448]" : "bg-slate-100")}>{l}</button>
              ))}
            </>
          )}
          <Link href="/admin/poster-maker" data-ad="1" className="ml-auto rounded-full bg-[#d62828] px-3.5 py-1 text-xs font-black">🎨 Poster Maker →</Link>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <label className="block text-xs font-bold">Tournament<input value={event} onChange={(e) => setEvent(e.target.value)} className="mt-1 w-full rounded-xl p-2 text-sm" /></label>
          <label className="block text-xs font-bold">Team A<input value={teamA} onChange={(e) => setTeamA(e.target.value)} className="mt-1 w-full rounded-xl p-2 text-sm" /></label>
          <label className="block text-xs font-bold">Team B<input value={teamB} onChange={(e) => setTeamB(e.target.value)} className="mt-1 w-full rounded-xl p-2 text-sm" /></label>
        </div>
        <label className="block text-xs font-bold">Score / Date / Venue / Details<textarea rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} className="mt-1 w-full rounded-xl p-2 text-sm" /></label>
        <button data-ad="1" type="button" disabled={busy} onClick={gen} className="w-full rounded-xl bg-[#0f766e] py-3 text-sm font-black shadow">{busy ? "Generating AI..." : tool === "image" ? "🎨 Generate AI Match Poster" : "✨ Generate with AI"}</button>
      </div>
      {(imgUrl || out) && (
        <div data-ac="1" className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-black">{tool === "image" ? "Generated AI Poster" : "AI Output"}</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black">{tool === "image" ? "HD AI Image" : mode === "gemini" ? "Live Gemini AI" : "Instant Smart AI"}</span>
          </div>
          {imgUrl ? (
            <div className="flex flex-col items-center gap-3">
              <img src={imgUrl} alt="AI Generated Cricket Poster" className="w-full max-w-xl rounded-xl border shadow-md" />
              <div className="flex w-full max-w-xl gap-2.5">
                <button data-ad="1" type="button" onClick={dlImg} className="flex-1 rounded-xl bg-[#14877c] py-2.5 text-sm font-black">Download AI Poster</button>
                <button data-ad="1" type="button" onClick={wa} className="flex-1 rounded-xl bg-[#16a34a] py-2.5 text-sm font-black">Share WhatsApp</button>
              </div>
            </div>
          ) : (
            <>
              <textarea rows={7} value={out} onChange={(e) => setOut(e.target.value)} className="w-full rounded-xl p-3 text-sm" />
              <div className="flex gap-2.5">
                <button data-ad="1" type="button" onClick={copy} className="flex-1 rounded-xl bg-[#102448] py-2.5 text-sm font-black">{cp ? "Copied! ✓" : "Copy Text"}</button>
                <button data-ad="1" type="button" onClick={wa} className="flex-1 rounded-xl bg-[#16a34a] py-2.5 text-sm font-black">Share WhatsApp</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
