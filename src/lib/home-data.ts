type FsVal = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FsVal[] };
  mapValue?: { fields?: Record<string, FsVal> };
};
type FsDoc = { name?: string; fields?: Record<string, FsVal> };
const BASE = "https://firestore.googleapis.com/v1/projects/royal-cricket-bedauli-298c7/databases/(default)/documents";
const SKIP = new Set(["scoreHistory", "balls", "ballByBall", "customCommentary", "commentary", "innings1Balls", "innings2Balls"]);

function dec(v: FsVal | undefined): unknown {
  if (!v || "nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue ?? "";
  if ("booleanValue" in v) return Boolean(v.booleanValue);
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("timestampValue" in v) return v.timestampValue ?? "";
  if ("arrayValue" in v) return (v.arrayValue?.values ?? []).map(dec);
  if ("mapValue" in v) {
    const o: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(v.mapValue?.fields ?? {})) o[k] = dec(fv);
    return o;
  }
  return null;
}

function toObj(d: FsDoc, skip?: Set<string>) {
  const o: Record<string, unknown> = { id: d.name?.split("/").pop() || "" };
  for (const [k, fv] of Object.entries(d.fields ?? {})) {
    if (!skip?.has(k)) o[k] = dec(fv);
  }
  return o;
}

async function fetchPub(col: string) {
  try {
    const r = await fetch(`${BASE}:runQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: col }],
          where: { fieldFilter: { field: { fieldPath: "published" }, op: "EQUAL", value: { booleanValue: true } } },
          limit: 4,
        },
      }),
    });
    if (!r.ok) return [];
    const rows = (await r.json()) as { document?: FsDoc }[];
    return rows.filter((x) => x.document).map((x) => toObj(x.document!));
  } catch { return []; }
}

export async function fetchHomeInitialData() {
  const [matches, news, videos] = await Promise.all([
    fetch(`${BASE}/publicMatches?pageSize=20`).then(async (r) => {
      if (!r.ok) return [];
      const j = (await r.json()) as { documents?: FsDoc[] };
      return (j.documents ?? []).map((d) => toObj(d, SKIP));
    }).catch(() => []),
    fetchPub("news"),
    fetchPub("videos"),
  ]);
  return { matches, news, videos };
}
