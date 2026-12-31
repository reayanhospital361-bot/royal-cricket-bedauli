"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Tpl = {
  id: string; name: string; tag: string;
  bg1: string; bg2: string; bg3: string;
  acc: string; card: string; txt: string; sub: string; btn: string;
};

const TPLS: Tpl[] = [
  { id: "royal", name: "Royal Champion", tag: "POPULAR", bg1: "#081229", bg2: "#102a5c", bg3: "#050b18", acc: "#facc15", card: "rgba(255,255,255,0.1)", txt: "#ffffff", sub: "#fde68a", btn: "#dc2626" },
  { id: "newyear", name: "New Year Special", tag: "NEW", bg1: "#1a0b2e", bg2: "#3b1263", bg3: "#0c071c", acc: "#fbbf24", card: "rgba(251,191,36,0.14)", txt: "#ffffff", sub: "#fcd34d", btn: "#e11d48" },
  { id: "stadium", name: "Night Stadium", tag: "NEW", bg1: "#052e23", bg2: "#0d6b52", bg3: "#031b15", acc: "#fde047", card: "rgba(255,255,255,0.11)", txt: "#ffffff", sub: "#a7f3d0", btn: "#ea580c" },
  { id: "crimson", name: "Premier Clash", tag: "HOT", bg1: "#3b0712", bg2: "#881337", bg3: "#190308", acc: "#facc15", card: "rgba(255,255,255,0.1)", txt: "#ffffff", sub: "#fecdd3", btn: "#0d9488" },
];

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
type FormState = {
  title: string; sub: string; p1: string; p2: string;
  fee: string; dates: string; overs: string; venue: string; phone: string; org: string;
};

const FIELDS: [keyof FormState, string][] = [
  ["title", "Tournament Name"], ["sub", "Season / Subtitle"],
  ["p1", "1st Prize"], ["p2", "2nd Prize"],
  ["fee", "Entry Fee"], ["dates", "Tournament Dates"],
  ["overs", "Overs / Ball Type"], ["venue", "Ground / Venue"],
  ["phone", "Contact Number"], ["org", "Club / Organizer Name"],
];

