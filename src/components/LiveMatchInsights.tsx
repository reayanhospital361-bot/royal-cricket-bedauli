"use client";

import { useMemo } from "react";
import type { BallRecord } from "@/lib/match-analytics";
import { buildLiveMatchUpdates } from "@/lib/live-match-updates";

type Props = {
  matchId: string;
  balls: BallRecord[];
};

export default function LiveMatchInsights({ matchId, balls }: Props) {
  const updates = useMemo(
    () => buildLiveMatchUpdates(balls, matchId),
    [balls, matchId]
  );

  const stats = [
    { label: "Total Runs", value: updates.totalRuns },
    { label: "Wickets", value: updates.wickets },
    { label: "Deliveries", value: updates.totalDeliveries },
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-emerald-100 bg-white p-3 text-center shadow-sm"
          >
            <p className="text-xs text-gray-500">{stat.label}</p>
            <p className="mt-1 text-xl font-extrabold text-[#007a5e]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-gray-900">Live Commentary</h3>
          <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-600">
            LIVE
          </span>
        </div>

        <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-[#007a5e]">
          {updates.latestBall}
        </p>

        <div className="max-h-64 space-y-2 overflow-y-auto">
          {updates.latestCommentary.length === 0 ? (
            <p className="py-4 text-center text-sm text-gray-500">
              Match commentary will appear here.
            </p>
          ) : (
            updates.latestCommentary.map((entry) => (
              <div
                key={entry.id}
                className="rounded-lg border-b border-gray-100 p-2 text-sm text-gray-700"
              >
                {entry.text}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
