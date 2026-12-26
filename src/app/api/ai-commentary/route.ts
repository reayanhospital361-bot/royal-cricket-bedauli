import { NextResponse } from "next/server";

function fallbackCommentary(data: {
  bowler: string;
  batter: string;
  runs: number;
  wicket: boolean;
  wicketType: string;
  extraType: string;
  over: string;
}) {
  const { bowler, batter, runs, wicket, wicketType, extraType } = data;
  const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

  if (wicket) {
    return pick([
      `${bowler} to ${batter}, OUT! Big breakthrough! ${batter} has to walk back (${wicketType || "Wicket"}).`,
      `${bowler} to ${batter}, GONE! Brilliant delivery and ${batter} is dismissed (${wicketType || "Wicket"})!`,
      `${bowler} strikes! ${batter} departs (${wicketType || "Wicket"}). The crowd erupts in Bedauli!`,
    ]);
  }
  if (extraType && extraType.toLowerCase().includes("wide")) {
    return `${bowler} to ${batter}, WIDE! Strays down the leg side, extra run added to the total.`;
  }
  if (extraType && extraType.toLowerCase().includes("no")) {
    return `${bowler} to ${batter}, NO BALL! Overstepped by the bowler, free hit coming up!`;
  }
  if (runs === 6) {
    return pick([
      `${bowler} to ${batter}, SIX! Massive hit! Sends it sailing way over the boundary ropes!`,
      `${bowler} to ${batter}, MAXIMUM! Clean strike right off the middle of the bat for SIX!`,
      `${bowler} to ${batter}, BOOM! SIX runs! Huge cheers from the Royal Cricket Bedauli crowd!`,
    ]);
  }
  if (runs === 4) {
    return pick([
      `${bowler} to ${batter}, FOUR! Cracked through the gap, races away to the fence!`,
      `${bowler} to ${batter}, FOUR! Classy timing by ${batter}, no chance for the fielder.`,
      `${bowler} to ${batter}, FOUR! Punched firmly and it speeds across the outfield!`,
    ]);
  }
  if (runs === 0) {
    return pick([
      `${bowler} to ${batter}, no run. Good tight line, solidly defended.`,
      `${bowler} to ${batter}, dot ball. Beats the bat slightly, building pressure.`,
      `${bowler} to ${batter}, no run. Driven straight to the fielder inside the circle.`,
    ]);
  }
  return pick([
    `${bowler} to ${batter}, ${runs} run${runs > 1 ? "s" : ""}. Smartly tucked into the gap for quick running.`,
    `${bowler} to ${batter}, ${runs} run${runs > 1 ? "s" : ""}. Good rotation of strike by ${batter}.`,
  ]);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const bowler = body.bowler || "Bowler";
    const batter = body.batter || "Batter";
    const runs = Number(body.runs || 0);
    const wicket = Boolean(body.wicket);
    const wicketType = body.wicketType || "";
    const extraType = body.extraType || "";
    const over = body.over || "";
    const score = body.score || "";

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `Write 1 short, exciting Cricbuzz-style cricket commentary sentence (max 22 words, English). Bowler: ${bowler}, Batter: ${batter}, Over: ${over}, Runs: ${runs}, Wicket: ${wicket ? wicketType || "Out" : "No"}, Extra: ${extraType || "None"}, Score: ${score}. No quotes.`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
          }
        );
        const json = await res.json();
        const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) {
          return NextResponse.json({ text: aiText, source: "gemini" });
        }
      } catch (e) {
        console.error("Gemini fallback:", e);
      }
    }

    const text = fallbackCommentary({ bowler, batter, runs, wicket, wicketType, extraType, over });
    return NextResponse.json({ text, source: "smart" });
  } catch {
    return NextResponse.json({ error: "Failed to generate commentary" }, { status: 500 });
  }
}
