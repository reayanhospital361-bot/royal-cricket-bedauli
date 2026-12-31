import { NextResponse } from "next/server";
type Req = { tool?: string; lang?: string; prompt?: string; event?: string; teamA?: string; teamB?: string; detail?: string; style?: string };
type GRes = { candidates?: { content?: { parts?: { text?: string; inlineData?: { mimeType?: string; data?: string } }[] } }[]; error?: { message?: string } };
const U = "https://generativelanguage.googleapis.com/v1beta/models";
export async function GET() { return NextResponse.json({ ok: Boolean(process.env.GEMINI_API_KEY) }); }
async function callG(m: string, k: string, body: object): Promise<{ ok: boolean; j: GRes }> {
  try {
    const r = await fetch(`${U}/${m}:generateContent?key=${k}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, j: (await r.json()) as GRes };
  } catch { return { ok: false, j: {} }; }
}
export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Req, k = process.env.GEMINI_API_KEY;
    if (!k) return NextResponse.json({ error: "Vercel mein GEMINI_API_KEY add karein." }, { status: 400 });
    const ev = b.event || "Royal Premier League", a = b.teamA || "Royal Cricket Bedauli", c = b.teamB || "Opponent XI", d = b.detail || "Bedauli Ground";
    const tm = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    if (b.tool === "image") {
      const base = `HD cricket tournament banner, ${b.style || "3D Sports Poster"}, ${ev}, ${a} VS ${c}, floodlit stadium, golden trophy, ${d}, ${b.prompt || ""}, royal blue and gold theme`;
      const r1 = await callG(process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image", k, { contents: [{ parts: [{ text: base }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } });
      const pic = r1.j.candidates?.[0]?.content?.parts?.find((x) => x.inlineData?.data)?.inlineData;
      if (pic?.data) return NextResponse.json({ url: `data:${pic.mimeType || "image/png"};base64,${pic.data}` });
      const r2 = await callG(tm, k, { contents: [{ parts: [{ text: `Write one vivid English image prompt (max 35 words, no quotes) for this cricket banner: ${base}` }] }] });
      const ep = r2.j.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join(" ").trim() || base;
      return NextResponse.json({ url: `https://image.pollinations.ai/prompt/${encodeURIComponent(ep.slice(0, 320))}?width=1280&height=800&nologo=true&seed=${Math.floor(Math.random() * 99999)}` });
    }
    const p = b.tool === "chat" ? (b.prompt?.trim() || "Royal Cricket Bedauli ke liye match announcement likho") : `Gemini AI cricket assistant for Royal Cricket Bedauli. Task:${b.tool}. Lang:${b.lang || "Hinglish"}. Event:${ev}. Match:${a} vs ${c}. Info:${d}. Extra:${b.prompt || "-"}. Write crisp ready-to-post content.`;
    const r = await callG(tm, k, { contents: [{ parts: [{ text: p }] }] });
    const text = r.j.candidates?.[0]?.content?.parts?.map((x) => x.text || "").join("\n").trim();
    return r.ok && text ? NextResponse.json({ text }) : NextResponse.json({ error: r.j.error?.message || "Gemini response fail hua." }, { status: 500 });
  } catch { return NextResponse.json({ error: "Server error. Dubara try karein." }, { status: 500 }); }
}
