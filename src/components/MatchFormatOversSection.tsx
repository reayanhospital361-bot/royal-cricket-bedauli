"use client";

type Props = {
  matchType: string;
  overs: number;
  onChangeMatchType: (val: string) => void;
  onChangeOvers: (overs: number) => void;
};

const FORMATS = [
  { label: "T10", overs: 10 },
  { label: "T12", overs: 12 },
  { label: "T20", overs: 20 },
  { label: "Limited Overs", overs: 50 },
  { label: "Box/Turf Cricket", overs: 8 },
  { label: "Pair Cricket", overs: 6 },
  { label: "Test Match", overs: 90 },
  { label: "The Hundred", overs: 20 },
];

export default function MatchFormatOversSection({
  matchType,
  overs,
  onChangeMatchType,
  onChangeOvers,
}: Props) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-400">
          Match Type &amp; Overs *
        </span>
        <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
          {overs} Overs
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {FORMATS.map((f) => {
          const active = matchType === f.label;
          return (
            <button
              key={f.label}
              type="button"
              onClick={() => {
                onChangeMatchType(f.label);
                onChangeOvers(f.overs);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-[#009270] text-white ring-1 ring-emerald-300"
                  : "bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2 pt-1">
        {[10, 12, 15, 20].map((ov) => (
          <button
            key={ov}
            type="button"
            onClick={() => onChangeOvers(ov)}
            className={`rounded-md border py-1.5 text-xs font-bold ${
              overs === ov
                ? "border-amber-400 bg-amber-400/20 text-amber-200"
                : "border-slate-700 bg-slate-950 text-slate-300"
            }`}
          >
            {ov} Ov
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-slate-300">Custom Overs:</label>
        <input
          type="number"
          min={1}
          max={100}
          value={overs}
          onChange={(e) => onChangeOvers(Math.max(1, Number(e.target.value) || 1))}
          className="w-24 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-bold text-white"
        />
      </div>
    </div>
  );
}
