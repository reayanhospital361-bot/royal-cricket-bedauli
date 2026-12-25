"use client";

type Props = {
  commentary: string[];
  matchName?: string;
};

export default function LiveCommentary({
  commentary,
  matchName = "Live Match",
}: Props) {
  return (
    <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-[#007a5e] px-4 py-3 text-white">
        <div>
          <h2 className="text-base font-bold">Live Commentary</h2>
          <p className="text-xs text-emerald-100">{matchName}</p>
        </div>
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
          LIVE
        </span>
      </div>

      <div className="max-h-80 space-y-3 overflow-y-auto p-4">
        {commentary.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            Commentary will appear here when the match starts.
          </p>
        ) : (
          commentary.map((item, index) => (
            <div
              key={`${index}-${item}`}
              className="flex gap-3 border-b border-gray-100 pb-3 last:border-0"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-[#007a5e]">
                {commentary.length - index}
              </span>
              <p className="text-sm leading-6 text-gray-700">{item}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
