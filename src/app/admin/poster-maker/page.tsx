"use client";
import React, { useEffect, useRef, useState } from "react";
type Tpl = { id: string; name: string; tag: string; c: [string,string,string,string,string,string] };
type F = { org: string; loc: string; h1: string; h2: string; tag: string; tA: string; tB: string; date: string; day: string; time: string; venue: string; prize: string; pSub: string; aw1: string; aw2: string; slg: string };
type Imgs = { lg: HTMLImageElement|null; pL: HTMLImageElement|null; pR: HTMLImageElement|null };
const TPLS: Tpl[] = [
  { id:"royal", name:"Royal Match Banner", tag:"POPULAR", c:["#07452b","#093a8c","#081c4f","#facc15","#d91616","#22c55e"] },
  { id:"night", name:"Night Floodlight", tag:"NEW", c:["#022c22","#0f766e","#042f2e","#fde047","#ea580c","#16a34a"] },
  { id:"ny", name:"Purple Clash", tag:"NEW", c:["#1e1b4b","#4c1d95","#0f172a","#fbbf24","#e11d48","#16a34a"] },
  { id:"xmas", name:"Festival Cup", tag:"HOT", c:["#7f1d1d","#064e3b","#14532d","#facc15","#dc2626","#22c55e"] },
  { id:"box", name:"Crimson Premier", tag:"PRO", c:["#450a0a","#991b1b","#1e1b4b","#facc15","#0d9488","#16a34a"] },
  { id:"desi", name:"Saffron Cup", tag:"NEW", c:["#431407","#9a3412","#1c1917","#fde047","#b91c1c","#15803d"] },
];
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+w-r,y); c.quadraticCurveTo(x+w,y,x+w,y+r);
  c.lineTo(x+w,y+h-r); c.quadraticCurveTo(x+w,y+h,x+w-r,y+h); c.lineTo(x+r,y+h);
  c.quadraticCurveTo(x,y+h,x,y+h-r); c.lineTo(x,y+r); c.quadraticCurveTo(x,y,x+r,y); c.closePath();
};
const FIELDS: [keyof F,string][] = [
  ["org","Club / Organizer"],["loc","Location"],["h1","Title Line 1"],["h2","Title Line 2"],
  ["tag","Tagline"],["tA","Team A"],["tB","Team B"],["date","Match Date"],
  ["day","Day"],["time","Time"],["venue","Venue"],["prize","Winner Prize"],
  ["pSub","Prize Note"],["aw1","Award 1"],["aw2","Award 2"],["slg","Bottom Slogan"],
];
const star = (c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
  c.save(); c.fillStyle = col; c.beginPath();
  for (let i=0;i<10;i++) { const a=i*Math.PI/5-1.57, d=i%2?r*0.44:r; c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d); }
  c.closePath(); c.fill(); c.restore();
};
const pin = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  c.save(); c.fillStyle = "#ef4444"; c.strokeStyle = "#fff"; c.lineWidth = 2.5;
  c.beginPath(); c.arc(x,y-s*0.3,s*0.55,2.6,6.8); c.lineTo(x,y+s*0.8); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(x,y-s*0.3,s*0.2,0,6.28); c.fill(); c.restore();
};
const laurel = (c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, d: number, col: string) => {
  c.save(); c.fillStyle = col; c.strokeStyle = "#78350f"; c.lineWidth = 1.5;
  for (let i=0;i<7;i++) {
    const t=i/6, an=0.5+t*1.85, px=cx+d*Math.sin(an)*rx, py=cy+Math.cos(an)*ry;
    c.save(); c.translate(px,py); c.rotate(d*(0.8-t*1.5)); c.beginPath(); c.ellipse(0,0,18,7,0,0,6.28); c.fill(); c.stroke(); c.restore();
  }
  c.restore();
};
const trophy = (c: CanvasRenderingContext2D, x: number, y: number) => {
  c.save(); const rg = c.createRadialGradient(x,y,15,x,y,165);
  rg.addColorStop(0,"rgba(254,240,138,0.92)"); rg.addColorStop(1,"rgba(254,240,138,0)");
  c.fillStyle = rg; c.beginPath(); c.arc(x,y,165,0,6.28); c.fill();
  laurel(c,x,y+12,125,95,-1,"#facc15"); laurel(c,x,y+12,125,95,1,"#facc15");
  const g = c.createLinearGradient(x-75,y-90,x+75,y+90);
  g.addColorStop(0,"#fef9c3"); g.addColorStop(0.38,"#facc15"); g.addColorStop(0.72,"#ca8a04"); g.addColorStop(1,"#fef08a");
  c.strokeStyle = "#f59e0b"; c.lineWidth = 12;
  c.beginPath(); c.arc(x-68,y-22,36,1.4,4.8); c.stroke(); c.beginPath(); c.arc(x+68,y-22,36,-1.6,1.7); c.stroke();
  c.fillStyle = g; c.strokeStyle = "#78350f"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x-70,y-74); c.lineTo(x+70,y-74); c.quadraticCurveTo(x+62,y+24,x,y+38); c.quadraticCurveTo(x-62,y+24,x-70,y-74); c.fill(); c.stroke();
  c.fillRect(x-16,y+36,32,38); rr(c,x-54,y+70,108,24,8); c.fill(); c.stroke(); c.restore();
};
const drawPlayer = (c: CanvasRenderingContext2D, img: HTMLImageElement|null, x: number, y: number, side: -1|1) => {
  c.save();
  if (img) { const r=Math.min(340/img.width,410/img.height), w=img.width*r, h=img.height*r; c.shadowColor="rgba(0,0,0,0.55)"; c.shadowBlur=18; c.drawImage(img,x-w/2,y+200-h,w,h); c.restore(); return; }
  c.translate(x,y); c.fillStyle = side<0?"#1d4ed8":"#15803d";
  c.beginPath(); c.moveTo(-115,205); c.quadraticCurveTo(-105,65,-52,42); c.lineTo(52,42); c.quadraticCurveTo(108,65,118,205); c.closePath(); c.fill();
  c.fillStyle = "#f1c29b"; c.beginPath(); c.arc(0,-15,46,0,6.28); c.fill(); c.fillStyle="#111827"; c.beginPath(); c.arc(0,-2,43,0.2,2.94); c.fill();
  if (side<0) { c.fillStyle="#1e40af"; c.beginPath(); c.arc(0,-24,49,3.14,6.28); c.fill(); rr(c,-48,-28,98,14,6); c.fill(); c.save(); c.translate(-35,-75); c.rotate(-0.62); c.fillStyle="#fde68a"; rr(c,-18,-100,36,155,8); c.fill(); c.fillStyle="#1e293b"; rr(c,-6,52,12,48,4); c.fill(); c.restore(); c.fillStyle="#fff"; c.beginPath(); c.arc(-78,-42,24,0,6.28); c.arc(-32,-56,22,0,6.28); c.fill(); }
  else { c.fillStyle="#111827"; c.beginPath(); c.arc(0,-34,47,3.1,6.28); c.fill(); c.strokeStyle="#f1c29b"; c.lineWidth=34; c.lineCap="round"; c.beginPath(); c.moveTo(74,92); c.lineTo(118,18); c.lineTo(102,-52); c.stroke(); c.fillStyle="#f1c29b"; c.beginPath(); c.arc(102,-64,24,0,6.28); c.fill(); }
  c.restore();
};
function drawPoster(cv:HTMLCanvasElement,t:Tpl,f:F,im:Imgs,sc=1){
const c=cv.getContext("2d");if(!c)return;
const[s1,s2,nv,gd,rd,gr]=t.c,W="#fff",U=(s:string)=>s.toUpperCase();
cv.width=1500*sc;cv.height=1000*sc;c.save();c.scale(sc,sc);
const bx=(x:number,y:number,w:number,h:number,r:number,fl:string,st="")=>{
rr(c,x,y,w,h,r);c.fillStyle=fl;c.fill();
if(st){c.strokeStyle=st;c.lineWidth=6;c.stroke();}};
const tx=(s:string,x:number,y:number,n:number,fl:string,st="",al:CanvasTextAlign="center")=>{
c.textAlign=al;c.font="italic 900 "+n+"px sans-serif";
if(st){c.lineWidth=11;c.strokeStyle=st;c.strokeText(s,x,y);}
c.fillStyle=fl;c.fillText(s,x,y);};
const L=(s:string,x:number,y:number,n:number,fl:string)=>tx(s,x,y,n,fl,"","left");
const g=c.createLinearGradient(0,0,1500,640);
g.addColorStop(0,s1);g.addColorStop(.5,s2);g.addColorStop(1,nv);
c.fillStyle=g;c.fillRect(0,0,1500,640);
[55,1445].forEach(x=>{c.fillStyle="rgba(255,255,255,.2)";c.beginPath();
c.moveTo(x-30,220);c.lineTo(x+30,220);c.lineTo(980,640);c.lineTo(520,640);c.fill();
bx(x-40,200,80,40,8,W);});
c.fillStyle="rgba(7,15,38,.68)";c.beginPath();c.ellipse(750,640,860,210,0,3.14,0);c.fill();
c.fillStyle=gr;c.fillRect(0,640,1500,120);c.fillStyle="#14532d";c.fillRect(0,760,1500,240);
c.save();c.translate(148,120);
[-.55,.55].forEach(a=>{c.save();c.rotate(a);bx(-10,-110,20,175,6,"#fef3c7");c.restore();});
bx(-64,-54,128,120,24,nv,gd);
if(im.lg)c.drawImage(im.lg,-56,-46,112,104);
else{tx("ROYAL",0,-20,20,W);tx("CRICKET",0,4,20,W);tx("BEDAULI",0,28,20,gd);}
star(c,0,-74,16,gd);c.restore();
bx(325,18,850,104,22,nv,gd);tx(U(f.org),750,88,52,W);
bx(620,106,260,44,10,"#15803d");tx("Presents",750,139,30,W);
pin(c,1238,66,28);const lp=f.loc.split(",");
L(lp[0]+(lp[1]?",":""),1274,56,26,W);L(lp.slice(1).join(",").trim(),1274,90,26,W);
tx(U(f.h1),750,248,108,W,nv);bx(368,262,764,122,22,rd,gd);
tx(U(f.h2),750,356,90,gd,"#450a0a");tx(f.tag,750,430,42,W);
drawPlayer(c,im.pL,210,415,-1);drawPlayer(c,im.pR,1270,405,1);trophy(c,750,535);
bx(60,568,505,90,18,"#0b3fa8",gd);tx(U(f.tA),312,634,54,W);
bx(935,568,505,90,18,"#0b3fa8",gd);tx(U(f.tB),1188,634,54,W);
bx(682,560,136,106,24,rd,gd);tx("VS",750,644,84,gd,"#7f1d1d");
const vp=f.venue.split(",");
bx(28,690,382,128,22,nv,gd);L("Match Date",52,730,26,gd);L(f.date,52,768,32,W);L(f.day,52,800,22,W);
bx(426,690,296,128,22,nv,gd);L("Time",450,730,26,gd);L(f.time,450,768,32,W);L("On Time",450,800,22,W);
bx(738,690,376,128,22,nv,gd);L("Venue",762,730,26,gd);L(vp[0],762,768,30,W);L((vp[1]||"Bedauli").trim(),762,800,22,W);
laurel(c,1305,728,145,115,-1,gd);laurel(c,1305,728,145,115,1,gd);
bx(1192,616,226,224,112,"#fef08a","#ca8a04");bx(1205,606,200,48,14,rd);bx(1195,772,220,48,14,rd);
tx("WINNER",1305,642,32,W);tx(f.prize,1305,736,54,"#dc2626");tx(f.pSub,1305,805,28,gd);
star(c,46,866,14,gd);star(c,46,908,14,gd);L(f.aw1,74,877,28,W);L(f.aw2,74,919,28,W);
bx(445,846,610,122,46,gd);tx("Organized by :",750,888,32,nv);tx(f.org,750,944,44,nv);
bx(1185,856,286,112,26,nv);tx(f.slg.slice(0,14),1328,904,26,W);tx(f.slg.slice(14),1328,944,26,W);
c.fillStyle="#020617";for(let i=0;i<38;i++){c.beginPath();c.arc(i*41+12,978,18,0,6.28);c.fill();}
c.restore();}
const S="#rcb-pm [data-pc] *{color:#102448!important;-webkit-text-fill-color:#102448!important}"+
"#rcb-pm [data-pd],#rcb-pm [data-pd] *{color:#fff!important;-webkit-text-fill-color:#fff!important}";
export default function AdminPosterMakerPage(){
const[tpl,setTpl]=useState(TPLS[0]),[favs,setFavs]=useState(["royal","night","ny"]);
const[tab,setTab]=useState<"all"|"fav">("all"),[im,setIm]=useState<Imgs>({lg:null,pL:null,pR:null});
const[f,setF]=useState<F>({org:"Royal Cricket Bedauli",loc:"Bedauli, Kapilvastu, Nepal",
h1:"CRICKET",h2:"TOURNAMENT",tag:"Play Bold... Win Big...",tA:"TEAM A",tB:"TEAM B",
date:"25 Jan 2027",day:"(Monday)",time:"2:00 PM",venue:"Royal Cricket Ground, Bedauli",
prize:"₹51,000",pSub:"+ Trophy",aw1:"Best Player Award",aw2:"Man of the Match",
slg:"Cricket for Our Community"});
const cv=useRef<HTMLCanvasElement>(null);
useEffect(()=>{if(cv.current)drawPoster(cv.current,tpl,f,im,1);},[tpl,f,im]);
const fv=(id:string)=>setFavs(p=>p.includes(id)?p.filter(x=>x!==id):[...p,id]);
const up=(k:keyof Imgs)=>(e:React.ChangeEvent<HTMLInputElement>)=>{
const fl=e.target.files?.[0];if(!fl)return;const i=new Image();
i.onload=()=>setIm(p=>({...p,[k]:i}));i.src=URL.createObjectURL(fl);};
const dl=()=>{if(!cv.current)return;const a=document.createElement("a");
a.download="poster.png";a.href=cv.current.toDataURL();a.click();};
const sh=()=>cv.current?.toBlob(async b=>{const n=navigator as {share?:(d:object)=>Promise<void>};
if(b&&n.share){try{await n.share({title:f.org,files:[new File([b],"p.png",{type:"image/png"})]});return;}catch{}}dl();});
const ls=tab==="fav"?TPLS.filter(x=>favs.includes(x.id)):TPLS;
const C="rounded-2xl bg-white p-4 shadow ",B="flex-1 rounded-xl py-2.5 text-sm font-black ";
return(<div id="rcb-pm" className="mx-auto max-w-5xl space-y-4 p-4 pb-24">
<style dangerouslySetInnerHTML={{__html:S}}/>
<div data-pd="1" className="rounded-2xl bg-[#d62828] p-5 text-center">
<h1 className="text-xl font-black">Cricket tournament poster maker</h1></div>
<div data-pc="1" className={C}>
<h2 className="text-center font-black">Browse our premium banner styles and pick your favourite</h2>
<div className="mt-2 flex justify-center gap-2">{(["all","fav"] as const).map(k=>(
<button key={k} onClick={()=>setTab(k)} data-pd={tab===k?"1":undefined}
className={"rounded-full px-4 py-1 text-xs font-black "+(tab===k?"bg-[#14877c]":"bg-slate-100")}>
{k==="all"?"All":"Favourites ❤️ ("+favs.length+")"}</button>))}</div>
<div className="mt-3 flex gap-3 overflow-x-auto pb-2">{ls.map(it=>(
<div key={it.id} onClick={()=>setTpl(it)} className="w-56 shrink-0 cursor-pointer text-center">
<div className={"relative rounded-xl p-1 "+(tpl.id===it.id?"ring-4 ring-[#14877c]":"border")}>
<canvas ref={e=>{if(e)drawPoster(e,it,f,im,.22);}} className="w-full aspect-[3/2] rounded-lg"/>
<button onClick={e=>{e.stopPropagation();fv(it.id);}}
className="absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 text-sm">
{favs.includes(it.id)?"❤️":"🤍"}</button></div>
<div className="mt-1 text-xs font-black">{it.name}</div></div>))}</div></div>
<div data-pc="1" className={C+"space-y-4"}>
<canvas ref={cv} className="mx-auto w-full max-w-2xl rounded-xl border"/>
<div className="mx-auto flex max-w-md gap-3">
<button data-pd="1" onClick={dl} className={B+"bg-[#14877c]"}>Download PNG</button>
<button data-pd="1" onClick={sh} className={B+"bg-[#102448]"}>Share</button></div>
<div className="grid gap-2 sm:grid-cols-3">
{([["lg","Logo"],["pL","Left Player"],["pR","Right Player"]] as [keyof Imgs,string][]).map(([k,t])=>(
<label key={k} className="block rounded-lg border p-2 text-xs font-black">{t}
<input type="file" accept="image/*" onChange={up(k)} className="mt-1 block w-full"/></label>))}</div>
<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{FIELDS.map(([k,t])=>(
<label key={k} className="block text-xs font-bold">{t}
<input value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}
className="mt-1 w-full rounded-lg border p-1.5 text-sm"/></label>))}</div>
</div></div>);}
