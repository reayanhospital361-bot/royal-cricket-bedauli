"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";

const TOOLS = [["image","🖼️ Gemini Image"],["chat","💬 Ask Gemini"],["news","📰 Match News"],["social","📱 WhatsApp Post"],["hype","🎙️ Match Hype"]] as const;
const LANGS = ["Hinglish", "Hindi", "English"] as const;
const STYLES = ["3D Sports Poster", "Night Stadium HD", "Gold Trophy Banner", "Neon Match Graphic"];
const CSS = "html body #rcb-ai [data-ac] :is(h1,h2,h3,p,span,div,label){color:#102448!important;-webkit-text-fill-color:#102448!important}html body #rcb-ai :is(input,textarea,select){background:#fff!important;border:1.5px solid #cbd5e1!important;color:#0f172a!important;-webkit-text-fill-color:#0f172a!important}html body #rcb-ai [data-ad],html body #rcb-ai [data-ad] *{color:#fff!important;-webkit-text-fill-color:#fff!important}";

export default function AdminAiToolsPage() {
  const [tool, setTool] = useState("image"), [lang, setLang] = useState("Hinglish"), [style, setStyle] = useState(STYLES[0]);
  const [event, setEvent] = useState("Royal Premier League 2027"), [teamA, setTeamA] = useState("Royal Cricket Bedauli"), [teamB, setTeamB] = useState("Bhaihs Kunda King");
  const [detail, setDetail] = useState("Bedauli Ground • 2:00 PM • Winner ₹51,000"), [prompt, setPrompt] = useState("");
  const [out, setOut] = useState(""), [img, setImg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [ok, setOk] = useState<boolean | null>(null), [cp, setCp] = useState(false);
  useEffect(() => { fetch("/api/ai-tools").then((r) => r.json()).then((d: { ok?: boolean }) => setOk(Boolean(d.ok))).catch(() => setOk(false)); }, []);
  const gen = async () => {
    setBusy(true); setErr(""); setOut(""); setImg(""); setCp(false);
    try {
      const r = await fetch("/api/ai-tools", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool, lang, style, event, teamA, teamB, detail, prompt }) });
      const d = (await r.json()) as { text?: string; url?: string; error?: string };
      if (!r.ok || d.error) setErr(d.error || "Gemini error aa gaya.");
      else if (d.url) setImg(d.url); else setOut(d.text || "");
    } catch { setErr("Network error. Dubara try karein."); } finally { setBusy(false); }
  };
  const dl = () => { if (!img) return; const a = document.createElement("a"); a.href = img; a.download = "gemini-cricket-poster.png"; a.click(); };
  const copy = async () => { if (!out) return; try { await navigator.clipboard.writeText(out); setCp(true); setTimeout(() => setCp(false), 2000); } catch {} };
  const wa = () => { if (out) window.open("https://wa.me/?text=" + encodeURIComponent(out), "_blank"); };
  return (
    <div id="rcb-ai" className="mx-auto max-w-4xl space-y-4 p-4 pb-24">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div data-ad="1" className="rounded-2xl bg-gradient-to-r from-[#1a73e8] via-[#4f46e5] to-[#0f766e] p-5 text-center shadow">
        <h1 className="text-2xl font-black">✨ Gemini AI Tools</h1>
        <p className="mt-1 text-xs opacity-90">Google Gemini se HD Cricket Poster, Match News, Posts &amp; Chat</p>
        {ok !== null && <span className="mt-2 inline-block rounded-full bg-black/25 px-3 py-0.5 text-[11px] font-black">{ok ? "● Gemini API Connected" : "○ GEMINI_API_KEY Add Karein"}</span>}
      </div>
      <div data-ac="1" className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {TOOLS.map(([id, lb]) => <button key={id} type="button" onClick={() => setTool(id)} data-ad={tool === id ? "1" : undefined} className={"rounded-xl border p-2.5 text-xs font-black " + (tool === id ? "bg-[#1a73e8]" : "bg-slate-50")}>{lb}</button>)}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tool === "image" ? <select value={style} onChange={(e) => setStyle(e.target.value)} className="rounded-xl px-3 py-1.5 text-xs font-bold">{STYLES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
            : LANGS.map((l) => <button key={l} type="button" onClick={() => setLang(l)} data-ad={lang === l ? "1" : undefined} className={"rounded-full px-3 py-1 text-xs font-black " + (lang === l ? "bg-[#102448]" : "bg-slate-100")}>{l}</button>)}
          <Link href="/admin/poster-maker" data-ad="1" className="ml-auto rounded-full bg-[#d62828] px-3 py-1 text-xs font-black">🎨 Poster Maker</Link>
        </div>
        {tool !== "chat" && (
          <div className="grid gap-2 sm:grid-cols-3">
            <input value={event} onChange={(e) => setEvent(e.target.value)} placeholder="Tournament" className="rounded-xl p-2 text-sm" />
            <input value={teamA} onChange={(e) => setTeamA(e.target.value)} placeholder="Team A" className="rounded-xl p-2 text-sm" />
            <input value={teamB} onChange={(e) => setTeamB(e.target.value)} placeholder="Team B" className="rounded-xl p-2 text-sm" />
          </div>
        )}
        {tool !== "chat" && <input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Venue, Time, Prize" className="w-full rounded-xl p-2 text-sm" />}
        <textarea rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={tool === "image" ? "Optional: Custom Gemini poster prompt..." : "Gemini se kuch bhi poochein..."} className="w-full rounded-xl p-2 text-sm" />
        <button data-ad="1" type="button" disabled={busy} onClick={gen} className="w-full rounded-xl bg-[#1a73e8] py-3 text-sm font-black shadow">{busy ? "✨ Gemini bana raha hai..." : tool === "image" ? "🖼️ Generate with Gemini Image" : "✨ Generate with Gemini AI"}</button>
        {err && <div className="rounded-xl bg-red-50 p-3 text-xs font-bold">{err}</div>}
      </div>
      {(img || out) && (
        <div data-ac="1" className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
          {img ? (
            <>
              <img src={img} alt="Gemini Poster" className="mx-auto w-full max-w-xl rounded-xl border shadow" />
              <button data-ad="1" type="button" onClick={dl} className="w-full rounded-xl bg-[#14877c] py-2.5 text-sm font-black">Download Gemini Image PNG</button>
            </>
          ) : (
            <>
              <textarea rows={7} value={out} onChange={(e) => setOut(e.target.value)} className="w-full rounded-xl p-3 text-sm" />
              <div className="flex gap-2">
                <button data-ad="1" type="button" onClick={copy} className="flex-1 rounded-xl bg-[#102448] py-2.5 text-sm font-black">{cp ? "Copied! ✓" : "Copy"}</button>
                <button data-ad="1" type="button" onClick={wa} className="flex-1 rounded-xl bg-[#16a34a] py-2.5 text-sm font-black">Share WhatsApp</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
