import { cacheLife } from "next/cache";
import HomeClient from "./HomeClient";
import { fetchHomeInitialData } from "@/lib/home-data";

async function getCachedHomeData() {
  "use cache";
  cacheLife("minutes");
  return fetchHomeInitialData();
}

export default async function HomePage() {
  const { matches, news, videos } = await getCachedHomeData();
  return <HomeClient initialMatches={matches} initialNews={news} initialVideos={videos} />;
}
