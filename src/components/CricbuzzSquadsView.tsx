"use client";
import React, { useState } from "react";
export type SquadPlayerInput = string | { name?: string; playerName?: string; role?: string; playingRole?: string; position?: string; photo?: string; photoUrl?: string; image?: string; avatar?: string; isCaptain?: boolean; captain?: boolean; isWk?: boolean; isWicketKeeper?: boolean; wicketKeeper?: boolean; isOverseas?: boolean; overseas?: boolean; [key: string]: unknown };
interface Props { teamAName: string; teamBName: string; teamAShort?: string; teamBShort?: string; teamALogo?: string; teamBLogo?: string; teamAPlayers?: SquadPlayerInput[]; teamBPlayers?: SquadPlayerInput[]; }
interface NP { name: string; role: string; photo?: string; ov: boolean; }
const sc = (n: string, e?: string) => {
  if (e?.trim()) return e.trim().toUpperCase();
  const w = n.trim().split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w.map((x) => x[0]).join("").slice(0, 4) : n.trim().slice(0, 3)).toUpperCase() || "TM";
};
const norm = (r: SquadPlayerInput): NP => {
  if (typeof r === "string") return { name: r.trim() || "Player", role: "Player", ov: false };
  let name = String(r?.name || r?.playerName || "").trim() || "Player";
  const c = Boolean(r?.isCaptain || r?.captain) && !/\(\s*c(\s*&\s*wk)?\s*\)/i.test(name);
  const wk = Boolean(r?.isWk || r?.isWicketKeeper || r?.wicketKeeper) && !/\(\s*(c\s*&\s*)?wk\s*\)/i.test(name);
  if (c && wk) name += " (C & WK)"; else if (c) name += " (C)"; else if (wk) name += " (WK)";
  return { name, role: String(r?.role || r?.playingRole || r?.position || "Player").trim() || "Player", photo: String(r?.photo || r?.photoUrl || r?.image || r?.avatar || "").trim() || undefined, ov: Boolean(r?.isOverseas || r?.overseas) };
};
const Plane = () => <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-[#5f6368]"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" /></svg>;
function Badge({ logo, code, bg }: { logo?: string; code: string; bg: string }) {
  const [e, setE] = useState(false);
  return logo && !e ? <img src={logo} alt={code} onError={() => setE(true)} className="h-5 w-7 shrink-0 rounded-[2px] border border-gray-200 bg-white object-cover" /> : <span className={`inline-flex h-5 min-w-7 shrink-0 items-center justify-center rounded-[2px] px-1 text-[9px] font-extrabold text-white ${bg}`}>{code.slice(0, 3)}</span>;
}
function Avatar({ p }: { p: NP }) {
  const [e, setE] = useState(false);
  return p.photo && !e
    ? <img src={p.photo} alt={p.name} onError={() => setE(true)} className="h-10 w-10 shrink-0 rounded-full border border-gray-200 bg-[#e6e6e6] object-cover object-top" />
    : <div className="flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-full bg-[#e6e6e6]"><svg viewBox="0 0 40 40" className="h-9 w-9 fill-[#757575]"><circle cx="20" cy="14" r="7" /><path d="M6 39c0-7.7 6.3-13 14-13s14 5.3 14 13H6z" /></svg></div>;
}
function Cell({ p, right }: { p?: NP; right?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2.5 px-2.5 py-3 ${right ? "flex-row-reverse text-right" : "border-r border-[#e8ebee]"}`}>
      {p ? (<><Avatar key={p.photo || p.name} p={p} /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium leading-tight text-[#222]">{p.name}</p><p className="mt-0.5 truncate text-[11px] leading-tight text-[#666]">{p.role}</p></div>{p.ov && <Plane />}</>) : <div className="h-10" />}
    </div>
  );
}
function Grid({ title, l, r }: { title: string; l: NP[]; r: NP[] }) {
  const rows = Math.max(l.length, r.length);
  if (!rows) return null;
  return <div><div className="border-b border-[#e5e7eb] bg-[#edf0f2] py-2 text-center text-[14px] font-bold text-[#222]">{title}</div>{Array.from({ length: rows }).map((_, i) => <div key={i} className="grid grid-cols-2 border-b border-[#e8ebee] bg-white"><Cell p={l[i]} /><Cell p={r[i]} right /></div>)}</div>;
}
export default function CricbuzzSquadsView({ teamAName, teamBName, teamAShort, teamBShort, teamALogo, teamBLogo, teamAPlayers = [], teamBPlayers = [] }: Props) {
  const sA = sc(teamAName, teamAShort), sB = sc(teamBName, teamBShort);
  const nA = teamAPlayers.map(norm), nB = teamBPlayers.map(norm);
  return (
    <div className="w-full bg-white pb-20">
      <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-[#edf5f4] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2"><Badge key={teamALogo || sA} logo={teamALogo} code={sA} bg="bg-[#009270]" /><span className="truncate text-[13px] font-bold text-[#1f2937]">{sA}</span></div>
        <div className="flex min-w-0 items-center gap-2"><span className="truncate text-[13px] font-bold text-[#1f2937]">{sB}</span><Badge key={teamBLogo || sB} logo={teamBLogo} code={sB} bg="bg-[#1d4ed8]" /></div>
      </div>
      {nA.length || nB.length ? <><Grid title="Playing XI" l={nA.slice(0, 11)} r={nB.slice(0, 11)} /><Grid title="Bench" l={nA.slice(11)} r={nB.slice(11)} /></> : <div className="py-10 text-center text-[13px] text-gray-500">Squad players abhi add nahi hue hain.</div>}
    </div>
  );
}
