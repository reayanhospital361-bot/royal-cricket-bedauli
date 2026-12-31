import { NextResponse } from "next/server";
type Req = { tool?: string; lang?: string; event?: string; teamA?: string; teamB?: string; detail?: string; style?: string };

function instant(r: Req) {
  const ev = (r.event || "Royal Premier League").trim();
  const a = (r.teamA || "Royal Cricket Bedauli").trim();
  const b = (r.teamB || "Opponent XI").trim();
  const d = (r.detail || "Bedauli Ground, Yashodhara • 2:00 PM").trim();
  const ln = r.lang || "Hinglish";
  if (r.tool === "image") {
    const s = r.style || "Realistic 3D Sports Poster";
    const p = `High energy sports championship match day cricket poster, ${s}, ${ev}, ${a} vs ${b}, floodlit stadium, golden trophy with laurel leaves, action batsman in blue jersey, bowler in green jersey, dramatic typography 'CRICKET TOURNAMENT', 'TEAM A VS TEAM B', date, venue: ${d}, winner prize banner, hyperrealistic, 1200x800, vibrant lighting, lens flare, 4k resolution`;
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(p)}?width=1200&height=800&nologo=true&seed=${Math.floor(Math.random() * 100000)}`;
  }
  if (r.tool === "news") {
    if (ln === "English") return `MATCH REPORT: ${a} vs ${b} (${ev})\n\nExciting cricket action unfolded at ${d}. Both teams delivered a thrilling contest.\n\nHighlights:\n- Match: ${a} vs ${b}\n- Event: ${ev}\n- Info: ${d}\n\nFollow Royal Cricket Bedauli for live scores!`;
    if (ln === "Hindi") return `मैच रिपोर्ट: ${a} बनाम ${b} (${ev})\n\n${d} पर खेले गए रोमांचक मुकाबले में ${a} और ${b} ने शानदार खेल दिखाया।\n\nमुख्य बातें:\n- मुकाबला: ${a} बनाम ${b}\n- टूर्नामेंट: ${ev}\n- विवरण: ${d}\n\nलाइव स्कोर के लिए रॉयल क्रिकेट बैदौली से जुड़े रहें!`;
    return `MATCH REPORT: ${a} vs ${b} (${ev})\n\n${d} par khele gaye zabardast muqable mein ${a} aur ${b} ne kamaal ka cricket khela!\n\nHighlights:\n- Match: ${a} vs ${b}\n- Event: ${ev}\n- Info: ${d}\n\nLive score ke liye Royal Cricket Bedauli par jude rahein!`;
  }
  if (r.tool === "social") {
    if (ln === "English") return `🏏 BIG MATCH ALERT! 🏆\n🔥 ${ev}\n⚔️ ${a} VS ${b}\n📍 ${d}\n\nFollow ball-by-ball live scores & share with your squad!\n#RoyalCricketBedauli`;
    if (ln === "Hindi") return `🏏 महामुकाबला अलर्ट! 🏆\n🔥 ${ev}\n⚔️ ${a} बनाम ${b}\n📍 ${d}\n\nलाइव स्कोर देखें और दोस्तों के साथ शेयर करें!\n#RoyalCricketBedauli`;
    return `🏏 BIG MATCH ALERT! 🏆\n🔥 ${ev}\n⚔️ ${a} VS ${b}\n📍 ${d}\n\nLive score aur ball-by-ball updates ke liye abhi judiye aur share karein!\n#RoyalCricketBedauli`;
  }
  if (r.tool === "poster") return `🎯 POSTER TAGLINES (${ev}):\n1. Play Bold... Win Big!\n2. Junoon Jeet Ka, Maidan Bedauli Ka!\n3. ${a} vs ${b} — Ek Maidan, Ek Champion!\n\n🖼️ HD AI POSTER PROMPT:\nUltra HD cricket tournament poster for "${ev}", ${a} vs ${b}, floodlit green stadium, golden trophy, fiery VS badge, ${d}, royal blue and gold theme, 16:9.`;
  return ln === "English" ? `🎙️ MATCH HYPE: Welcome to ${d}! ${a} faces ${b} in ${ev}. Expect big sixes and non-stop drama!`
    : ln === "Hindi" ? `🎙️ मैच अनाउंसमेंट: ${d} पर स्वागत है! ${ev} में आज ${a} बनाम ${b} की महाटक्कर!`
    : `🎙️ MATCH HYPE: Swagat hai ${d} par! ${ev} mein aaj ${a} vs ${b} — taiyaar ho jaiye chauke-chhakkon ke dhamake ke liye!`;
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Req, key = process.env.GEMINI_API_KEY;
    if (b.tool === "image") return NextResponse.json({ url: instant(b), mode: "ai" });
    if (key) {
      const m = process.env.GEMINI_MODEL || "gemini-2.5-flash";
      const p = `Cricket media manager for Royal Cricket Bedauli. Task:${b.tool || "news"}. Lang:${b.lang || "Hinglish"}. Event:${b.event || "Tournament"}. Match:${b.teamA || "Team A"} vs ${b.teamB || "Team B"}. Info:${b.detail || "Bedauli Ground"}. Write crisp ready-to-post cricket content.`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${key}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: p }] }] }),
      });
      if (r.ok) {
        const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const t = j.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (t) return NextResponse.json({ text: t, mode: "gemini" });
      }
    }
    return NextResponse.json({ text: instant(b), mode: "instant" });
  } catch { return NextResponse.json({ text: "Could not generate. Try again.", mode: "instant" }); }
}
