"use client";
import React, { useEffect, useRef, useState } from "react";

type Fx = "b" | "f" | "s";
type Tpl = { id: string; name: string; tag: string; fx: Fx; c: [string, string, string, string, string, string, string] };
type F = { title: string; sub: string; p1: string; p2: string; fee: string; dates: string; overs: string; venue: string; phone: string; org: string };

const TPLS: Tpl[] = [
  { id: "xmas", name: "Christmas Special", tag: "NEW", fx: "s", c: ["#450a0a", "#064e3b", "#022c22", "#facc15", "#fde047", "#fef08a", "#dc2626"] },
  { id: "ny", name: "New Year Special", tag: "NEW", fx: "f", c: ["#0f172a", "#312e81", "#020617", "#fbbf24", "#f59e0b", "#fde68a", "#e11d48"] },
  { id: "royal", name: "Royal Stadium Gold", tag: "POPULAR", fx: "b", c: ["#081229", "#102a5c", "#040914", "#facc15", "#eab308", "#fde68a", "#dc2626"] },
  { id: "night", name: "Night Floodlight T20", tag: "HOT", fx: "b", c: ["#022c22", "#0f766e", "#042f2e", "#fde047", "#34d399", "#a7f3d0", "#ea580c"] },
  { id: "box", name: "Premier Box League", tag: "NEW", fx: "f", c: ["#3b0712", "#881337", "#190308", "#facc15", "#fb7185", "#fecdd3", "#0d9488"] },
  { id: "desi", name: "Champion Cup Desi", tag: "PRO", fx: "b", c: ["#431407", "#9a3412", "#1c1917", "#fde047", "#fb923c", "#fed7aa", "#14877c"] },
];
const FIELDS: [keyof F, string][] = [
  ["title", "Tournament Name"], ["sub", "Season / Subtitle"],
  ["p1", "1st Prize"], ["p2", "2nd Prize"], ["fee", "Entry Fee"],
  ["dates", "Dates"], ["overs", "Overs / Ball"], ["venue", "Ground / Venue"],
  ["phone", "Contact No."], ["org", "Club / Organizer"],
];
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h); c.lineTo(x+r,y+h);
  c.quadraticCurveTo(x,y+h,x,y+h-r); c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
}
function trophy(c: CanvasRenderingContext2D, x: number, y: number, a: string, b: string) {
  c.save(); const g = c.createLinearGradient(x-50,y-56,x+50,y+60);
  g.addColorStop(0,"#fffbeb"); g.addColorStop(0.45,a); g.addColorStop(1,b);
  c.strokeStyle = a; c.lineWidth = 8;
  c.beginPath(); c.arc(x-42,y-20,22,1.57,4.71); c.stroke();
  c.beginPath(); c.arc(x+42,y-20,22,-1.57,1.57); c.stroke();
  c.fillStyle = g; c.beginPath(); c.moveTo(x-44,y-52); c.lineTo(x+44,y-52);
  c.quadraticCurveTo(x+38,y+12,x,y+22); c.quadraticCurveTo(x-38,y+12,x-44,y-52); c.fill();
  c.fillRect(x-12,y+18,24,28); rr(c,x-36,y+44,72,16,6); c.fill(); c.restore();
}
function bat(c: CanvasRenderingContext2D, x: number, y: number, a: number) {
  c.save(); c.translate(x,y); c.rotate(a); c.fillStyle = "#1e293b"; rr(c,-7,-120,14,48,5); c.fill();
  const g = c.createLinearGradient(-20,-72,20,72); g.addColorStop(0,"#fef3c7"); g.addColorStop(1,"#b45309");
  c.fillStyle = g; rr(c,-20,-72,40,144,10); c.fill(); c.strokeStyle = "#78350f"; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(0,-70); c.lineTo(0,70); c.stroke(); c.restore();
}
function ball(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.save(); const g = c.createRadialGradient(x-r/3,y-r/3,r/9,x,y,r);
  g.addColorStop(0,"#ff8585"); g.addColorStop(0.45,"#dc2626"); g.addColorStop(1,"#650d0d");
  c.fillStyle = g; c.beginPath(); c.arc(x,y,r,0,6.28); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 3; c.setLineDash([5,4]);
  c.beginPath(); c.arc(x-r*0.3,y,r*0.9,-0.85,0.85); c.stroke(); c.setLineDash([]); c.restore();
}
function stumps(c: CanvasRenderingContext2D, x: number, y: number) {
  c.save(); [-26,0,26].forEach(d => { c.fillStyle = "#f59e0b"; rr(c,x+d-5,y-64,10,128,4); c.fill(); });
  c.fillStyle = "#fef08a"; rr(c,x-30,y-70,28,7,3); c.fill(); rr(c,x+2,y-70,28,7,3); c.fill(); c.restore();
}
function drawPoster(cv: HTMLCanvasElement, t: Tpl, f: F, logo: HTMLImageElement | null, sc = 1) {
  const c = cv.getContext("2d"); if (!c) return;
  const [b1,b2,b3,ac,ac2,sb,bt] = t.c, W = 1080, H = 1350;
  cv.width = Math.round(W*sc); cv.height = Math.round(H*sc); c.save(); c.scale(sc,sc);
  const bg = c.createLinearGradient(0,0,0,H); bg.addColorStop(0,b1); bg.addColorStop(0.45,b2); bg.addColorStop(1,b3);
  c.fillStyle = bg; c.fillRect(0,0,W,H);
  [[110,115],[970,115]].forEach(([tx,ty]) => {
    c.fillStyle = "#1e293b"; c.fillRect(tx-8,ty,16,370); c.fillStyle = "#fff"; rr(c,tx-44,ty-22,88,34,8); c.fill();
    const lg = c.createLinearGradient(tx,ty,W/2,640); lg.addColorStop(0,"rgba(255,255,255,0.34)"); lg.addColorStop(1,"rgba(255,255,255,0)");
    c.fillStyle = lg; c.beginPath(); c.moveTo(tx-34,ty+10); c.lineTo(tx+34,ty+10); c.lineTo(W/2+260,650); c.lineTo(W/2-260,650); c.closePath(); c.fill();
  });
  c.fillStyle = "rgba(2,6,23,0.7)"; c.beginPath(); c.ellipse(W/2,575,650,140,0,3.14,0); c.fill();
  const fg = c.createLinearGradient(0,515,0,H); fg.addColorStop(0,"#16a34a"); fg.addColorStop(0.35,"#14532d"); fg.addColorStop(1,"#052e16");
  c.fillStyle = fg; c.beginPath(); c.ellipse(W/2,760,680,255,0,0,6.28); c.fill(); c.fillRect(0,720,W,H-720);
  c.fillStyle = "#d6b37c"; c.beginPath(); c.moveTo(W/2-52,535); c.lineTo(W/2+52,535); c.lineTo(W/2+110,740); c.lineTo(W/2-110,740); c.closePath(); c.fill();
  c.fillStyle = t.fx === "s" ? "#fff" : ac;
  for (let i=0; i<28; i++) { c.globalAlpha = 0.25+(i%4)*0.18; c.beginPath(); c.arc((i*173)%980+50,(i*119)%450+40,3+(i%5),0,6.28); c.fill(); }
  c.globalAlpha = 1; c.strokeStyle = ac; c.lineWidth = 10; rr(c,24,24,W-48,H-48,38); c.stroke();
  const rb = c.createLinearGradient(220,58,860,114); rb.addColorStop(0,ac2); rb.addColorStop(0.5,"#fef08a"); rb.addColorStop(1,ac);
  c.fillStyle = rb; rr(c,220,58,640,54,27); c.fill();
  c.fillStyle = "#111827"; c.font = "900 26px sans-serif"; c.textAlign = "center";
  c.fillText((f.org||"ROYAL CRICKET BEDAULI").toUpperCase().slice(0,32),W/2,94);
  const ws = (f.title||"CRICKET LEAGUE").toUpperCase().split(" "); let l1 = "", l2 = "";
  for (const w of ws) { if ((l1+" "+w).trim().length<=17) l1=(l1+" "+w).trim(); else l2=(l2+" "+w).trim(); }
  c.font = "900 66px sans-serif"; c.shadowColor = "rgba(0,0,0,0.8)"; c.shadowBlur = 14;
  c.fillStyle = "#fff"; c.fillText(l1,W/2,l2?190:222);
  if (l2) { c.fillStyle = ac; c.fillText(l2.slice(0,22),W/2,262); } c.shadowBlur = 0;
  c.fillStyle = "rgba(0,0,0,0.5)"; rr(c,180,284,720,44,22); c.fill();
  c.fillStyle = sb; c.font = "800 25px sans-serif"; c.fillText((f.sub||"SEASON 1").slice(0,44),W/2,315);
  stumps(c,W/2-210,468); bat(c,W/2-40,462,-0.55); bat(c,W/2+40,462,0.55);
  if (logo) { c.save(); c.beginPath(); c.arc(W/2,456,66,0,6.28); c.fillStyle="rgba(0,0,0,0.5)"; c.fill(); c.lineWidth=5; c.strokeStyle=ac; c.stroke(); c.clip(); c.drawImage(logo,W/2-66,390,132,132); c.restore(); }
  else trophy(c,W/2,462,ac,ac2);
  ball(c,W/2+215,488,48);
  const bx = (x: number, lb: string, v: string) => {
    c.fillStyle = "rgba(0,0,0,0.68)"; rr(c,x,585,448,154,24); c.fill(); c.strokeStyle = ac; c.lineWidth = 4; c.stroke();
    c.fillStyle = rb; rr(c,x+84,568,280,36,18); c.fill();
    c.fillStyle = "#111827"; c.font = "900 22px sans-serif"; c.fillText(lb,x+224,594);
    c.fillStyle = "#fff"; c.font = "900 52px sans-serif"; c.fillText(v.slice(0,13),x+224,690);
  };
  bx(74,"1ST PRIZE",f.p1||"Rs. 51,000"); bx(558,"2ND PRIZE",f.p2||"Rs. 21,000");
  [["ENTRY FEE",f.fee],["DATES",f.dates],["OVERS / BALL",f.overs],["VENUE",f.venue]].forEach((it,i) => {
    const x = i%2===0?74:558, y = 768+Math.floor(i/2)*138;
    c.fillStyle = "rgba(0,0,0,0.64)"; rr(c,x,y,448,116,20); c.fill(); c.strokeStyle = "rgba(255,255,255,0.28)"; c.lineWidth = 2; c.stroke();
    c.fillStyle = ac; c.font = "900 21px sans-serif"; c.fillText(it[0],x+224,y+42);
    c.fillStyle = "#fff"; c.font = "800 27px sans-serif"; c.fillText((it[1]||"-").slice(0,24),x+224,y+88);
  });
  c.fillStyle = bt; rr(c,250,1070,580,76,38); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#fff"; c.font = "900 32px sans-serif"; c.fillText("REGISTER NOW ->",W/2,1119);
  c.fillStyle = sb; c.font = "800 28px sans-serif"; c.fillText("CONTACT: "+(f.phone||"98XXXXXXXX").slice(0,24),W/2,1212);
  c.restore();
}

