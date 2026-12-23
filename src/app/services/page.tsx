import { PublicShell } from "@/components/PublicShell";
const services = [
  ["Live Scoring", "Match ka live score aur innings updates dekhein.", "🏏", "/live-score"],
  ["Match Schedule", "Upcoming aur live matches ki jankari dekhein.", "📅", "/matches"],
  ["Tournament Table", "Points table aur Net Run Rate dekhein.", "🏆", "/points-table"],
  ["Teams & Players", "Registered teams ki jankari dekhein.", "👥", "/teams"],
  ["Scorecards", "Completed matches ke scorecards dekhein.", "📊", "/scorecards"],
];
export default function Page() {
  return <PublicShell title="Cricket Services" subtitle="Royal Cricket Bedauli digital cricket services">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map(([title, desc, emoji, url]) => (
        <a key={url} href={url} className="rounded-2xl border border-green-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
          <div className="text-3xl">{emoji}</div>
          <h2 className="mt-3 text-lg font-black text-green-900">{title}</h2>
          <p className="mt-2 text-sm text-gray-600">{desc}</p>
          <p className="mt-4 font-bold text-green-700">Open →</p>
        </a>
      ))}
    </div>
  </PublicShell>;
}
