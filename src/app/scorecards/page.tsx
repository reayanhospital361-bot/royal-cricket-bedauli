import ProScorecardView from "@/components/ProScorecardView";


function __sortScorecardMatches<T extends { status?: string; result?: string }>(arr: T[]): T[] {
  const rank = (m: T) => {
    const st = String(m.status || "").toLowerCase();
    if (st === "live") return 0;
    if (st === "completed" || st === "finished" || m.result) return 1;
    return 2;
  };
  return [...arr].sort((a, b) => rank(a) - rank(b));
}

export default function PublicScorecardsPage() {
  return <ProScorecardView />;
}
