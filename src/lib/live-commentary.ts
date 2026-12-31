export type DeliveryCommentary = {
  batter: string; bowler: string; runs: number; extraRuns?: number;
  extraType?: string; wicket?: boolean; wicketType?: string;
  legal?: boolean; totalRuns?: number; wickets?: number; overs?: string;
};
let seq = 0;
const pick = (a: string[], k: string) => {
  let h = ++seq * 31;
  for (let i = 0; i < k.length; i++) h = (h * 33 + k.charCodeAt(i)) >>> 0;
  return a[h % a.length];
};
export function generateCommentary(b: DeliveryCommentary): string {
  const bat = (b.batter || "").trim() || "Batter", bwl = (b.bowler || "").trim() || "Bowler";
  const r = Number(b.runs) || 0, ex = Number(b.extraRuns) || 0;
  const e = (b.extraType || "").trim().toLowerCase();
  const wR = (b.wicketType || "").trim(), w = wR.toLowerCase();
  const p = b.overs ? b.overs.split(".") : [];
  const ov = p.length ? Number(p[0]) : -1, bl = p.length > 1 ? Number(p[1]) : -1;
  const k = [b.overs || "", bat, bwl, r, ex, b.totalRuns ?? ""].join("|");
  const hd = bwl + " to " + bat + ", ";
  const hasSc = typeof b.totalRuns === "number" && typeof b.wickets === "number";
  const sc = hasSc ? " (" + b.totalRuns + "/" + b.wickets + ")" : "";
  const end = hasSc && (bl === 6 || (ov > 0 && bl === 0 && b.legal !== false)) ? " End of over, " + b.totalRuns + "/" + b.wickets + "." : "";
  const mT = (g: number) => {
    const t = b.totalRuns;
    const hit = typeof t === "number" && g > 0 ? [250, 200, 150, 100, 50].find((x) => t - g < x && t >= x) : 0;
    return hit ? " Team " + hit + " is up!" : "";
  };
  if (b.wicket) {
    const ln = w.includes("c&b") || (w.includes("caught") && w.includes("bowl"))
      ? "OUT! CAUGHT & BOWLED! Sharp return catch by " + bwl + "!"
      : w.includes("bowl")
      ? pick(["OUT! BOWLED! Clean through the gate, rattles the stumps!", "OUT! BOWLED! Top of off! " + bat + " hears the death rattle."], k)
      : w.includes("catch") || w.includes("caught")
      ? pick(["OUT! CAUGHT! Thick top edge, fielder settles calmly under it!", "OUT! CAUGHT! Slower ball works! " + bat + " holes out in the deep."], k)
      : w.includes("lbw") ? "OUT! LBW! Trapped dead in front, finger goes straight up!"
      : w.includes("run") ? "OUT! RUN OUT! Big mix-up, direct hit catches " + bat + " short!"
      : w.includes("stump") ? "OUT! STUMPED! Beaten in flight, keeper whips the bails off!"
      : "OUT! " + (wR || "WICKET").toUpperCase() + "! Big breakthrough for " + bwl + "!";
    return hd + ln + sc;
  }
  if (e === "wide" || e === "wd") {
    const tw = Math.max(1, ex || r || 1);
    const ln = tw >= 5 ? tw + " WIDES! Wayward down leg, races to the fence!"
      : tw > 1 ? tw + " WIDES! Strays down leg, batters steal extra runs."
      : pick(["WIDE! Drifts down leg, umpire stretches his arms.", "WIDE! Too far outside off, left alone calmly."], k);
    return hd + ln + mT(tw);
  }
  if (e.includes("no") || e === "nb") {
    const tn = r + Math.max(1, ex || 1);
    const tl = r === 6 ? " & SIX! Launched into the stands! Free Hit next!"
      : r === 4 ? " & FOUR! Punished to the fence! Free Hit next!"
      : r > 0 ? ", " + r + (r === 1 ? " run" : " runs") + ". Free Hit coming up!"
      : "! " + bwl + " oversteps - Free Hit coming up!";
    return hd + "NO BALL" + tl + mT(tn);
  }
  if (e.includes("leg") || e === "lb" || e === "bye" || e === "b") {
    const knd = e.includes("leg") || e === "lb" ? "leg bye" : "bye";
    const tb = Math.max(1, ex || r || 1);
    const lb = tb + " " + knd + (tb > 1 ? "s" : "");
    return hd + (tb >= 4 ? lb.toUpperCase() + "! Races to the fine leg rope." : lb + ", batters scamper across.") + mT(tb) + end;
  }
  const d = ov >= 16, pp = ov >= 0 && ov < 6, mt = mT(r + ex);
  if (r === 6) return hd + pick([
    "SIX! In the slot, " + bat + " launches it over long-on!",
    "SIX! Whipped off the hips over deep square leg!",
    "SIX! Steps out and smokes it straight down the ground!"
  ], k) + (d ? " Huge death blow!" : pp ? " Powerplay punch!" : "") + mt + end;
  if (r === 4) return hd + pick([
    "FOUR! Crisp cover drive piercing the gap!",
    "FOUR! Short and wide, slashed past point!",
    "FOUR! Flicked off the pads past fine leg!",
    "FOUR! Pulled firmly in front of square!"
  ], k) + mt + end;
  if (r === 3) return hd + "3 runs! Deep gap, sharp running." + mt + end;
  if (r === 2) return hd + pick(["2 runs, tucked to square leg, brisk two.", "2 runs, punched through cover."], k) + mt + end;
  if (r === 1) return hd + pick(["1 run, dabbed to point.", "1 run, worked to mid-wicket.", "1 run, pushed to long-off."], k) + mt + end;
  return hd + pick(["no run, good length, solidly defended.", "no run, beats the outside edge!", "no run, yorker dug out back to " + bwl + "."], k) + (d ? " Gold dust dot!" : "") + end;
}
