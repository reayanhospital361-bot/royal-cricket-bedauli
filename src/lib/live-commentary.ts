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
  const end = hasSc && (bl === 6 || (ov > 0 && bl === 0 && b.legal !== false)) ? " Over samapt, score " + b.totalRuns + "/" + b.wickets + "." : "";
  const mT = (g: number) => {
    const t = b.totalRuns;
    const hit = typeof t === "number" && g > 0 ? [250, 200, 150, 100, 50].find((x) => t - g < x && t >= x) : 0;
    return hit ? " Isi ke saath team ke " + hit + " runs poore!" : "";
  };
  if (b.wicket) {
    const ln = w.includes("c&b") || (w.includes("caught") && w.includes("bowl"))
      ? "OUT! CAUGHT & BOWLED! Seedha haath mein catch, " + bwl + " ne koi galti nahi ki!"
      : w.includes("bowl")
      ? pick(["OUT! CLEAN BOWLED! Seedha stumps uda diye, " + bat + " puri tarah beat hue!", "OUT! BOWLED! Zabardast inswinger, off-stump hawa mein!"], k)
      : w.includes("catch") || w.includes("caught")
      ? pick(["OUT! CAUGHT! Bada shot khelne ke chakkar mein hawa mein ball, aasaan catch!", "OUT! CAUGHT! Slower ball par phanse " + bat + ", deep mein seedha fielder ke haath mein!"], k)
      : w.includes("lbw") ? "OUT! LBW! Seedha pad par lagi ball, umpire ki ungli turant upar!"
      : w.includes("run") ? "OUT! RUN OUT! Pitch par badi gadbad, direct hit aur " + bat + " crease se bahar!"
      : w.includes("stump") ? "OUT! STUMPED! Flight mein beat hue " + bat + ", keeper ne palak jhapakte bails uda di!"
      : "OUT! " + (wR || "WICKET").toUpperCase() + "! Badi safalta " + bwl + " ko, " + bat + " wapas pavilion!";
    return hd + ln + sc;
  }
  if (e === "wide" || e === "wd") {
    const tw = Math.max(1, ex || r || 1);
    const ln = tw >= 5 ? tw + " WIDES! Leg side se kaafi bahar, keeper bhi chuke aur ball seedha boundary par!"
      : tw > 1 ? tw + " WIDES! Line se bhatke " + bwl + ", batters ne extra runs chura liye."
      : pick(["WIDE! Leg stump ke bahar, umpire ne dono haath failaye.", "WIDE! Off-stump se kaafi bahar, " + bat + " ne aaram se chhod diya."], k);
    return hd + ln + mT(tw);
  }
  if (e.includes("no") || e === "nb") {
    const tn = r + Math.max(1, ex || 1);
    const tl = r === 6 ? " aur CHHAKKA! Seedha stands mein! Agli ball Free Hit!"
      : r === 4 ? " aur CHAUKA! Gap mein bhej diya boundary ke paar! Agli ball Free Hit!"
      : r > 0 ? ", " + r + (r === 1 ? " run" : " runs") + " bhi aaye. Ab Free Hit!"
      : "! " + bwl + " ka pair line se aage nikal gaya - agli ball Free Hit!";
    return hd + "NO BALL" + tl + mT(tn);
  }
  if (e.includes("leg") || e === "lb" || e === "bye" || e === "b") {
    const knd = e.includes("leg") || e === "lb" ? "leg bye" : "bye";
    const tb = Math.max(1, ex || r || 1);
    const lb = tb + " " + knd + (tb > 1 ? "s" : "");
    return hd + (tb >= 4 ? lb.toUpperCase() + "! Sabko chakma dekar ball seedha fine leg boundary par!" : lb + ", tezi se daud kar run poora kiya.") + mT(tb) + end;
  }
  const d = ov >= 16, pp = ov >= 0 && ov < 6, mt = mT(r + ex);
  if (r === 6) return hd + pick([
    "CHHAKKA! Slot mein ball, " + bat + " ne long-on ke upar se paar bheja!",
    "CHHAKKA! Zabardast pull, deep square leg ke upar se stands mein!",
    "CHHAKKA! Aage badh kar bowler ke sar ke upar se seedha 6 runs!"
  ], k) + (d ? " Death mein bada shot!" : pp ? " Powerplay ka poora fayda!" : "") + mt + end;
  if (r === 4) return hd + pick([
    "CHAUKA! Shaandaar cover drive, gap cheerte hue boundary ke paar!",
    "CHAUKA! Short ball par karara cut, point ke paas se 4 runs!",
    "CHAUKA! Pads par ball, fine leg ki taraf zabardast flick!",
    "CHAUKA! Tez pull shot, fielder ke paas koi mauka nahi!"
  ], k) + mt + end;
  if (r === 3) return hd + "3 runs! Deep gap mein shot, tez running." + mt + end;
  if (r === 2) return hd + pick(["2 runs, square leg mein khel kar tezi se 2 run liye.", "2 runs, cover mein punch, aasaan double."], k) + mt + end;
  if (r === 1) return hd + pick(["1 run, point ki taraf push, strike rotate.", "1 run, mid-wicket mein aasaan single.", "1 run, long-off par drive, ek run."], k) + mt + end;
  return hd + pick(["dot ball, achi length, solid defence.", "dot ball, edge beat kiya - kamaal ki ball!", "dot ball, sateek yorker, bas block kar paaye."], k) + (d ? " Sone jaisi dot ball!" : "") + end;
}
