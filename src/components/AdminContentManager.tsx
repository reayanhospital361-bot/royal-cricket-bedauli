"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot,
  serverTimestamp, updateDoc
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type Props = { kind: "news" | "videos" };
type Item = {
  id: string;
  title?: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  published?: boolean;
};

export default function AdminContentManager({ kind }: Props) {
  const router = useRouter();
  const collectionName = kind;
  const [userReady, setUserReady] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [published, setPublished] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let stopData: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace("/admin");
        return;
      }
      setUserReady(true);
      stopData?.();
      stopData = onSnapshot(
        collection(db, collectionName),
        (snapshot) => {
          setItems(snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          } as Item)));
        },
        (error) => setMessage(error.message)
      );
    });
    return () => {
      stopAuth();
      stopData?.();
    };
  }, [collectionName, router]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setImageUrl("");
    setVideoUrl("");
    setPublished(false);
    setEditingId("");
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) {
      setMessage("Title zaroor likhein.");
      return;
    }
    if (kind === "videos" && !videoUrl.trim()) {
      setMessage("YouTube video URL zaroor dalein.");
      return;
    }

    setSaving(true);
    setMessage("");
    try {
      const data: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        published,
        updatedAt: serverTimestamp(),
      };
      if (kind === "news") data.imageUrl = imageUrl.trim();
      if (kind === "videos") data.videoUrl = videoUrl.trim();

      if (editingId) {
        await updateDoc(doc(db, collectionName, editingId), data);
        setMessage("Content successfully update ho gaya.");
      } else {
        await addDoc(collection(db, collectionName), {
          ...data,
          createdAt: serverTimestamp(),
        });
        setMessage("Content successfully save ho gaya.");
      }
      resetForm();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Save nahi hua.");
    } finally {
      setSaving(false);
    }
  }

  function editItem(item: Item) {
    setEditingId(item.id);
    setTitle(item.title || "");
    setDescription(item.description || "");
    setImageUrl(item.imageUrl || "");
    setVideoUrl(item.videoUrl || "");
    setPublished(Boolean(item.published));
    setMessage("Editing mode: changes karke Save karein.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeItem(id: string) {
    if (!window.confirm("Kya aap is content ko delete karna chahte hain?")) return;
    try {
      await deleteDoc(doc(db, collectionName, id));
      if (editingId === id) resetForm();
      setMessage("Content delete ho gaya.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Delete nahi hua.");
    }
  }

  async function togglePublish(item: Item) {
    try {
      await updateDoc(doc(db, collectionName, item.id), {
        published: !item.published,
        updatedAt: serverTimestamp(),
      });
      setMessage(item.published ? "Content unpublished." : "Content published.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Status update nahi hua.");
    }
  }

  if (!userReady) {
    return <main className="flex min-h-screen items-center justify-center bg-green-50">Loading...</main>;
  }

  const heading = kind === "news" ? "News Management" : "Videos Management";

  return (
    <main className="min-h-screen bg-green-50 p-4 text-gray-900 sm:p-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-green-800 p-5 text-white">
          <div>
            <h1 className="text-2xl font-black text-yellow-300">{heading}</h1>
            <p className="mt-1 text-sm text-green-100">Royal Cricket Bedauli Admin</p>
          </div>
          <button onClick={() => router.push("/admin/dashboard")} className="rounded-lg bg-yellow-400 px-4 py-2 font-bold text-green-950">
            Dashboard
          </button>
        </header>

        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-green-200 bg-white p-5 shadow">
          <h2 className="text-xl font-bold text-green-800">{editingId ? "Edit Content" : "Add New Content"}</h2>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border p-3" required />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description / News details" rows={4} className="w-full rounded-lg border p-3" />
          {kind === "news" ? (
            <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="News image URL (optional)" className="w-full rounded-lg border p-3" />
          ) : (
            <input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="YouTube video URL" className="w-full rounded-lg border p-3" required />
          )}
          <label className="flex items-center gap-3 rounded-lg bg-green-50 p-3 font-semibold">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-5 w-5" />
            Publish on public website
          </label>
          <div className="flex flex-wrap gap-3">
            <button disabled={saving} className="rounded-lg bg-green-700 px-6 py-3 font-bold text-white disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Update Content" : "Save Content"}
            </button>
            {editingId && <button type="button" onClick={resetForm} className="rounded-lg border px-5 py-3 font-semibold">Cancel Edit</button>}
          </div>
          {message && <p className="break-words text-sm font-semibold text-green-800">{message}</p>}
        </form>

        <section className="mt-8 space-y-4">
          <h2 className="text-xl font-black text-green-900">All {kind === "news" ? "News" : "Videos"} ({items.length})</h2>
          {items.length === 0 && <p className="rounded-xl bg-white p-5 text-gray-500">Abhi koi content add nahi hua.</p>}
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border border-green-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-green-900">{item.title}</h3>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{item.description}</p>
                  <p className={`mt-2 text-xs font-bold ${item.published ? "text-green-700" : "text-orange-600"}`}>
                    {item.published ? "PUBLISHED" : "UNPUBLISHED"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => editItem(item)} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-bold text-white">Edit</button>
                  <button onClick={() => togglePublish(item)} className="rounded-lg bg-yellow-500 px-3 py-2 text-sm font-bold text-green-950">
                    {item.published ? "Unpublish" : "Publish"}
                  </button>
                  <button onClick={() => removeItem(item.id)} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white">Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