function Thumb({ t, f, logo }: { t: Tpl; f: F; logo: HTMLImageElement | null }) {
  const r = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => { if (r.current) drawPoster(r.current, t, f, logo, 0.34); }, [t, f, logo]);
  return <canvas ref={r} className="block w-full aspect-[4/5] rounded-xl" />;
}
const CSS = "html body #rcb-admin-shell #rcb-pm [data-pc='1'] :is(h1,h2,h3,p,li,span,div){color:#102448!important;-webkit-text-fill-color:#102448!important;}" +
  "html body #rcb-admin-shell #rcb-pm [data-pt='1']{color:#14877c!important;-webkit-text-fill-color:#14877c!important;}" +
  "html body #rcb-admin-shell #rcb-pm [data-pm='1']{color:#64748b!important;-webkit-text-fill-color:#64748b!important;}" +
  "html body #rcb-admin-shell #rcb-pm [data-pd='1'],html body #rcb-admin-shell #rcb-pm [data-pd='1'] *{color:#fff!important;-webkit-text-fill-color:#fff!important;}";

export default function AdminPosterMakerPage() {
const [tpl,setTpl]=useState(TPLS[0]),[favs,setFavs]=useState(["xmas","ny","royal"]),[tab,setTab]=useState<"all"|"fav">("all"),[logo,setLogo]=useState<HTMLImageElement|null>(null);
const [f,setF]=useState<F>({title:"SUNDAY PREMIER LEAGUE",sub:"Season 1",p1:"Rs. 51,000",p2:"Rs. 21,000",fee:"Rs. 2,500",dates:"15-20 Jan 2026",overs:"10 Overs",venue:"Bedauli Ground",phone:"98XXXXXXXX",org:"Royal Cricket Bedauli"});
const cv=useRef<HTMLCanvasElement>(null),ed=useRef<HTMLDivElement>(null),rw=useRef<HTMLDivElement>(null);
useEffect(()=>{try{const s=localStorage.getItem("rcb_fav_p");if(s)setFavs(JSON.parse(s));}catch{}},[]);
useEffect(()=>{if(cv.current)drawPoster(cv.current,tpl,f,logo,1);},[tpl,f,logo]);
const fv=(id:string)=>setFavs(p=>{const n=p.includes(id)?p.filter(x=>x!==id):[...p,id];try{localStorage.setItem("rcb_fav_p",JSON.stringify(n));}catch{}return n;});
const list=tab==="fav"?TPLS.filter(x=>favs.includes(x.id)):TPLS,go=(x:number)=>rw.current?.scrollBy(x,0);
const dl=()=>{if(!cv.current)return;const a=document.createElement("a");a.download="poster.png";a.href=cv.current.toDataURL();a.click();};
const lg=(e:React.ChangeEvent<HTMLInputElement>)=>{const fl=e.target.files?.[0];if(!fl)return;const i=new Image();i.onload=()=>setLogo(i);i.src=URL.createObjectURL(fl);};
const sh=()=>cv.current?.toBlob(async b=>{const n=navigator as {share?:(d:object)=>Promise<void>};if(b&&n.share){try{await n.share({title:f.title,files:[new File([b],"p.png",{type:"image/png"})]});return;}catch{}}dl();});
const ab="h-9 w-9 shrink-0 rounded-full border font-black",bn="flex-1 rounded-xl py-3 text-sm font-black ",cd="rounded-2xl bg-white p-5 shadow-sm";
return (
<div id="rcb-pm" className="mx-auto max-w-5xl space-y-5 p-4 pb-24">
<style dangerouslySetInnerHTML={{__html:CSS}}/>
<div data-pd="1" className="rounded-2xl bg-[#d62828] p-7 text-center"><h1 className="text-2xl font-black">Cricket tournament poster maker</h1><p className="mt-1 text-sm">Create professional cricket banners for free</p></div>
<div data-pc="1" className={cd}>
<h2 className="text-center text-lg font-black">Browse our premium banner styles and pick your favourite</h2>
<div className="mt-3 flex justify-center gap-2">{(["all","fav"] as const).map(k=><button key={k} onClick={()=>setTab(k)} data-pd={tab===k?"1":undefined} className={"rounded-full px-4 py-1.5 text-xs font-black "+(tab===k?(k==="all"?"bg-[#14877c]":"bg-[#d62828]"):"bg-slate-100")}>{k==="all"?"All ("+TPLS.length+")":"Favourites ❤️ ("+favs.length+")"}</button>)}</div>
<div className="mt-4 flex items-center"><button onClick={()=>go(-220)} className={ab}>‹</button><div ref={rw} className="mx-2 flex flex-1 gap-3 overflow-x-auto p-1">{list.map(it=>{const s=tpl.id===it.id;return <div key={it.id} onClick={()=>setTpl(it)} className="w-44 shrink-0 cursor-pointer text-center"><div className={"relative overflow-hidden rounded-xl p-1 "+(s?"ring-4 ring-[#14877c]":"border")}><Thumb t={it} f={f} logo={logo}/>
<span data-pd="1" className="absolute left-2 top-2 rounded-full bg-[#e11d48] px-2 text-[10px] font-black">{it.tag}</span><button onClick={e=>{e.stopPropagation();fv(it.id);}} className="absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 text-sm">{favs.includes(it.id)?"❤️":"🤍"}</button></div><div data-pt={s?"1":undefined} className="mt-2 text-sm font-black">{it.name}</div></div>;})}</div><button onClick={()=>go(220)} className={ab}>›</button></div>
<div className="mt-5 text-center"><button data-pd="1" onClick={()=>ed.current?.scrollIntoView()} className="rounded-full bg-[#14877c] px-8 py-2.5 text-sm font-black">Create Poster →</button><p data-pm="1" className="mt-2 text-xs">No sign-up. No design skills needed.</p></div>
</div>
<div ref={ed} data-pc="1" className={"grid gap-5 lg:grid-cols-2 "+cd}>
<div className="space-y-2"><h2 className="text-lg font-black">Customize Details</h2><div className="grid gap-2 sm:grid-cols-2">{FIELDS.map(([k,lb])=><label key={k} className="block"><span className="text-xs font-bold">{lb}</span><input value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})} className="mt-1 w-full rounded-lg border bg-white p-2 text-sm text-slate-900"/></label>)}</div><label className="block"><span className="text-xs font-bold">Logo</span><input type="file" accept="image/*" onChange={lg} className="mt-1 block w-full text-xs"/></label></div>
<div className="flex flex-col items-center"><canvas ref={cv} className="w-full max-w-sm rounded-2xl border"/><div className="mt-3 flex w-full max-w-sm gap-3"><button data-pd="1" onClick={dl} className={bn+"bg-[#14877c]"}>Download PNG</button><button data-pd="1" onClick={sh} className={bn+"bg-[#102448]"}>Share</button></div></div>
</div>
</div>
);
}
