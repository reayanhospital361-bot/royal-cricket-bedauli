import { NextResponse } from "next/server";
type Req = { tool?: string; lang?: string; prompt?: string; event?: string; teamA?: string; teamB?: string; detail?: string; style?: string };
type GRes = { candidates?: { content?: { parts?: { text?: string; inlineData?: { mimeType?: string; data?: string } }[] } }[]; error?: { message?: string } };
const U = "https://generativelanguage.googleapis.com/v1beta/models";
export async function GET() { return NextResponse.json({ ok: Boolean(process.env.GEMINI_API_KEY) }); }
export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Req, k = process.env.GEMINI_API_KEY;
    if (!k) return NextResponse.json({ error: "Vercel mein GEMINI_API_KEY add karein." }, { status: 400 });
    const ev = b.event || "Royal Premier League", a = b.teamA || "Royal Cricket Bedauli", c = b.teamB || "Opponent XI", d = b.detail || "Bedauli Ground";
    const isImg = b.tool === "image";
    const m = isImg ? (process.env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image") : (process.env.GEMINI_MODEL || "gemini-2.5-flash");
    const p = isImg
      ? (b.prompt?.trim() || `HD cricket tournament poster (${b.style || "3D Sports"}), ${ev}, ${a} VS ${c}, floodlit stadium, golden trophy, ${d}, royal blue gold theme`)
      : b.tool === "chat" ? (b.prompt?.trim() || "Royal Cricket Bedauli ke liye match announcement likho")
      : `Gemini AI cricket assistant for Royal Cricket Bedauli. Task:${b.tool}. Lang:${b.lang || "Hinglish"}. Event:${ev}. Match:${a} vs ${c}. Info:${d}. Extra:${b.prompt || "-"}. Write crisp ready-to-post content.`;
    const body = isImg ? { contents: [{ parts: [{ text: p }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } } : { contents: [{ parts: [{ text: p }] }] };
    const r = await fetch(`${U}/${m}:generateContent?key=${k}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = (await r.json()) as GRes, ps = j.candidates?.[0]?.content?.parts || [];
    if (isImg) {
      const im = ps.find((x) => x.inlineData?.data)?.inlineData;
      return im?.data ? NextResponse.json({ url: `data:${im.mimeType || "image/png"};base64,${im.data}` }) : NextResponse.json({ error: j.error?.message || "Gemini image generate nahi hui." }, { status: 500 });
    }
    const text = ps.map((x) => x.text || "").join("\n").trim();
    return r.ok && text ? NextResponse.json({ text }) : NextResponse.json({ error: j.error?.message || "Gemini response fail hua." }, { status: 500 });
  } catch { return NextResponse.json({ error: "Server error. Dubara try karein." }, { status: 500 }); }
}