function drawPoster(cv: HTMLCanvasElement, t: Tpl, f: FormState, logo: HTMLImageElement | null) {
  const c = cv.getContext("2d"); if (!c) return;
  const W = 1080, H = 1350; cv.width = W; cv.height = H;
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, t.bg1); g.addColorStop(0.5, t.bg2); g.addColorStop(1, t.bg3);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(W / 2, 220, 40, W / 2, 220, 620);
  rg.addColorStop(0, "rgba(255,255,255,0.22)"); rg.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = rg; c.fillRect(0, 0, W, H);
  c.strokeStyle = t.acc; c.lineWidth = 8; rr(c, 28, 28, W - 56, H - 56, 36); c.stroke();
  c.fillStyle = t.acc;
  for (let i = 0; i < 24; i++) {
    c.globalAlpha = 0.2 + (i % 4) * 0.15;
    c.beginPath(); c.arc((i * 197) % 940 + 70, (i * 131) % 420 + 70, 3 + (i % 5), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = t.acc; rr(c, 240, 74, 600, 56, 28); c.fill();
  c.fillStyle = "#111827"; c.font = "900 26px sans-serif"; c.textAlign = "center";
  c.fillText((f.org || "ROYAL CRICKET BEDAULI").toUpperCase().slice(0, 32), W / 2, 111);
  c.save(); c.beginPath(); c.arc(W / 2, 224, 68, 0, Math.PI * 2);
  c.fillStyle = "rgba(255,255,255,0.14)"; c.fill(); c.lineWidth = 4; c.strokeStyle = t.acc; c.stroke(); c.clip();
  if (logo) c.drawImage(logo, W / 2 - 68, 156, 136, 136);
  else { c.font = "70px sans-serif"; c.fillText("🏆", W / 2, 248); }
  c.restore();

  c.fillStyle = t.txt; c.font = "900 64px sans-serif";
  const ws = (f.title || "CRICKET LEAGUE").toUpperCase().split(" ");
  let l1 = "", l2 = "";
  for (const w of ws) { if ((l1 + " " + w).trim().length <= 18) l1 = (l1 + " " + w).trim(); else l2 = (l2 + " " + w).trim(); }
  c.fillText(l1, W / 2, l2 ? 368 : 395);
  if (l2) { c.fillStyle = t.acc; c.fillText(l2.slice(0, 22), W / 2, 442); }
  c.fillStyle = t.sub; c.font = "700 30px sans-serif";
  c.fillText((f.sub || "SEASON 1").slice(0, 44), W / 2, 498);

  const pBox = (x: number, lbl: string, val: string) => {
    c.fillStyle = t.card; rr(c, x, 540, 445, 170, 26); c.fill();
    c.strokeStyle = t.acc; c.lineWidth = 3; c.stroke();
    c.fillStyle = t.sub; c.font = "800 28px sans-serif"; c.fillText(lbl, x + 222, 595);
    c.fillStyle = t.acc; c.font = "900 52px sans-serif"; c.fillText(val.slice(0, 14), x + 222, 668);
  };
  pBox(76, "🥇 1ST PRIZE", f.p1 || "Rs. 51,000");
  pBox(559, "🥈 2ND PRIZE", f.p2 || "Rs. 21,000");

  [["💰 ENTRY FEE", f.fee], ["📅 DATES", f.dates], ["🏏 FORMAT", f.overs], ["📍 VENUE", f.venue]].forEach((it, i) => {
    const x = i % 2 === 0 ? 76 : 559, y = 746 + Math.floor(i / 2) * 150;
    c.fillStyle = "rgba(0,0,0,0.34)"; rr(c, x, y, 445, 126, 22); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = 2; c.stroke();
    c.fillStyle = t.acc; c.font = "800 24px sans-serif"; c.fillText(it[0], x + 222, y + 48);
    c.fillStyle = t.txt; c.font = "700 28px sans-serif"; c.fillText((it[1] || "-").slice(0, 25), x + 222, y + 96);
  });

  c.fillStyle = t.btn; rr(c, 260, 1074, 560, 76, 38); c.fill();
  c.fillStyle = "#ffffff"; c.font = "900 32px sans-serif"; c.fillText("REGISTER NOW  →", W / 2, 1123);
  c.fillStyle = t.sub; c.font = "700 28px sans-serif"; c.fillText("📞 CONTACT: " + (f.phone || "98XXXXXXXX").slice(0, 26), W / 2, 1212);
  c.fillStyle = "rgba(255,255,255,0.65)"; c.font = "600 22px sans-serif"; c.fillText("Royal Cricket Bedauli • Poster Maker", W / 2, 1272);
}
export default function PosterMakerPage() {
  const [tpl, setTpl] = useState<Tpl>(TPLS[0]);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [f, setF] = useState<FormState>({
    title: "ROYAL PREMIER LEAGUE 2026", sub: "Bedauli Cricket Tournament • Season 1",
    p1: "Rs. 51,000", p2: "Rs. 21,000", fee: "Rs. 2,500",
    dates: "15 - 20 Jan 2026", overs: "10 Overs • Tennis Ball",
    venue: "Bedauli Ground, Yashodhara", phone: "98XXXXXXXX", org: "Royal Cricket Bedauli",
  });
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const edRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { if (cvRef.current) drawPoster(cvRef.current, tpl, f, logo); }, [tpl, f, logo]);

  const onLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fl = e.target.files?.[0]; if (!fl) return;
    const img = new Image(); img.onload = () => setLogo(img); img.src = URL.createObjectURL(fl);
  };
  const dl = () => {
    const cv = cvRef.current; if (!cv) return;
    const a = document.createElement("a"); a.download = "cricket-tournament-poster.png";
    a.href = cv.toDataURL("image/png"); a.click();
  };
  const share = () => {
    const cv = cvRef.current; if (!cv) return;
    cv.toBlob(async (b) => {
      if (!b) return;
      const fl = new File([b], "tournament-poster.png", { type: "image/png" });
      const n = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean; share?: (d: { title: string; text: string; files: File[] }) => Promise<void> };
      if (typeof n.share === "function" && (!n.canShare || n.canShare({ files: [fl] }))) {
        try { await n.share({ title: f.title, text: f.title + " - " + f.venue, files: [fl] }); return; } catch {}
      }
      dl();
    }, "image/png");
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12 text-slate-900">
      <div className="sticky top-0 z-20 flex items-center gap-3 border-b bg-white px-4 py-3 shadow-sm">
        <Link href="/" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 font-black text-slate-700">←</Link>
        <span className="text-lg font-black tracking-tight text-[#d62828]">ROYAL CRICKET <span className="text-slate-800">POSTERS</span></span>
      </div>
      <div className="mx-auto max-w-4xl space-y-5 px-4 pt-4">
        <div className="rounded-2xl bg-[#d62828] px-6 py-8 text-center text-white shadow-md">
          <h1 className="text-2xl font-black sm:text-3xl">Cricket tournament poster maker</h1>
          <p className="mt-2 text-sm text-white/90">Create beautiful, professional cricket tournament banners for free</p>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-center text-lg font-black text-slate-900">Browse our premium banner styles and pick your favourite</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TPLS.map((item) => (
              <button key={item.id} type="button" onClick={() => setTpl(item)} className="text-center">
                <div style={{ background: "linear-gradient(135deg," + item.bg1 + "," + item.bg2 + ")" }}
                  className={"relative h-44 rounded-2xl p-3 text-white shadow transition " + (tpl.id === item.id ? "ring-4 ring-[#14877c]" : "opacity-90")}>
                  <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black">{item.tag}</span>
                  <div className="mt-6 text-2xl">🏆</div>
                  <div className="mt-2 text-xs font-black uppercase leading-tight" style={{ color: item.acc }}>{item.name}</div>
                  <div className="mt-2 rounded bg-white/15 py-1 text-[10px] font-bold">1st • 2nd Prize</div>
                </div>
                <div className={"mt-2 text-xs font-bold " + (tpl.id === item.id ? "text-[#14877c]" : "text-slate-700")}>{item.name}</div>
              </button>
            ))}
          </div>
          <div className="mt-6 text-center">
            <button type="button" onClick={() => edRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="rounded-full bg-[#14877c] px-8 py-3 text-sm font-black text-white shadow hover:opacity-95">Create Poster →</button>
            <p className="mt-2 text-xs text-slate-500">No sign-up. No design skills needed.</p>
          </div>
        </div>
        <div ref={edRef} className="grid grid-cols-1 gap-5 rounded-2xl bg-white p-5 shadow-sm lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-lg font-black text-slate-900">Customize Tournament Details</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FIELDS.map(([k, lbl]) => (
                <label key={k} className="block">
                  <span className="text-xs font-bold text-slate-600">{lbl}</span>
                  <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900" />
                </label>
              ))}
            </div>
            <label className="block">
              <span className="text-xs font-bold text-slate-600">Club / Tournament Logo (Optional)</span>
              <input type="file" accept="image/*" onChange={onLogo} className="mt-1 block w-full text-xs text-slate-600" />
            </label>
          </div>
          <div className="flex flex-col items-center">
            <canvas ref={cvRef} className="w-full max-w-sm rounded-2xl border shadow-lg" />
            <div className="mt-4 flex w-full max-w-sm gap-3">
              <button type="button" onClick={dl} className="flex-1 rounded-xl bg-[#14877c] py-3 text-sm font-black text-white">Download HD PNG</button>
              <button type="button" onClick={share} className="flex-1 rounded-xl bg-[#102448] py-3 text-sm font-black text-white">Share Poster</button>
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black text-slate-900">How to make a cricket tournament poster</h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Upar diye gaye premium styles mein se apna pasandida poster theme chunein.</li>
            <li>Tournament ka naam, 1st/2nd prize, entry fee, date, ground aur contact bharein.</li>
            <li>Live HD preview check karein aur ek click mein Download ya WhatsApp par Share karein.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
