"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { PublicNav } from "@/components/PublicShell";

type ContentItem = {
  id: string;
  title?: string;
  headline?: string;
  name?: string;
  description?: string;
  summary?: string;
  content?: string;
  image?: string;
  imageUrl?: string;
  thumbnail?: string;
  videoUrl?: string;
  youtubeUrl?: string;
  url?: string;
  category?: string;
  createdAt?: any;
  published?: boolean;
};

export default function PublicContentPage({
  kind,
}: {
  kind: "news" | "videos";
}) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, kind),
      where("published", "==", true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as ContentItem[];

        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Public content error:", error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [kind]);

  const isNews = kind === "news";

  function getYouTubeId(url = "") {
    const match = url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match?.[1] || "";
  }

  function getTitle(item: ContentItem) {
    return item.title || item.headline || item.name || (isNews ? "Cricket News" : "Cricket Video");
  }

  function getDescription(item: ContentItem) {
    return item.description || item.summary || item.content || "";
  }

  return (
    <><PublicNav />
      <main className="min-h-screen bg-[#edf1ef] px-3 py-6 text-[#183b32] md:px-6 md:py-9">
        <div className="mx-auto max-w-6xl">

          <section className="mb-6 overflow-hidden rounded-2xl bg-[#007a5e] p-5 text-white shadow-md md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-yellow-300">
                  Royal Cricket Bedauli
                </p>
                <h1 className="text-3xl font-black md:text-4xl">
                  {isNews ? "Cricket News" : "Cricket Videos"}
                </h1>
                <p className="mt-2 max-w-xl text-sm text-green-50 md:text-base">
                  {isNews
                    ? "Cricket ki taza khabrein, match updates aur club ki latest information."
                    : "Cricket matches, highlights aur Royal Cricket Bedauli ke video updates."}
                </p>
              </div>

              <div className="rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-center">
                <div className="text-3xl font-black text-yellow-300">
                  {items.length}
                </div>
                <div className="text-xs font-semibold text-white">
                  {isNews ? "Published News" : "Published Videos"}
                </div>
              </div>
            </div>
          </section>

          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold">
                {isNews ? "Latest Updates" : "Video Gallery"}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {isNews ? "Latest cricket stories and announcements" : "Watch cricket videos and highlights"}
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#007a5e] shadow-sm">
              {isNews ? "NEWS" : "VIDEOS"}
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl bg-white p-10 text-center shadow-sm">
              <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-green-100 border-t-[#009270]" />
              <p className="font-semibold text-gray-600">Loading...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white px-5 py-14 text-center shadow-sm">
              <div className="mb-3 text-5xl">{isNews ? "📰" : "🎬"}</div>
              <h3 className="text-lg font-bold text-gray-800">
                {isNews ? "No news published yet" : "No videos published yet"}
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                New updates will appear here when published by the admin.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const videoId = getYouTubeId(
                  item.videoUrl || item.youtubeUrl || item.url || ""
                );
                const image =
                  item.imageUrl || item.image || item.thumbnail || "";

                return (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    {isNews ? (
                      image ? (
                        <img
                          src={image}
                          alt={getTitle(item)}
                          className="h-48 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-green-100 to-yellow-50 text-6xl">
                          🏏
                        </div>
                      )
                    ) : videoId ? (
                      <div className="aspect-video bg-black">
                        <iframe
                          src={`https://www.youtube.com/embed/${videoId}`}
                          title={getTitle(item)}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : image ? (
                      <img
                        src={image}
                        alt={getTitle(item)}
                        className="h-48 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-48 items-center justify-center bg-gradient-to-br from-green-100 to-yellow-50 text-6xl">
                        🎬
                      </div>
                    )}

                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-green-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#007a5e]">
                          {item.category || (isNews ? "Cricket News" : "Cricket Video")}
                        </span>
                        <span className="text-xs font-semibold text-green-700">
                          Published
                        </span>
                      </div>

                      <h3 className="line-clamp-2 text-lg font-extrabold leading-snug text-gray-900">
                        {getTitle(item)}
                      </h3>

                      {getDescription(item) && (
                        <p className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-6 text-gray-600">
                          {getDescription(item)}
                        </p>
                      )}

                      {!isNews && !videoId && (
                        <p className="mt-3 text-xs text-amber-700">
                          Video link is not available or is not a valid YouTube link.
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-8 rounded-xl border border-green-100 bg-white p-4 text-center">
            <p className="text-sm font-semibold text-gray-600">
              ROYAL CRICKET BEDAULI
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Bedauli, Kapilvastu, Nepal
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
