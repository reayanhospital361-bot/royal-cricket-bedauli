import ProScorecardView from "@/components/ProScorecardView";

function AdminScorecardsPage() {
  return <ProScorecardView isAdmin />;
}


export default function ProScorecardsWrapper() {
  return (
    <div className="pro-scorecard-full w-full min-h-screen bg-[#070d1f] text-white">
      <style>{`
        main { padding: 0 !important; margin: 0 !important; max-width: 100% !important; width: 100% !important; background: #070d1f !important; }
        .pro-scorecard-full, .pro-scorecard-full > div { width: 100% !important; max-width: 100% !important; margin: 0 !important; }
        .pro-scorecard-full h1, .pro-scorecard-full h2, .pro-scorecard-full h3, .pro-scorecard-full .text-slate-900, .pro-scorecard-full .text-slate-800, .pro-scorecard-full .text-gray-900 { color: #ffffff !important; }
        .pro-scorecard-full .bg-white, .pro-scorecard-full .bg-white * { color: #0f172a !important; }
        .pro-scorecard-full select { color: #0f172a !important; background: #ffffff !important; }
        .pro-scorecard-full table { width: 100% !important; min-width: 100% !important; }
        .pro-scorecard-full thead, .pro-scorecard-full thead th { background: #1e293b !important; color: #ffffff !important; }
        .pro-scorecard-full tbody td { color: #0f172a !important; }
      `}</style>
      <AdminScorecardsPage />
    </div>
  );
}
