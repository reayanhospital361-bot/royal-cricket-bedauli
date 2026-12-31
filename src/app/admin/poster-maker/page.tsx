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
cv.width=Math.round(1500*sc);cv.height=Math.round(1000*sc);c.save();c.scale(sc,sc);
const tx=(s:string,x:number,y:number,n:number,fl:string,st="",lw=11,al:CanvasTextAlign="center")=>{
c.textAlign=al;c.font="italic 900 "+n+"px sans-serif";
if(st){c.lineWidth=lw;c.strokeStyle=st;c.strokeText(s,x,y);}c.fillStyle=fl;c.fillText(s,x,y);};
const pl=(p:number[],fl:string|CanvasGradient,st="",lw=6)=>{c.beginPath();c.moveTo(p[0],p[1]);
for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=fl;c.fill();
if(st){c.strokeStyle=st;c.lineWidth=lw;c.stroke();}};
const bg=c.createLinearGradient(0,0,1500,660);bg.addColorStop(0,s1);bg.addColorStop(.5,s2);
bg.addColorStop(1,nv);c.fillStyle=bg;c.fillRect(0,0,1500,650);
[[55,235],[1445,235]].forEach(([x,y])=>{
const lg=c.createLinearGradient(x,y,750,620);lg.addColorStop(0,"rgba(255,255,255,.42)");
lg.addColorStop(1,"rgba(255,255,255,0)");pl([x-40,y,x+40,y,1010,640,490,640],lg);
c.fillStyle=W;rr(c,x-46,y-24,92,46,8);c.fill();});
c.fillStyle="rgba(7,15,38,.7)";c.beginPath();c.ellipse(750,645,860,215,0,3.14,0);c.fill();
c.strokeStyle="rgba(255,255,255,.22)";c.lineWidth=3;
[175,140,105].forEach(r=>{c.beginPath();c.ellipse(750,645,840,r,0,3.14,0);c.stroke();});
const fg=c.createLinearGradient(0,640,0,1000);fg.addColorStop(0,gr);fg.addColorStop(.45,"#15803d");
fg.addColorStop(1,"#052e16");c.fillStyle=fg;c.fillRect(0,640,1500,360);
c.save();c.translate(148,120);
[-.55,.55].forEach(a=>{c.save();c.rotate(a);c.fillStyle="#fef3c7";rr(c,-11,-118,22,190,6);c.fill();c.restore();});
c.fillStyle=nv;c.strokeStyle=gd;c.lineWidth=7;c.beginPath();c.moveTo(-66,-56);c.lineTo(66,-56);
c.lineTo(66,18);c.quadraticCurveTo(0,82,0,82);c.quadraticCurveTo(-66,18,-66,18);c.closePath();c.fill();c.stroke();
if(im.lg){c.save();c.clip();c.drawImage(im.lg,-66,-56,132,138);c.restore();}
else{tx("ROYAL",0,-22,21,W,"",0);tx("CRICKET",0,2,21,W,"",0);tx("BEDAULI",0,26,21,gd,"",0);
star(c,-22,46,7,gd);star(c,0,52,11,gd);star(c,22,46,7,gd);}
pl([-36,-62,-42,-92,-16,-74,0,-102,16,-74,42,-92,36,-62],gd);c.restore();
pl([338,48,286,62,312,102,292,152,352,134],nv,gd);
pl([1162,48,1214,62,1188,102,1208,152,1148,134],nv,gd);
c.fillStyle=nv;c.strokeStyle=gd;c.lineWidth=6;c.beginPath();c.moveTo(330,36);
c.quadraticCurveTo(750,-4,1170,36);c.lineTo(1154,132);c.quadraticCurveTo(750,96,346,132);
c.closePath();c.fill();c.stroke();
tx(U(f.org||"ROYAL CRICKET BEDAULI").slice(0,26),750,90,54,W,"",0);
c.fillStyle="#15803d";rr(c,620,104,260,44,10);c.fill();tx("Presents",750,136,30,W,"",0);
pin(c,1242,66,30);const lp=(f.loc||"Bedauli, Kapilvastu, Nepal").split(",");
tx((lp[0]||"").trim()+(lp[1]?",":""),1278,56,28,W,"",0,"left");
tx(lp.slice(1).join(",").trim().slice(0,22),1278,92,28,W,"",0,"left");
c.strokeStyle=gd;c.lineWidth=5;c.beginPath();c.moveTo(1276,120);c.quadraticCurveTo(1375,92,1462,102);c.stroke();
tx(U(f.h1||"CRICKET").slice(0,14),750,248,112,W,nv,15);
c.fillStyle=rd;c.strokeStyle=gd;c.lineWidth=7;c.beginPath();c.moveTo(372,268);
c.quadraticCurveTo(750,238,1128,268);c.lineTo(1140,398);c.quadraticCurveTo(750,368,360,398);
c.closePath();c.fill();c.stroke();
tx(U(f.h2||"TOURNAMENT").slice(0,15),750,356,94,gd,"#450a0a",13);
tx((f.tag||"Play Bold... Win Big...").slice(0,30),750,428,44,W,nv,6);
c.strokeStyle=gd;c.lineWidth=5;c.beginPath();c.moveTo(430,420);c.lineTo(540,404);
c.moveTo(1070,420);c.lineTo(960,404);c.stroke();
drawPlayer(c,im.pL,210,415,-1);drawPlayer(c,im.pR,1270,405,1);trophy(c,750,535);
pl([55,568,545,568,575,658,85,658],"#0b3fa8",gd);tx(U(f.tA||"TEAM A").slice(0,14),315,634,56,W,"",0);
pl([955,568,1445,568,1415,658,925,658],"#0b3fa8",gd);tx(U(f.tB||"TEAM B").slice(0,14),1185,634,56,W,"",0);
const vs:number[]=[];for(let i=0;i<16;i++){const a=i*.3927,d=i%2?56:104;vs.push(750+Math.cos(a)*d,615+Math.sin(a)*d);}
pl(vs,rd);tx("VS",750,648,92,gd,"#7f1d1d",12);
const cd=(x:number,w:number,tl:string,l1:string,l2:string,ic:number)=>{
rr(c,x,690,w,128,22);c.fillStyle=nv;c.fill();c.strokeStyle=gd;c.lineWidth=5;c.stroke();
if(ic===0){c.fillStyle=W;rr(c,x+20,718,62,64,9);c.fill();c.fillStyle=rd;rr(c,x+20,718,62,18,6);c.fill();
c.fillStyle=nv;for(let i=0;i<6;i++)c.fillRect(x+28+(i%3)*17,744+Math.floor(i/3)*16,11,10);}
else if(ic===1){c.strokeStyle=W;c.lineWidth=6;c.beginPath();c.arc(x+52,752,30,0,6.28);c.stroke();
c.beginPath();c.moveTo(x+52,732);c.lineTo(x+52,752);c.lineTo(x+67,762);c.stroke();}
else pin(c,x+52,756,34);
tx(tl,x+98,730,27,gd,"",0,"left");tx(l1.slice(0,18),x+98,768,31,W,"",0,"left");
tx(l2.slice(0,22),x+98,800,23,W,"",0,"left");};
cd(28,382,"Match Date",f.date||"25 Jan 2027",f.day||"(Monday)",0);
cd(426,296,"Time",f.time||"2:00 PM","",1);
const vp=(f.venue||"Royal Cricket Ground, Bedauli").split(",");
cd(738,376,"Venue",(vp[0]||"").trim(),vp.slice(1).join(",").trim()||"Bedauli",2);
laurel(c,1305,728,150,120,-1,gd);laurel(c,1305,728,150,120,1,gd);
c.fillStyle="#fef08a";c.strokeStyle="#ca8a04";c.lineWidth=8;
c.beginPath();c.arc(1305,728,116,0,6.28);c.fill();c.stroke();
c.fillStyle=rd;rr(c,1202,604,206,52,16);c.fill();
pl([1165,786,1205,772,1205,826,1152,836,1176,808],rd);
pl([1445,786,1405,772,1405,826,1458,836,1434,808],rd);
c.fillStyle=rd;rr(c,1194,768,222,54,14);c.fill();
tx("WINNER",1305,642,34,W,"",0);tx((f.prize||"₹51,000").slice(0,10),1305,738,56,"#dc2626",W,9);
tx((f.pSub||"+ Trophy").slice(0,14),1305,806,30,gd,"",0);
star(c,46,868,14,gd);star(c,46,910,14,gd);
tx((f.aw1||"Best Player Award").slice(0,22),74,879,29,W,"",0,"left");
tx((f.aw2||"Man of the Match").slice(0,22),74,921,29,W,"",0,"left");
c.fillStyle=gd;rr(c,455,846,590,122,42);c.fill();
for(let i=0;i<5;i++)c.fillRect(432+i*5,860+i*18,636-i*10,11);
tx("Organized by :",750,888,33,nv,"",0);tx((f.org||"Royal Cricket Bedauli").slice(0,24),750,944,46,nv,"",0);
c.save();c.translate(1330,912);c.rotate(-.04);c.fillStyle=nv;rr(c,-144,-56,288,112,26);c.fill();
const sp=(f.slg||"Cricket for Our Community").split(" ");
tx(sp.slice(0,2).join(" "),0,-8,30,W,"",0);tx(sp.slice(2).join(" ").slice(0,18),0,30,30,W,"",0);
c.strokeStyle=gd;c.lineWidth=4;c.beginPath();c.moveTo(-75,45);c.quadraticCurveTo(0,34,75,40);c.stroke();c.restore();
c.fillStyle="#020617";
for(let i=0;i<42;i++){const x=i*37+10;c.beginPath();c.arc(x,976+(i%3)*4,15,0,6.28);c.fill();c.fillRect(x-10,980,20,25);}
[[390,940],[1120,905]].forEach(([x,y])=>{c.fillRect(x,y,5,95);pl([x+5,y,x+64,y+12,x+56,y+46,x+5,y+38],"#020617");});
c.restore();}
const S="html body #rcb-pm [data-pc] *{color:#102448!important;-webkit-text-fill-color:#102448!important}html body #rcb-admin-shell #rcb-pm input,html body #rcb-pm input{background:#fff!important;background-color:#fff!important;border:1.5px solid #cbd5e1!important;color:#0f172a!important;-webkit-text-fill-color:#0f172a!important;caret-color:#0f172a!important}html body #rcb-pm [data-pt]{color:#14877c!important;-webkit-text-fill-color:#14877c!important}html body #rcb-pm [data-pd],html body #rcb-pm [data-pd] *{color:#fff!important;-webkit-text-fill-color:#fff!important}";
export default function AdminPosterMakerPage(){
const[tpl,setTpl]=useState(TPLS[0]),[favs,setFavs]=useState(["royal","night","ny"]);
const[tab,setTab]=useState<"all"|"fav">("all"),[im,setIm]=useState<Imgs>({lg:null,pL:null,pR:null});
const[f,setF]=useState<F>({org:"Royal Cricket Bedauli",loc:"Bedauli, Kapilvastu, Nepal",h1:"CRICKET",h2:"TOURNAMENT",tag:"Play Bold... Win Big...",tA:"TEAM A",tB:"TEAM B",date:"25 Jan 2027",day:"(Monday)",time:"2:00 PM",venue:"Royal Cricket Ground, Bedauli",prize:"₹51,000",pSub:"+ Trophy",aw1:"Best Player Award",aw2:"Man of the Match",slg:"Cricket for Our Community"});
const cv=useRef<HTMLCanvasElement>(null),ed=useRef<HTMLDivElement>(null),rw=useRef<HTMLDivElement>(null);
useEffect(()=>{try{const s=localStorage.getItem("rcb_fav_p");if(s)setFavs(JSON.parse(s));}catch{}},[]);
useEffect(()=>{if(cv.current)drawPoster(cv.current,tpl,f,im,1);},[tpl,f,im]);
const fv=(id:string)=>setFavs(p=>{const n=p.includes(id)?p.filter(x=>x!==id):[...p,id];try{localStorage.setItem("rcb_fav_p",JSON.stringify(n));}catch{}return n;});
const up=(k:keyof Imgs)=>(e:React.ChangeEvent<HTMLInputElement>)=>{const fl=e.target.files?.[0];if(!fl)return;const i=new Image();i.onload=()=>setIm(p=>({...p,[k]:i}));i.src=URL.createObjectURL(fl);};
const dl=()=>{if(!cv.current)return;const a=document.createElement("a");a.download="royal-cricket-poster.png";a.href=cv.current.toDataURL();a.click();};
const sh=()=>cv.current?.toBlob(async b=>{const n=navigator as {share?:(d:object)=>Promise<void>};if(b&&n.share){try{await n.share({title:f.org,files:[new File([b],"poster.png",{type:"image/png"})]});return;}catch{}}dl();});
const ls=tab==="fav"?TPLS.filter(x=>favs.includes(x.id)):TPLS;
const ab="h-9 w-9 shrink-0 rounded-full border bg-white font-black shadow",B="flex-1 rounded-xl py-3 text-sm font-black ";
return(<div id="rcb-pm" className="mx-auto max-w-5xl space-y-5 p-4 pb-24"><style dangerouslySetInnerHTML={{__html:S}}/>
<div data-pd="1" className="rounded-2xl bg-[#d62828] p-7 text-center shadow"><h1 className="text-2xl font-black">Cricket tournament poster maker</h1><p className="mt-1 text-sm">Create beautiful, professional cricket tournament banners for free</p></div>
<div data-pc="1" className="rounded-2xl bg-white p-5 shadow-sm">
<h2 className="text-center text-lg font-black">Browse our premium banner styles and pick your favourite</h2>
<div className="mt-3 flex justify-center gap-2">{(["all","fav"] as const).map(k=>(
<button key={k} onClick={()=>setTab(k)} data-pd={tab===k?"1":undefined} className={"rounded-full px-4 py-1.5 text-xs font-black "+(tab===k?(k==="all"?"bg-[#14877c]":"bg-[#d62828]"):"bg-slate-100")}>{k==="all"?"All ("+TPLS.length+")":"Favourites ❤️ ("+favs.length+")"}</button>))}</div>
<div className="mt-4 flex items-center"><button onClick={()=>rw.current?.scrollBy({left:-260,behavior:"smooth"})} className={ab}>‹</button>
<div ref={rw} className="mx-2 flex flex-1 gap-3 overflow-x-auto p-1">{ls.map(it=>{const s=tpl.id===it.id;return(
<div key={it.id} onClick={()=>setTpl(it)} className="w-60 shrink-0 cursor-pointer text-center">
<div className={"relative overflow-hidden rounded-xl p-1 "+(s?"ring-4 ring-[#14877c]":"border")}>
<canvas ref={e=>{if(e)drawPoster(e,it,f,im,.24);}} className="w-full aspect-[3/2] rounded-lg"/>
<span data-pd="1" className="absolute left-2 top-2 rounded-full bg-[#e11d48] px-2 text-[10px] font-black">{it.tag}</span>
<button onClick={e=>{e.stopPropagation();fv(it.id);}} className="absolute right-2 top-2 h-7 w-7 rounded-full bg-white/90 text-sm">{favs.includes(it.id)?"❤️":"🤍"}</button>
</div><div data-pt={s?"1":undefined} className="mt-2 text-sm font-black">{it.name}</div></div>);})}</div>
<button onClick={()=>rw.current?.scrollBy({left:260,behavior:"smooth"})} className={ab}>›</button></div>
<div className="mt-5 text-center"><button data-pd="1" onClick={()=>ed.current?.scrollIntoView({behavior:"smooth"})} className="rounded-full bg-[#14877c] px-8 py-2.5 text-sm font-black shadow">Create Poster →</button><p className="mt-2 text-xs opacity-70">No sign-up. No design skills needed.</p></div></div>
<div ref={ed} data-pc="1" className="space-y-5 rounded-2xl bg-white p-5 shadow-sm">
<canvas ref={cv} className="mx-auto w-full max-w-2xl rounded-2xl border shadow-lg"/>
<div className="mx-auto flex max-w-md gap-3">
<button data-pd="1" onClick={dl} className={B+"bg-[#14877c]"}>Download HD PNG</button>
<button data-pd="1" onClick={sh} className={B+"bg-[#102448]"}>Share Poster</button></div>
<div className="grid gap-2.5 sm:grid-cols-3">
{([["lg","Club Logo"],["pL","Left Player"],["pR","Right Player"]] as [keyof Imgs,string][]).map(([k,t])=>(
<label key={k} className="block rounded-xl border p-2.5 text-xs font-black">{t}
<input type="file" accept="image/*" onChange={up(k)} className="mt-1 block w-full"/></label>))}</div>
<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{FIELDS.map(([k,t])=>(
<label key={k} className="block text-xs font-bold">{t}
<input value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})} className="mt-1 w-full rounded-lg border bg-white p-2 text-sm text-slate-900"/></label>))}</div>
</div></div>);}
